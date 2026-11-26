"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flag,
  HelpCircle,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { startNavigationProgress } from "@/lib/navigation-progress";
import { startQuizAttempt } from "@/lib/quiz/actions";
import {
  formatQuizModeLabel,
  type CategoryPerformance,
  type QuizAttemptSummary,
  type ReviewedAnswerItem,
} from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

type FilterTab = "all" | "incorrect" | "correct" | "unanswered" | "flagged";

function formatDuration(startedAt: string, completedAt: string | null): string {
  if (!completedAt) return "—";
  const totalSec = Math.max(
    0,
    Math.floor(
      (new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 1000
    )
  );
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${secs}s`;
}

export function ResultsReview({
  attempt,
  answers,
  categoryStats,
}: {
  attempt: QuizAttemptSummary;
  answers: ReviewedAnswerItem[];
  categoryStats: CategoryPerformance[];
}) {
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const score = attempt.score ?? 0;
  const total = attempt.totalQuestions;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = pct >= 70;

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const unansweredCount = answers.filter(
    (a) => a.selectedOptionIndex === null
  ).length;
  const incorrectCount = answers.filter(
    (a) => a.selectedOptionIndex !== null && !a.isCorrect
  ).length;
  const flaggedCount = answers.filter((a) => a.isFlagged).length;

  const categories = useMemo(
    () => Array.from(new Set(answers.map((a) => a.category))).sort(),
    [answers]
  );

  const filteredAnswers = useMemo(() => {
    return answers.filter((item) => {
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      switch (filterTab) {
        case "incorrect":
          return item.selectedOptionIndex !== null && !item.isCorrect;
        case "correct":
          return item.isCorrect;
        case "unanswered":
          return item.selectedOptionIndex === null;
        case "flagged":
          return item.isFlagged;
        default:
          return true;
      }
    });
  }, [answers, categoryFilter, filterTab]);

  function handleStartAnother() {
    startNavigationProgress();
    startTransition(async () => {
      await startQuizAttempt(attempt.mode);
    });
  }

  if (attempt.status === "invalidated") {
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
              protect exam integrity. Start a fresh randomized quiz whenever
              you are ready.
            </p>

            <Button
              size="lg"
              onClick={handleStartAnother}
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
                  Start Another {total}-Item Quiz
                </>
              )}
            </Button>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to Dashboard
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Badge variant="secondary">{formatQuizModeLabel(attempt.mode)}</Badge>
          <span className="text-xs text-muted-foreground">
            Duration: {formatDuration(attempt.startedAt, attempt.completedAt)}
          </span>
        </div>
      </div>

      <Card className="border-primary/20 bg-gradient-to-br from-card to-muted/40">
        <CardHeader className="gap-4">
          <div className="space-y-2">
            <Badge variant={passed ? "success" : "destructive"}>
              {passed ? "Exam Ready (≥ 70%)" : "Keep Practicing (< 70%)"}
            </Badge>
            <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
              {score} / {total}{" "}
              <span className="text-muted-foreground font-semibold">
                ({pct}%)
              </span>
            </CardTitle>
            <CardDescription>
              Review every question below, or start a brand-new pure random set
              from the 150-item and 17-term bank.
            </CardDescription>
          </div>

          <Button
            size="lg"
            onClick={handleStartAnother}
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
                Start Another {total}-Item Quiz
              </>
            )}
          </Button>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border bg-background/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-success" />
                Correct
              </div>
              <div className="mt-1 text-xl font-bold">{correctCount}</div>
            </div>
            <div className="rounded-lg border bg-background/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <XCircle className="size-3.5 text-destructive" />
                Incorrect
              </div>
              <div className="mt-1 text-xl font-bold">{incorrectCount}</div>
            </div>
            <div className="rounded-lg border bg-background/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <HelpCircle className="size-3.5 text-muted-foreground" />
                Unanswered
              </div>
              <div className="mt-1 text-xl font-bold">{unansweredCount}</div>
            </div>
            <div className="rounded-lg border bg-background/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Flag className="size-3.5 text-amber-500" />
                Flagged
              </div>
              <div className="mt-1 text-xl font-bold">{flaggedCount}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Performance by Category</CardTitle>
          <CardDescription>
            Domains sorted from lowest to highest accuracy in this attempt.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {categoryStats.map((cat) => (
              <div key={cat.category} className="min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {cat.category}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {cat.correct}/{cat.total} ({cat.accuracy}%)
                  </span>
                </div>
                <Progress value={cat.accuracy} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Question-by-Question Review</CardTitle>
              <CardDescription>
                Showing {filteredAnswers.length} of {answers.length} items.
              </CardDescription>
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 w-full max-w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] sm:w-auto"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <Tabs
            value={filterTab}
            onValueChange={(value) => setFilterTab(value as FilterTab)}
          >
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 sm:inline-flex sm:w-fit">
              <TabsTrigger value="all">All ({answers.length})</TabsTrigger>
              <TabsTrigger value="incorrect">
                Incorrect ({incorrectCount})
              </TabsTrigger>
              <TabsTrigger value="correct">
                Correct ({correctCount})
              </TabsTrigger>
              <TabsTrigger value="unanswered">
                Unanswered ({unansweredCount})
              </TabsTrigger>
              <TabsTrigger value="flagged">
                Flagged ({flaggedCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="space-y-4">
          {filteredAnswers.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No questions match this filter.
            </div>
          ) : (
            filteredAnswers.map((item) => {
              const isUnanswered = item.selectedOptionIndex === null;
              return (
                <div
                  key={item.id}
                  className="space-y-3 rounded-xl border bg-background p-3.5 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <Badge variant="outline">#{item.position}</Badge>
                      <Badge
                        variant="secondary"
                        className="max-w-full whitespace-normal text-left"
                      >
                        {item.category}
                      </Badge>
                      <Badge variant="outline">
                        {item.sourceType === "term" ? "Term Item" : "Exam Item"}
                      </Badge>
                      {item.isFlagged && (
                        <Badge variant="outline" className="gap-1">
                          <Flag className="size-3 fill-amber-500 text-amber-500" />
                          Flagged
                        </Badge>
                      )}
                    </div>

                    {item.isCorrect ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="size-3" />
                        Correct
                      </Badge>
                    ) : isUnanswered ? (
                      <Badge variant="destructive" className="gap-1">
                        <HelpCircle className="size-3" />
                        Unanswered
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="size-3" />
                        Incorrect
                      </Badge>
                    )}
                  </div>

                  <p className="font-medium leading-relaxed break-words">
                    {item.prompt}
                  </p>

                  <div className="grid gap-2">
                    {item.options.map((optText, idx) => {
                      const isCorrectOption = idx === item.correctOptionIndex;
                      const isUserSelected = idx === item.selectedOptionIndex;

                      return (
                        <div
                          key={`${item.id}-opt-${idx}`}
                          className={cn(
                            "flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-3.5",
                            isCorrectOption
                              ? "border-success/50 bg-success/10 text-foreground"
                              : isUserSelected
                                ? "border-destructive/50 bg-destructive/10 text-foreground"
                                : "border-border bg-muted/20 text-muted-foreground"
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              className={cn(
                                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border text-xs font-semibold",
                                isCorrectOption
                                  ? "border-success bg-success text-success-foreground"
                                  : isUserSelected
                                    ? "border-destructive bg-destructive text-destructive-foreground"
                                    : "border-border bg-background"
                              )}
                            >
                              {OPTION_LETTERS[idx]}
                            </span>
                            <span className="min-w-0 break-words leading-relaxed">
                              {optText}
                            </span>
                          </div>

                          {(isCorrectOption || isUserSelected) && (
                            <div className="shrink-0 pl-8 text-xs font-medium sm:pl-0 sm:pt-0.5">
                              {isCorrectOption && (
                                <span className="text-success">
                                  {isUserSelected
                                    ? "Your answer ✓"
                                    : "Correct answer"}
                                </span>
                              )}
                              {!isCorrectOption && isUserSelected && (
                                <span className="text-destructive">
                                  Your answer
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </main>
  );
}
