"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, Loader2, RotateCcw } from "lucide-react";
import { formatQuizModeLabel, type QuizAttemptSummary } from "@/lib/quiz/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function InvalidatedResultView({
  attempt,
  isPending,
  onStartAnother,
}: {
  attempt: QuizAttemptSummary;
  isPending: boolean;
  onStartAnother: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to Dashboard
          </Link>
        </Button>
        <Badge variant="secondary">{formatQuizModeLabel(attempt.mode)}</Badge>
      </div>

      <Card className="border-destructive/40 bg-destructive/5">
        <CardHeader className="gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <div className="space-y-1">
              <Badge variant="destructive">Attempt Invalidated</Badge>
              <CardTitle className="text-2xl">Quiz Invalidated</CardTitle>
            </div>
          </div>

          <CardDescription className="text-sm text-foreground/85">
            {attempt.invalidationReason ??
              "You left fullscreen mode or switched away from the exam window for longer than 30 seconds."}
          </CardDescription>

          <p className="text-xs text-muted-foreground">
            Scores and answer keys are withheld for invalidated attempts to
            protect exam integrity. Start a fresh randomized quiz whenever you
            are ready.
          </p>

          <Button
            size="lg"
            onClick={onStartAnother}
            disabled={isPending}
            className="h-auto min-h-10 w-full whitespace-normal py-2.5 text-center text-sm sm:text-base"
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" />
                Generating New Set...
              </>
            ) : (
              <>
                <RotateCcw className="size-4" />
                Start Another {attempt.totalQuestions}-Item Quiz
              </>
            )}
          </Button>
        </CardHeader>
      </Card>
    </main>
  );
}
