import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
import { getCachedDashboardData } from "@/lib/data/cached";
import { abandonQuizAttempt } from "@/lib/quiz/actions";
import { formatQuizModeLabel } from "@/lib/quiz/types";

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
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <Skeleton className="h-14 w-72 rounded-xl" />
      <Skeleton className="h-52 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </main>
  );
}

async function DashboardContent() {
  const data = await getCachedDashboardData();

  if (!data) {
    redirect("/login");
  }

  const {
    displayName,
    questionCount,
    termCount,
    activeAttempt,
    activeAnsweredCount,
    completedAttempts,
    finishedAttempts,
    categoryStats,
    avgScore,
    bestScore,
    totalPracticed,
  } = data;

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">
            ITS Certification Exam — Cybersecurity Practice Workspace
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="w-fit shrink-0"
        >
          <Link href="/terms" prefetch={true}>
            <BookOpen className="size-4" />
            Study {termCount} Terms &amp; Flashcards
          </Link>
        </Button>
      </div>

      <StartQuizCard totalQuestions={questionCount} totalTerms={termCount} />

      {activeAttempt && (
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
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
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1 sm:pb-2">
            <CardDescription className="text-xs leading-tight sm:text-sm">
              Completed Quizzes
            </CardDescription>
            <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold sm:text-2xl">
              {completedAttempts.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Submitted practice runs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1 sm:pb-2">
            <CardDescription className="text-xs leading-tight sm:text-sm">
              Average Score
            </CardDescription>
            <Target className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold sm:text-2xl">
              {avgScore !== null ? `${avgScore}%` : "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Target passing mark: 70%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1 sm:pb-2">
            <CardDescription className="text-xs leading-tight sm:text-sm">
              Best Score
            </CardDescription>
            <Award className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold sm:text-2xl">
              {bestScore !== null ? `${bestScore}%` : "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Personal high across runs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1 sm:pb-2">
            <CardDescription className="text-xs leading-tight sm:text-sm">
              Items Practiced
            </CardDescription>
            <Clock className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold sm:text-2xl">
              {totalPracticed}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {questionCount} items &amp; {termCount} terms
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <History className="size-4 shrink-0 text-muted-foreground" />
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
                          <p className="text-xs break-words text-destructive">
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

                      <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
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

        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-lg">Topic Accuracy Breakdown</CardTitle>
            <CardDescription>
              Sorted from weakest to strongest so you know what to review next.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {categoryStats.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Complete a quiz to see your accuracy across all 15 cybersecurity
                domains and terms.
              </div>
            ) : (
              <div className="space-y-3.5">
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
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
