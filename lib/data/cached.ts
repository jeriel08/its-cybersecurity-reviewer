import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CategoryPerformance, TermEntry } from "@/lib/quiz/types";
import { getVerifiedAuthUser } from "@/lib/supabase/auth";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type QuestionRow = Database["public"]["Tables"]["questions"]["Row"];
type TermRow = Database["public"]["Tables"]["terms"]["Row"];

const BANK_TTL_MS = 60 * 60 * 1000;

let cachedTerms: { data: TermEntry[]; fetchedAt: number } | null = null;
let cachedBankCounts: {
  questionCount: number;
  termCount: number;
  fetchedAt: number;
} | null = null;
let cachedQuizBank: {
  questions: QuestionRow[];
  terms: TermRow[];
  fetchedAt: number;
} | null = null;

export interface DashboardAttemptRow {
  id: string;
  mode: string;
  total_questions: number;
  score: number | null;
  status: string;
  invalidation_reason: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface DashboardData {
  displayName: string;
  questionCount: number;
  termCount: number;
  activeAttempt: DashboardAttemptRow | null;
  activeAnsweredCount: number;
  completedAttempts: DashboardAttemptRow[];
  finishedAttempts: DashboardAttemptRow[];
  categoryStats: CategoryPerformance[];
  avgScore: number | null;
  bestScore: number | null;
  totalPracticed: number;
}

/**
 * Returns the static 150-question and 17-term quiz banks, reusing an in-memory
 * cache across quiz starts so generating a quiz skips downloading reference rows.
 * Callers must authenticate the user before calling this helper.
 */
export async function getCachedQuizBank(
  supabase: SupabaseClient<Database>
): Promise<{ questions: QuestionRow[]; terms: TermRow[] }> {
  if (cachedQuizBank && Date.now() - cachedQuizBank.fetchedAt < BANK_TTL_MS) {
    return {
      questions: cachedQuizBank.questions,
      terms: cachedQuizBank.terms,
    };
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

  const loadedQuestions = questions ?? [];
  const loadedTerms = terms ?? [];
  if (loadedQuestions.length > 0 || loadedTerms.length > 0) {
    cachedQuizBank = {
      questions: loadedQuestions,
      terms: loadedTerms,
      fetchedAt: Date.now(),
    };
  }

  return { questions: loadedQuestions, terms: loadedTerms };
}

export async function getCachedUserDisplayName(): Promise<string | null> {
  "use cache: private";
  cacheTag("user-profile");
  cacheLife({ stale: 300 });

  const supabase = await createClient();
  const user = await getVerifiedAuthUser(supabase);

  if (!user) {
    return null;
  }

  if (user.displayName) {
    return user.displayName;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  return profile?.display_name ?? user.email?.split("@")[0] ?? "Student";
}

export async function getCachedTermsData(): Promise<TermEntry[] | null> {
  "use cache: private";
  cacheTag("terms");
  cacheLife({ stale: 300 });

  const supabase = await createClient();
  const user = await getVerifiedAuthUser(supabase);

  if (!user) {
    return null;
  }

  if (cachedTerms && Date.now() - cachedTerms.fetchedAt < BANK_TTL_MS) {
    return cachedTerms.data;
  }

  const { data: termRows } = await supabase
    .from("terms")
    .select("id, term, full_name, purpose")
    .order("term", { ascending: true });

  const mapped = (termRows ?? []).map((row) => ({
    id: row.id,
    term: row.term,
    fullName: row.full_name,
    purpose: row.purpose,
  }));

  if (mapped.length > 0) {
    cachedTerms = { data: mapped, fetchedAt: Date.now() };
  }

  return mapped;
}

export async function getCachedDashboardData(): Promise<DashboardData | null> {
  "use cache: private";
  cacheTag("dashboard");
  cacheLife({ stale: 60 });

  const supabase = await createClient();
  const user = await getVerifiedAuthUser(supabase);

  if (!user) {
    return null;
  }

  const hasFreshCounts =
    cachedBankCounts !== null &&
    Date.now() - cachedBankCounts.fetchedAt < BANK_TTL_MS;

  const [
    { data: attempts },
    { data: allAnswers },
    { data: profile },
    bankCounts,
  ] = await Promise.all([
    supabase
      .from("quiz_attempts")
      .select(
        "id, mode, total_questions, score, status, invalidation_reason, started_at, completed_at"
      )
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(30),
    supabase
      .from("attempt_answers")
      .select("attempt_id, category, is_correct, selected_option_index")
      .eq("user_id", user.id),
    user.displayName
      ? Promise.resolve({ data: null as { display_name: string | null } | null })
      : supabase
          .from("profiles")
          .select("display_name")
          .eq("id", user.id)
          .single(),
    hasFreshCounts && cachedBankCounts
      ? Promise.resolve({
          questionCount: cachedBankCounts.questionCount,
          termCount: cachedBankCounts.termCount,
        })
      : Promise.all([
          supabase.from("questions").select("*", { count: "exact", head: true }),
          supabase.from("terms").select("*", { count: "exact", head: true }),
        ]).then(([qRes, tRes]) => {
          const counts = {
            questionCount: qRes.count ?? 150,
            termCount: tRes.count ?? 17,
          };
          cachedBankCounts = { ...counts, fetchedAt: Date.now() };
          return counts;
        }),
  ]);

  const allAttempts = (attempts ?? []) as DashboardAttemptRow[];
  const activeAttempt =
    allAttempts.find((a) => a.status === "in_progress") ?? null;
  const completedAttempts = allAttempts.filter((a) => a.status === "completed");
  const finishedAttempts = allAttempts.filter(
    (a) => a.status === "completed" || a.status === "invalidated"
  );

  const answerRows = allAnswers ?? [];
  const activeAnsweredCount = activeAttempt
    ? answerRows.filter(
        (row) =>
          row.attempt_id === activeAttempt.id &&
          row.selected_option_index !== null
      ).length
    : 0;

  const completedIdSet = new Set(completedAttempts.map((a) => a.id));
  const byCategory = new Map<string, { correct: number; total: number }>();

  for (const row of answerRows) {
    if (!completedIdSet.has(row.attempt_id)) continue;
    const prev = byCategory.get(row.category) ?? { correct: 0, total: 0 };
    prev.total += 1;
    if (row.is_correct) prev.correct += 1;
    byCategory.set(row.category, prev);
  }

  const categoryStats: CategoryPerformance[] = Array.from(byCategory.entries())
    .map(([category, counts]) => ({
      category,
      correct: counts.correct,
      total: counts.total,
      accuracy: Math.round((counts.correct / counts.total) * 100),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);

  const percentages = completedAttempts.map((a) =>
    a.total_questions > 0
      ? Math.round(((a.score ?? 0) / a.total_questions) * 100)
      : 0
  );
  const avgScore =
    percentages.length > 0
      ? Math.round(
          percentages.reduce((sum, p) => sum + p, 0) / percentages.length
        )
      : null;
  const bestScore = percentages.length > 0 ? Math.max(...percentages) : null;
  const totalPracticed = completedAttempts.reduce(
    (sum, a) => sum + a.total_questions,
    0
  );

  const displayName =
    user.displayName ??
    profile?.display_name ??
    user.email?.split("@")[0] ??
    "Student";

  return {
    displayName,
    questionCount: bankCounts.questionCount,
    termCount: bankCounts.termCount,
    activeAttempt,
    activeAnsweredCount,
    completedAttempts,
    finishedAttempts,
    categoryStats,
    avgScore,
    bestScore,
    totalPracticed,
  };
}
