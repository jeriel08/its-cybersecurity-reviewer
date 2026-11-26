"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { startNavigationProgress } from "@/lib/navigation-progress";
import { startQuizAttempt } from "@/lib/quiz/actions";
import {
  formatQuizModeLabel,
  type CategoryPerformance,
  type QuizAttemptSummary,
  type ReviewedAnswerItem,
} from "@/lib/quiz/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoryPerformanceCard } from "@/components/results/category-performance-card";
import { InvalidatedResultView } from "@/components/results/invalidated-result-view";
import { ResultsSummaryCard } from "@/components/results/results-summary-card";
import { ReviewedQuestionCard } from "@/components/results/reviewed-question-card";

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
      <InvalidatedResultView
        attempt={attempt}
        isPending={isPending}
        onStartAnother={handleStartAnother}
      />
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

      <ResultsSummaryCard
        total={total}
        score={score}
        pct={pct}
        passed={passed}
        correctCount={correctCount}
        incorrectCount={incorrectCount}
        unansweredCount={unansweredCount}
        flaggedCount={flaggedCount}
        isPending={isPending}
        onStartAnother={handleStartAnother}
      />

      <CategoryPerformanceCard categoryStats={categoryStats} />

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">
                Question-by-Question Review
              </CardTitle>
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
            filteredAnswers.map((item) => (
              <ReviewedQuestionCard key={item.id} item={item} />
            ))
          )}
        </CardContent>
      </Card>
    </main>
  );
}
