import { Suspense } from "react";
import Link from "next/link";
import { Info, ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/auth/domain";

async function LoginCardContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; error_description?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      errorCode={params.error}
      errorDescription={params.error_description}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; error_description?: string }>;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            ITS Cybersecurity Reviewer
          </h1>
          <p className="text-sm text-muted-foreground">
            Practice 50-item randomized quizzes and track your exam readiness.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign in with UMindanao</CardTitle>
            <CardDescription>
              Use your Google Workspace account ending in{" "}
              <span className="font-medium text-foreground">
                @{ALLOWED_EMAIL_DOMAIN}
              </span>{" "}
              to access your reviewer and save quiz progress.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <div className="h-24 animate-pulse rounded-md bg-muted" />
              }
            >
              <LoginCardContent searchParams={searchParams} />
            </Suspense>
          </CardContent>
        </Card>

        <div className="flex items-start gap-2.5 rounded-xl border bg-card/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">
              For practice only:
            </span>{" "}
            Questions in this reviewer are not guaranteed to appear on the
            actual ITS Certification Exam. This is an unofficial study tool and
            is not affiliated with Certiport, Pearson, or the University of
            Mindanao.
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          By signing in, you acknowledge our{" "}
          <Link
            href="/terms-of-use"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Terms &amp; Disclaimer
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
