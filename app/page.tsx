import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  History,
  PlayCircle,
  Target,
  Trash2,
} from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { StartQuizCard } from "@/components/dashboard/start-quiz-card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { abandonQuizAttempt } from "@/lib/quiz/actions";
import {
  formatQuizModeLabel,
  type CategoryPerformance,
} from "@/lib/quiz/types";
import { createClient } from "@/lib/supabase/server";

function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b bg-background" />
      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <Skeleton className="h-52 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </main>
    </div>
  );
}

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile },
    { data: attempts },
    { count: questionCount },
    { count: termCount },
  ] = await Promise.all([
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
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(30),
    supabase.from("questions").select("*", { count: "exact", head: true }),
    supabase.from("terms").select("*", { count: "exact", head: true }),
  ]);

  const allAttempts = attempts ?? [];
  const activeAttempt = allAttempts.find((a) => a.status === "in_progress");
  const completedAttempts = allAttempts.filter((a) => a.status === "completed");
  const finishedAttempts = allAttempts.filter(
    (a) => a.status === "completed" || a.status === "invalidated"
  );

  let activeAnsweredCount = 0;
  if (activeAttempt) {
    const { count } = await supabase
      .from("attempt_answers")
      .select("*", { count: "exact", head: true })
      .eq("attempt_id", activeAttempt.id)
      .not("selected_option_index", "is", null);
    activeAnsweredCount = count ?? 0;
  }

  const completedIds = completedAttempts.map((a) => a.id);
  const categoryStats: CategoryPerformance[] = [];
  if (completedIds.length > 0) {
    const { data: completedAnswers } = await supabase
      .from("attempt_answers")
      .select("category, is_correct")
      .in("attempt_id", completedIds)
      .eq("user_id", user.id);

    const byCategory = new Map<string, { correct: number; total: number }>();
    for (const row of completedAnswers ?? []) {
      const prev = byCategory.get(row.category) ?? { correct: 0, total: 0 };
      prev.total += 1;
      if (row.is_correct) prev.correct += 1;
      byCategory.set(row.category, prev);
    }

    for (const [category, counts] of byCategory.entries()) {
      categoryStats.push({
        category,
        correct: counts.correct,
        total: counts.total,
        accuracy: Math.round((counts.correct / counts.total) * 100),
      });
    }
    categoryStats.sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
  }

  const percentages = completedAttempts.map((a) =>
    a.total_questions > 0
      ? Math.round(((a.score ?? 0) / a.total_questions) * 100)
      : 0
  );
  const avgScore =
    percentages.length > 0
      ? Math.round(percentages.reduce((sum, p) => sum + p, 0) / percentages.length)
      : null;
  const bestScore = percentages.length > 0 ? Math.max(...percentages) : null;
  const totalPracticed = completedAttempts.reduce(
    (sum, a) => sum + a.total_questions,
    0
  );

  const displayName =
    profile?.display_name ?? user.email?.split("@")[0] ?? "Student";

  return (
    <div className="min-h-screen bg-background">
      <AppHeader displayName={displayName} activeNav="dashboard" />

      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-muted-foreground">
              ITS Certification Exam — Cybersecurity Practice Workspace
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="w-fit">
            <Link href="/terms">
              <BookOpen className="size-4" />
              Study {termCount ?? 17} Terms &amp; Flashcards
            </Link>
          </Button>
        </div>

        <StartQuizCard
          totalQuestions={questionCount ?? 150}
          totalTerms={termCount ?? 17}
        />

        {activeAttempt && (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">In Progress</Badge>
                  <span className="text-xs text-muted-foreground">
                    Started {formatShortDate(activeAttempt.started_at)}
                  </span>
                </div>
                <p className="font-semibold">
                  {formatQuizModeLabel(activeAttempt.mode)} —{" "}
                  {activeAnsweredCount} of {activeAttempt.total_questions}{" "}
                  answered
                </p>
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <form
                  action={abandonQuizAttempt.bind(null, activeAttempt.id)}
                  className="w-full sm:w-auto"
                >
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="w-full sm:w-auto"
                  >
                    <Trash2 className="size-4" />
                    Discard
                  </Button>
                </form>
                <Button asChild size="sm" className="w-full sm:w-auto">
                  <Link href={`/quiz/${activeAttempt.id}`}>
                    <PlayCircle className="size-4" />
                    Resume Quiz
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>Completed Quizzes</CardDescription>
              <CheckCircle2 className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {completedAttempts.length}
              </div>
              <p className="text-xs text-muted-foreground">
                Submitted practice runs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>Average Score</CardDescription>
              <Target className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {avgScore !== null ? `${avgScore}%` : "—"}
              </div>
              <p className="text-xs text-muted-foreground">
                Target passing mark: 70%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>Best Score</CardDescription>
              <Award className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {bestScore !== null ? `${bestScore}%` : "—"}
              </div>
              <p className="text-xs text-muted-foreground">
                Personal high across runs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>Items Practiced</CardDescription>
              <Clock className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalPracticed}</div>
              <p className="text-xs text-muted-foreground">
                Across {questionCount ?? 150} items &amp; {termCount ?? 17} terms
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <History className="size-4 text-muted-foreground" />
                Recent Quiz Attempts
              </CardTitle>
              <CardDescription>
                Revisit any finished attempt to inspect missed items.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {finishedAttempts.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No completed quizzes yet. Click <strong>Start Quiz</strong>{" "}
                  above to launch your first 50-item run!
                </div>
              ) : (
                <div className="space-y-3">
                  {finishedAttempts.slice(0, 8).map((attempt) => {
                    const isInvalidated = attempt.status === "invalidated";
                    const pct = Math.round(
                      ((attempt.score ?? 0) / attempt.total_questions) * 100
                    );
                    const passed = pct >= 70;
                    return (
                      <div
                        key={attempt.id}
                        className="flex flex-col gap-2.5 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary">
                              {formatQuizModeLabel(attempt.mode)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatShortDate(
                                attempt.completed_at ?? attempt.started_at
                              )}
                            </span>
                          </div>
                          {isInvalidated ? (
                            <p className="truncate text-xs text-destructive">
                              {attempt.invalidation_reason ??
                                "Attempt invalidated"}
                            </p>
                          ) : (
                            <p className="text-sm font-medium">
                              {attempt.score ?? 0} / {attempt.total_questions}{" "}
                              correct
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 sm:justify-end">
                          {isInvalidated ? (
                            <Badge variant="destructive">Invalidated</Badge>
                          ) : (
                            <Badge variant={passed ? "success" : "destructive"}>
                              {pct}%
                            </Badge>
                          )}
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/results/${attempt.id}`}>
                              {isInvalidated ? "Details" : "Review"}
                              <ArrowRight className="size-3.5" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Topic Accuracy Breakdown
              </CardTitle>
              <CardDescription>
                Sorted from weakest to strongest so you know what to review
                next.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {categoryStats.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  Complete a quiz to see your accuracy across all 15
                  cybersecurity domains and terms.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {categoryStats.map((cat) => (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium">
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
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
