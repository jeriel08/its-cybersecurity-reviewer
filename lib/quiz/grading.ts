import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getQuizExpiresAtMs } from "@/lib/quiz/types";
import type { Database } from "@/lib/supabase/database.types";

export interface GradeAttemptResult {
  discarded: boolean;
  score: number;
}

export async function gradeAndCompleteAttempt(
  supabase: SupabaseClient<Database>,
  userId: string,
  attempt: { id: string; started_at: string; mode: string }
): Promise<GradeAttemptResult> {
  const { data: answers, error: answersError } = await supabase
    .from("attempt_answers")
    .select("id, selected_option_index, correct_option_index")
    .eq("attempt_id", attempt.id)
    .eq("user_id", userId);

  if (answersError || !answers) {
    throw new Error(
      `Failed to load answers: ${answersError?.message ?? "Unknown error"}`
    );
  }

  const answeredCount = answers.filter(
    (ans) => ans.selected_option_index !== null
  ).length;

  if (answeredCount === 0) {
    const { error: deleteError } = await supabase
      .from("quiz_attempts")
      .delete()
      .eq("id", attempt.id)
      .eq("user_id", userId);

    if (deleteError) {
      throw new Error(
        `Failed to discard unanswered quiz attempt: ${deleteError.message}`
      );
    }

    return { discarded: true, score: 0 };
  }

  const trueIds: string[] = [];
  const falseIds: string[] = [];

  for (const ans of answers) {
    const isCorrect =
      ans.selected_option_index !== null &&
      ans.selected_option_index === ans.correct_option_index;
    if (isCorrect) {
      trueIds.push(ans.id);
    } else {
      falseIds.push(ans.id);
    }
  }

  if (trueIds.length > 0) {
    const { error } = await supabase
      .from("attempt_answers")
      .update({ is_correct: true })
      .in("id", trueIds)
      .eq("attempt_id", attempt.id)
      .eq("user_id", userId);
    if (error) {
      throw new Error(`Failed to grade answers: ${error.message}`);
    }
  }

  if (falseIds.length > 0) {
    const { error } = await supabase
      .from("attempt_answers")
      .update({ is_correct: false })
      .in("id", falseIds)
      .eq("attempt_id", attempt.id)
      .eq("user_id", userId);
    if (error) {
      throw new Error(`Failed to grade answers: ${error.message}`);
    }
  }

  const completedAtMs = Math.min(
    Date.now(),
    getQuizExpiresAtMs(attempt.started_at, attempt.mode)
  );

  const { error: finishError } = await supabase
    .from("quiz_attempts")
    .update({
      status: "completed",
      score: trueIds.length,
      completed_at: new Date(completedAtMs).toISOString(),
    })
    .eq("id", attempt.id)
    .eq("user_id", userId);

  if (finishError) {
    throw new Error(`Failed to complete attempt: ${finishError.message}`);
  }

  return { discarded: false, score: trueIds.length };
}

export function isAttemptExpired(startedAt: string, mode: string): boolean {
  return Date.now() >= getQuizExpiresAtMs(startedAt, mode);
}

export async function gradeIfExpired(
  supabase: SupabaseClient<Database>,
  userId: string,
  attempt: { id: string; started_at: string; mode: string }
): Promise<"active" | "completed" | "discarded"> {
  if (!isAttemptExpired(attempt.started_at, attempt.mode)) {
    return "active";
  }
  const { discarded } = await gradeAndCompleteAttempt(supabase, userId, attempt);
  return discarded ? "discarded" : "completed";
}
