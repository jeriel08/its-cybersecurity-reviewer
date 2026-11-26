import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy | ITS Cybersecurity Reviewer",
  description:
    "How ITS Cybersecurity Reviewer handles Google Sign-In data and practice quiz records.",
};

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you sign in with Google, we receive and store your @umindanao.edu.ph email address and basic display name. As you use the reviewer, we also store your quiz attempts, selected answers, flagged items, scores, and attempt status (completed or invalidated). Your light/dark theme preference is saved locally in your browser.",
  },
  {
    title: "2. How We Use Your Information",
    body: "Your information is used strictly to verify @umindanao.edu.ph eligibility, let you start or resume practice quizzes, compute your personal score and topic accuracy breakdown, and show your past review results.",
  },
  {
    title: "3. Data Storage, Security & Cookies",
    body: "Account and quiz records are stored in Supabase (PostgreSQL) with Row Level Security (RLS) enabled so each signed-in student can only view and manage their own profile and quiz attempts. Essential session cookies are used solely to keep you signed in. We do not use advertising trackers, sell user data, or share your information with third parties.",
  },
  {
    title: "4. Quiz Proctoring Scope",
    body: "During an active quiz, the browser checks fullscreen state, tab visibility, and copy/selection shortcuts locally on your device to simulate exam conditions. This app does not access your camera, microphone, screen recording, or background browser activity.",
  },
  {
    title: "5. Data Retention & Deletion",
    body: "Quiz attempts exited with 0 answered questions are automatically discarded without being saved. Recorded study history remains associated with your profile while the reviewer is active, and you may request deletion of your account and quiz history from the app maintainer at any time.",
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 font-semibold tracking-tight"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </span>
            <span className="hidden truncate sm:inline">
              ITS Cybersecurity Reviewer
            </span>
            <span className="truncate sm:hidden">ITS Reviewer</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-3 py-6 sm:px-6 sm:py-10">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">
            What account and study data this practice reviewer handles, and how
            it is protected.
          </p>
        </div>

        <div className="space-y-4">
          {SECTIONS.map((section) => (
            <Card key={section.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{section.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted-foreground">
                {section.body}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
          <span>Restricted to @umindanao.edu.ph accounts for study use.</span>
          <Link
            href="/terms-of-use"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Read Terms of Use &amp; Disclaimer
          </Link>
        </div>
      </main>
    </div>
  );
}
