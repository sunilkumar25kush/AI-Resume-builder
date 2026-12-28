import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { AlertTriangle, Loader2, Lock } from "lucide-react";
import { z } from "zod";

import { getApiErrorMessage } from "@/api/client";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { BrandMark } from "@/components/common/BrandLogo";
import { PageSeo } from "@/components/seo/PageSeo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GOOGLE_CLIENT_ID } from "@/constants";
import { ADMIN_ALLOWED_EMAIL, isAdminRole, isAllowedAdminEmail, ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid administrator email is required"),
  password: z.string().min(1, "Password is required"),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const adminLogin = useAuthStore((state) => state.adminLogin);
  const adminGoogleLogin = useAuthStore((state) => state.adminGoogleLogin);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginValues>({ resolver: zodResolver(adminLoginSchema) });

  if (status === "authenticated" && user && isAdminRole(user.role) && isAllowedAdminEmail(user.email)) {
    const target = (location.state as { from?: string } | null)?.from || "/admin/dashboard";
    return <Navigate to={target.startsWith("/admin") ? target : "/admin/dashboard"} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    if (!isAllowedAdminEmail(values.email)) {
      const msg = `Admin sign-in is restricted exclusively to ${ADMIN_ALLOWED_EMAIL}.`;
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const loggedIn = await adminLogin(values);
      toast.success(`Signed in as ${ROLE_LABELS[loggedIn.role]}`);
      const target = (location.state as { from?: string } | null)?.from || "/admin/dashboard";
      navigate(target.startsWith("/admin") && target !== "/admin/login" ? target : "/admin/dashboard", {
        replace: true,
      });
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="min-h-dvh bg-muted/30 flex flex-col items-center justify-center px-4 py-12">
      <PageSeo
        title="Admin Sign In | ResumeBuddy"
        description="Restricted administrative authentication for authorized ResumeBuddy staff."
        path="/admin/login"
        noindex
      />

      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandMark className="h-12 w-12 shadow-sm" alt="ResumeBuddy Admin" />
          <h1 className="text-2xl font-bold tracking-tight">Admin Control Plane</h1>
          <p className="text-xs text-muted-foreground max-w-xs">
            Authorized staff sign-in for Super Admin, Admin, Support Admin, and Content Manager accounts.
          </p>
        </div>

        {status === "authenticated" && user && (!isAdminRole(user.role) || !isAllowedAdminEmail(user.email)) && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
            <div>
              Currently signed in as <strong>{user.email}</strong>. Admin Control Plane access is restricted exclusively to{" "}
              <strong>{ADMIN_ALLOWED_EMAIL}</strong>.
            </div>
          </div>
        )}

        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Administrator Sign In</CardTitle>
            <CardDescription>
              All login attempts, role changes, and suspensions are audit-logged.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Staff Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder={ADMIN_ALLOWED_EMAIL}
                  {...register("email")}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter administrator password"
                  {...register("password")}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full h-10 rounded-xl font-semibold" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                    Verifying credentials…
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" aria-hidden />
                    Sign In to Admin Panel
                  </>
                )}
              </Button>
            </form>

            {GOOGLE_CLIENT_ID ? (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3" aria-hidden>
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">or</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <GoogleButton
                  disabled={submitting}
                  text="signin_with"
                  onCredential={async (credential) => {
                    setSubmitting(true);
                    setErrorMessage(null);
                    try {
                      const loggedIn = await adminGoogleLogin(credential);
                      toast.success(`Signed in with Google as ${ROLE_LABELS[loggedIn.role]}`);
                      const target = (location.state as { from?: string } | null)?.from || "/admin/dashboard";
                      navigate(target.startsWith("/admin") && target !== "/admin/login" ? target : "/admin/dashboard", {
                        replace: true,
                      });
                    } catch (error) {
                      const msg = getApiErrorMessage(error);
                      setErrorMessage(msg);
                      toast.error(msg);
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                />
                <p className="text-[11px] text-center text-muted-foreground">
                  Google Sign-In is restricted exclusively to{" "}
                  <span className="font-medium text-foreground">sunilkumar25@navgurukul.org</span>
                </p>
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground">
              <Link to="/" className="hover:text-foreground transition-colors">
                ← Public Home
              </Link>
              <Link to="/login" className="hover:text-foreground transition-colors">
                Standard User Login →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
