import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "@/components/app-header";
import { QuizRunner } from "@/components/quiz/quiz-runner";
import { Skeleton } from "@/components/ui/skeleton";
import { parseJsonStringArray } from "@/lib/quiz/generator";
import { gradeIfExpired } from "@/lib/quiz/grading";
import type { QuizQuestionItem } from "@/lib/quiz/types";
import { getVerifiedAuthUser } from "@/lib/supabase/auth";
import type { AnswerSourceType } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

function QuizSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b bg-background" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </main>
    </div>
  );
}

async function QuizPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const user = await getVerifiedAuthUser(supabase);

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: attempt }, { data: answers }] =
    await Promise.all([
      user.displayName
        ? Promise.resolve({
            data: null as { display_name: string | null } | null,
          })
        : supabase
            .from("profiles")
            .select("display_name")
            .eq("id", user.id)
            .single(),
      supabase
        .from("quiz_attempts")
        .select("id, mode, status, started_at, total_questions")
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("attempt_answers")
        .select(
          "id, position, source_type, category, prompt, options, selected_option_index, is_flagged"
        )
        .eq("attempt_id", id)
        .eq("user_id", user.id)
        .order("position", { ascending: true }),
    ]);

  if (!attempt) {
    notFound();
  }

  if (attempt.status === "completed" || attempt.status === "invalidated") {
    redirect(`/results/${attempt.id}`);
  }

  if (attempt.status === "abandoned") {
    redirect("/");
  }

  const expiredState = await gradeIfExpired(supabase, user.id, attempt);
  if (expiredState === "discarded") {
    redirect("/");
  }
  if (expiredState === "completed") {
    redirect(`/results/${attempt.id}`);
  }

  const items: QuizQuestionItem[] = (answers ?? []).map((row) => ({
    id: row.id,
    position: row.position,
    sourceType: row.source_type as AnswerSourceType,
    category: row.category,
    prompt: row.prompt,
    options: parseJsonStringArray(row.options),
    selectedOptionIndex: row.selected_option_index,
    isFlagged: row.is_flagged,
  }));

  if (items.length === 0) {
    notFound();
  }

  const displayName =
    user.displayName ??
    profile?.display_name ??
    user.email?.split("@")[0] ??
    "Student";

  return (
    <div className="min-h-screen bg-background">
      <AppHeader displayName={displayName} minimal />
      <QuizRunner
        attemptId={attempt.id}
        mode={attempt.mode}
        startedAt={attempt.started_at}
        initialItems={items}
      />
    </div>
  );
}

export default function QuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<QuizSkeleton />}>
      <QuizPageContent params={params} />
    </Suspense>
  );
}
