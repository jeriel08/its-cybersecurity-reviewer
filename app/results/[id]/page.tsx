import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "@/components/app-header";
import { ResultsReview } from "@/components/results/results-review";
import { Skeleton } from "@/components/ui/skeleton";
import { parseJsonStringArray } from "@/lib/quiz/generator";
import type {
  CategoryPerformance,
  QuizAttemptSummary,
  ReviewedAnswerItem,
} from "@/lib/quiz/types";
import type {
  AnswerSourceType,
  QuizMode,
  QuizStatus,
} from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

function ResultsSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b bg-background" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </main>
    </div>
  );
}

async function ResultsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: attemptRow }, { data: answerRows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single(),
      supabase
        .from("quiz_attempts")
        .select(
          "id, mode, total_questions, score, status, invalidation_reason, started_at, completed_at"
        )
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("attempt_answers")
        .select(
          "id, position, source_type, category, prompt, options, correct_option_index, selected_option_index, is_correct, is_flagged"
        )
        .eq("attempt_id", id)
        .eq("user_id", user.id)
        .order("position", { ascending: true }),
    ]);

  if (!attemptRow) {
    notFound();
  }

  if (attemptRow.status === "in_progress") {
    redirect(`/quiz/${attemptRow.id}`);
  }

  const attempt: QuizAttemptSummary = {
    id: attemptRow.id,
    mode: attemptRow.mode as QuizMode,
    totalQuestions: attemptRow.total_questions,
    score: attemptRow.score,
    status: attemptRow.status as QuizStatus,
    invalidationReason: attemptRow.invalidation_reason,
    startedAt: attemptRow.started_at,
    completedAt: attemptRow.completed_at,
  };

  const isInvalidated = attempt.status === "invalidated";

  const answers: ReviewedAnswerItem[] = isInvalidated
    ? []
    : (answerRows ?? []).map((row) => ({
        id: row.id,
        position: row.position,
        sourceType: row.source_type as AnswerSourceType,
        category: row.category,
        prompt: row.prompt,
        options: parseJsonStringArray(row.options),
        correctOptionIndex: row.correct_option_index,
        selectedOptionIndex: row.selected_option_index,
        isCorrect: Boolean(row.is_correct),
        isFlagged: row.is_flagged,
      }));

  const byCategory = new Map<string, { correct: number; total: number }>();
  for (const ans of answers) {
    const prev = byCategory.get(ans.category) ?? { correct: 0, total: 0 };
    prev.total += 1;
    if (ans.isCorrect) prev.correct += 1;
    byCategory.set(ans.category, prev);
  }

  const categoryStats: CategoryPerformance[] = Array.from(byCategory.entries())
    .map(([category, counts]) => ({
      category,
      correct: counts.correct,
      total: counts.total,
      accuracy: Math.round((counts.correct / counts.total) * 100),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);

  const displayName =
    profile?.display_name ?? user.email?.split("@")[0] ?? "Student";

  return (
    <div className="min-h-screen bg-background">
      <AppHeader displayName={displayName} />
      <ResultsReview
        attempt={attempt}
        answers={answers}
        categoryStats={categoryStats}
      />
    </div>
  );
}

export default function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <ResultsPageContent params={params} />
    </Suspense>
  );
}
