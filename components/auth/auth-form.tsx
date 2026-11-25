"use client";

import { useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/auth/domain";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.01c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.29H1.03A11.99 11.99 0 0 0 0 11.72c0 1.93.46 3.76 1.03 5.43l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 7.01l4 3.14c.98-2.95 3.73-5.4 6.97-5.4Z"
      />
    </svg>
  );
}

function resolveInitialError(
  errorCode?: string,
  errorDescription?: string
): string | null {
  if (
    errorCode === "domain_not_allowed" ||
    errorDescription?.toLowerCase().includes(ALLOWED_EMAIL_DOMAIN)
  ) {
    return `Only @${ALLOWED_EMAIL_DOMAIN} Google accounts are allowed. Please sign in with your UMindanao email.`;
  }

  if (errorCode) {
    return "Google sign-in could not be completed. Please try again.";
  }

  return null;
}

export function AuthForm({
  errorCode,
  errorDescription,
}: {
  errorCode?: string;
  errorDescription?: string;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const displayedError =
    clientError ?? resolveInitialError(errorCode, errorDescription);

  async function handleGoogleSignIn() {
    setClientError(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            hd: ALLOWED_EMAIL_DOMAIN,
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setClientError(error.message);
        setIsLoading(false);
      }
    } catch (err) {
      setClientError(
        err instanceof Error ? err.message : "Failed to start Google sign-in."
      );
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {displayedError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{displayedError}</span>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" />
            Redirecting to Google...
          </>
        ) : (
          <>
            <GoogleLogo />
            Continue with Google
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Restricted to <span className="font-medium">@{ALLOWED_EMAIL_DOMAIN}</span>{" "}
        accounts.
      </p>
    </div>
  );
}
