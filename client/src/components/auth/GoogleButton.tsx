import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";

import { Button } from "@/components/ui/button";
import { GOOGLE_CLIENT_ID } from "@/constants";

interface GoogleCredentialResponse {
  credential: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            ux_mode?: "popup" | "redirect";
          }) => void;
          prompt: (listener?: (notification: unknown) => void) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number | string;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleButtonProps {
  onCredential: (credential: string) => void;
  disabled?: boolean;
  text?: "signin_with" | "signup_with" | "continue_with";
}

/** Google sign-in button — renders official GSI button or styled fallback. */
export function GoogleButton({ onCredential, disabled, text = "continue_with" }: GoogleButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let isMounted = true;
    let lastRenderedWidth = 0;

    const computeButtonWidth = () => {
      const measured = wrapperRef.current?.clientWidth || 0;
      const viewportFallback =
        typeof window !== "undefined" ? Math.max(200, window.innerWidth - 88) : 320;
      const available = measured > 0 ? measured : viewportFallback;
      return Math.min(Math.max(Math.floor(available), 200), 400);
    };

    const renderGoogleButton = (force = false) => {
      if (!isMounted || !window.google?.accounts?.id || !containerRef.current) return;
      const width = computeButtonWidth();
      if (!force && lastRenderedWidth === width) return;
      lastRenderedWidth = width;

      try {
        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "left",
          width,
        });

        setIsRendered(true);
      } catch (err) {
        console.error("Failed to render Google button:", err);
      }
    };

    const setupGoogle = () => {
      if (!isMounted || !window.google?.accounts?.id || !containerRef.current) return;

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: GoogleCredentialResponse) => {
            if (response?.credential) {
              callbackRef.current(response.credential);
            }
          },
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        renderGoogleButton(true);
      } catch (err) {
        console.error("Failed to initialize Google button:", err);
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && wrapperRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (window.google?.accounts?.id) {
          renderGoogleButton(false);
        }
      });
      resizeObserver.observe(wrapperRef.current);
    }

    if (window.google?.accounts?.id) {
      setupGoogle();
      return () => {
        isMounted = false;
        resizeObserver?.disconnect();
      };
    }

    let script = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (!script) {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    const handleLoad = () => {
      setupGoogle();
    };

    script.addEventListener("load", handleLoad);
    return () => {
      isMounted = false;
      resizeObserver?.disconnect();
      script?.removeEventListener("load", handleLoad);
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div ref={wrapperRef} className="w-full max-w-full overflow-hidden">
      {!isRendered && (
        <Button
          type="button"
          variant="outline"
          className="w-full flex items-center justify-center gap-2"
          disabled={disabled}
          onClick={() => {
            if (window.google?.accounts?.id) {
              window.google.accounts.id.prompt();
            } else {
              toast.info("Google Sign-In is initializing. Please wait a moment.");
            }
          }}
        >
          <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden>
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          {text === "signup_with" ? "Sign up with Google" : "Continue with Google"}
        </Button>
      )}
      <div
        ref={containerRef}
        className={`w-full max-w-full flex justify-center items-center overflow-hidden ${isRendered ? "min-h-[44px]" : "hidden"}`}
        style={disabled ? { pointerEvents: "none", opacity: 0.5 } : undefined}
      />
    </div>
  );
}
