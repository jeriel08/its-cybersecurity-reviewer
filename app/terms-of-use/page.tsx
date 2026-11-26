import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms of Use & Disclaimer | ITS Cybersecurity Reviewer",
  description:
    "Practice exam disclaimer and terms of use for the ITS Cybersecurity Reviewer.",
};

const SECTIONS = [
  {
    title: "1. Educational & Practice Purpose Only",
    body: "All practice questions, frameworks, terms, and explanations provided in this web application are intended strictly for personal study and self-assessment. There is no guarantee that any question, wording, or topic in this reviewer will appear on the actual Information Technology Specialist (ITS) Cybersecurity Certification Exam, nor does completing practice runs guarantee a passing score.",
  },
  {
    title: "2. No Official Affiliation",
    body: "This application is an independent, student-built review tool. It is not officially affiliated with, sponsored by, or endorsed by Certiport, Pearson VUE, Microsoft, or the University of Mindanao.",
  },
  {
    title: "3. Account Eligibility & Acceptable Use",
    body: "Access is restricted to verified Google Workspace accounts ending in @umindanao.edu.ph for individual review and study. You agree not to scrape, bulk-extract, redistribute exam banks, or attempt to bypass authentication or security controls.",
  },
  {
    title: "4. Simulated Exam Mode",
    body: "Practice quizzes enforce a countdown timer (50 minutes for Mixed or Exam Questions Only runs; 25 minutes for Terms & Frameworks drills), disable clipboard/selection shortcuts, and require staying in fullscreen or the active browser tab. Leaving fullscreen or switching away for more than 30 seconds invalidates that practice attempt; ending an attempt with 0 answered questions discards it without recording.",
  },
  {
    title: "5. Content Accuracy & As-Is Provision",
    body: "This reviewer is provided \"as is\" on a best-effort basis without warranties of any kind. While items are curated for accuracy, you should always cross-check concepts against official ITS exam objectives and your course materials.",
  },
] as const;

export default function TermsOfUsePage() {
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
            Terms of Use &amp; Practice Disclaimer
          </h1>
          <p className="text-sm text-muted-foreground">
            Important notice regarding practice materials, exam expectations,
            and usage rules.
          </p>
        </div>

        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <CardTitle className="text-base">
              No Guarantee of Actual Exam Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            This web app is built solely for practice. The questions and terms
            in this reviewer are{" "}
            <span className="font-medium text-foreground">
              not guaranteed to appear on the actual ITS Certification Exam
            </span>
            . Always study official certification objectives alongside these
            practice drills.
          </CardContent>
        </Card>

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
          <span>Questions or takedown requests? Contact the app maintainer.</span>
          <Link
            href="/privacy"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Read our Privacy Policy
          </Link>
        </div>
      </main>
    </div>
  );
}
