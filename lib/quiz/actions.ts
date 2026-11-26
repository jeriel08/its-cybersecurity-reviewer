"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateQuizItems } from "@/lib/quiz/generator";
import { gradeAndCompleteAttempt } from "@/lib/quiz/grading";
import { getQuizExpiresAtMs } from "@/lib/quiz/types";
import type { QuizMode } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export async function startQuizAttempt(mode: QuizMode = "mixed"): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: questions, error: qError }, { data: terms, error: tError }] =
    await Promise.all([
      supabase.from("questions").select("*"),
      supabase.from("terms").select("*"),
    ]);

  if (qError) {
    throw new Error(`Failed to load questions: ${qError.message}`);
  }
  if (tError) {
    throw new Error(`Failed to load terms: ${tError.message}`);
  }

  const items = generateQuizItems(questions ?? [], terms ?? [], mode);
  if (items.length === 0) {
    throw new Error("No quiz items found in the database.");
  }

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .insert({
      user_id: user.id,
      mode,
      total_questions: items.length,
      status: "in_progress",
    })
    .select("id")
    .single();

  if (attemptError || !attempt) {
    throw new Error(
      `Failed to create quiz attempt: ${attemptError?.message ?? "Unknown error"}`
    );
  }

  const answerRows = items.map((item) => ({
    attempt_id: attempt.id,
    user_id: user.id,
    position: item.position,
    source_type: item.source_type,
    question_id: item.question_id,
    term_id: item.term_id,
    category: item.category,
    prompt: item.prompt,
    options: item.options,
    correct_option_index: item.correct_option_index,
  }));

  const { error: answersError } = await supabase
    .from("attempt_answers")
    .insert(answerRows);

  if (answersError) {
    await supabase
      .from("quiz_attempts")
      .delete()
      .eq("id", attempt.id)
      .eq("user_id", user.id);
    throw new Error(`Failed to save quiz items: ${answersError.message}`);
  }

  revalidatePath("/");
  redirect(`/quiz/${attempt.id}`);
}

export async function saveAnswer(
  attemptId: string,
  answerId: string,
  selectedOptionIndex: number
): Promise<{ ok: boolean; error?: string }> {
  if (!Number.isInteger(selectedOptionIndex) || selectedOptionIndex < 0 || selectedOptionIndex > 3) {
    return { ok: false, error: "Invalid option selection." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("status, started_at, mode")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (!attempt || attempt.status !== "in_progress") {
    return { ok: false, error: "This quiz attempt is no longer active." };
  }

  if (Date.now() >= getQuizExpiresAtMs(attempt.started_at, attempt.mode)) {
    return { ok: false, error: "Time has expired for this quiz." };
  }

  const { error } = await supabase
    .from("attempt_answers")
    .update({
      selected_option_index: selectedOptionIndex,
      answered_at: new Date().toISOString(),
    })
    .eq("id", answerId)
    .eq("attempt_id", attemptId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function toggleFlag(
  attemptId: string,
  answerId: string,
  isFlagged: boolean
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("status, started_at, mode")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (!attempt || attempt.status !== "in_progress") {
    return { ok: false, error: "This quiz attempt is no longer active." };
  }

  if (Date.now() >= getQuizExpiresAtMs(attempt.started_at, attempt.mode)) {
    return { ok: false, error: "Time has expired for this quiz." };
  }

  const { error } = await supabase
    .from("attempt_answers")
    .update({ is_flagged: isFlagged })
    .eq("id", answerId)
    .eq("attempt_id", attemptId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function finishQuizAttempt(attemptId: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, status, started_at, mode")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (attemptError || !attempt) {
    throw new Error("Quiz attempt not found.");
  }

  if (attempt.status === "completed" || attempt.status === "invalidated") {
    redirect(`/results/${attemptId}`);
  }

  const { discarded } = await gradeAndCompleteAttempt(
    supabase,
    user.id,
    attempt
  );

  revalidatePath("/");
  revalidatePath(`/quiz/${attemptId}`);
  if (discarded) {
    redirect("/");
  }

  revalidatePath(`/results/${attemptId}`);
  redirect(`/results/${attemptId}`);
}

export async function abandonQuizAttempt(attemptId: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await supabase
    .from("quiz_attempts")
    .update({ status: "abandoned" })
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .eq("status", "in_progress");

  revalidatePath("/");
}

export async function invalidateQuizAttempt(
  attemptId: string,
  reason: string
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("id, status")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (!attempt) {
    redirect("/");
  }

  if (attempt.status === "completed" || attempt.status === "invalidated") {
    redirect(`/results/${attemptId}`);
  }

  const cleanReason =
    reason.trim().slice(0, 240) ||
    "Exited fullscreen or switched away from the exam window for over 30 seconds.";

  const { error } = await supabase
    .from("quiz_attempts")
    .update({
      status: "invalidated",
      score: null,
      invalidation_reason: cleanReason,
      completed_at: new Date().toISOString(),
    })
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .eq("status", "in_progress");

  if (error) {
    throw new Error(`Failed to invalidate quiz attempt: ${error.message}`);
  }

  revalidatePath("/");
  revalidatePath(`/quiz/${attemptId}`);
  revalidatePath(`/results/${attemptId}`);
  redirect(`/results/${attemptId}`);
}
