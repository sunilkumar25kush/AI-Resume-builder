import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AxiosError } from "axios";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { z } from "zod";

import { getApiErrorMessage } from "@/api/client";
import { authApi } from "@/api/auth";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type ResetFormValues = z.infer<typeof resetSchema>;
type TokenValidationState = "checking" | "valid" | "invalid" | "succeeded";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();
  const setUser = useAuthStore((state) => state.setUser);
  const [submitting, setSubmitting] = useState(false);
  const [tokenState, setTokenState] = useState<TokenValidationState>(token.length >= 20 ? "checking" : "invalid");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    token.length >= 20 ? null : "Reset token is missing or invalid. Please request a new password reset link.",
  );

  useEffect(() => {
    if (token.length < 20) {
      setTokenState("invalid");
      setErrorMessage("Reset token is missing or invalid. Please request a new password reset link.");
      return;
    }

    let cancelled = false;
    setTokenState("checking");
    setErrorMessage(null);

    authApi
      .validateResetToken(token)
      .then((res) => {
        if (cancelled) return;
        if (res.valid) {
          setTokenState("valid");
        } else {
          setTokenState("invalid");
          setErrorMessage("This password reset link is invalid or has expired. Please request a new one.");
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setTokenState("invalid");
        setErrorMessage(getApiErrorMessage(error));
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormValues>({ resolver: zodResolver(resetSchema) });

  const onSubmit = handleSubmit(async (values) => {
    if (!token || tokenState !== "valid") {
      toast.error("Reset token is invalid or missing");
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await authApi.resetPassword({ token, password: values.password });
      setUser(null);
      setTokenState("succeeded");
      toast.success("Password reset successfully — log in with your new password");
      window.setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setErrorMessage(msg);
      if (error instanceof AxiosError && error.response?.status === 400) {
        setTokenState("invalid");
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  });

  if (tokenState === "checking") {
    return (
      <AuthFormCard title="Verifying reset link" description="Checking that your password reset link is still valid">
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          <p className="text-sm text-muted-foreground">Validating reset token…</p>
        </div>
      </AuthFormCard>
    );
  }

  if (tokenState === "invalid") {
    return (
      <AuthFormCard
        title="Reset link unavailable"
        description="This link may have expired or already been used"
        footer={
          <>
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to login
            </Link>
          </>
        }
      >
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" aria-hidden />
          </span>
          <p role="alert" className="text-sm text-muted-foreground">
            {errorMessage || "This password reset link is invalid or has expired."}
          </p>
          <Button asChild className="mt-2 w-full">
            <Link to="/forgot-password">Request a new reset link</Link>
          </Button>
        </div>
      </AuthFormCard>
    );
  }

  if (tokenState === "succeeded") {
    return (
      <AuthFormCard title="Password updated" description="Your password has been reset successfully">
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">
            Redirecting you to login so you can sign in with your new password…
          </p>
          <Button asChild variant="outline" className="mt-2 w-full">
            <Link to="/login">Go to login now</Link>
          </Button>
        </div>
      </AuthFormCard>
    );
  }

  return (
    <AuthFormCard
      title="Set a new password"
      description="Choose a strong password for your account"
      footer={
        <>
          <Link to="/login" className="font-medium text-primary hover:underline">
            Back to login
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? <p className="text-sm text-destructive">{errors.password.message}</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Repeat your new password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? <p className="text-sm text-destructive">{errors.confirmPassword.message}</p> : null}
        </div>

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
          {submitting ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </AuthFormCard>
  );
}
