"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  LayoutGrid,
  Loader2,
  Maximize2,
  Send,
  ShieldAlert,
} from "lucide-react";
import { startNavigationProgress } from "@/lib/navigation-progress";
import {
  finishQuizAttempt,
  invalidateQuizAttempt,
  saveAnswer,
  toggleFlag,
} from "@/lib/quiz/actions";
import {
  formatQuizModeLabel,
  getQuizDurationMinutes,
  getQuizExpiresAtMs,
  type QuizQuestionItem,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const GRACE_SECONDS = 30;
const emptySubscribe = () => () => {};
const DESKTOP_MEDIA_QUERY = "(min-width: 640px)";

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

type ViolationState = {
  reason: "fullscreen" | "visibility";
  deadline: number;
};

function formatCountdown(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizRunner({
  attemptId,
  mode,
  startedAt,
  initialItems,
}: {
  attemptId: string;
  mode: string;
  startedAt: string;
  initialItems: QuizQuestionItem[];
}) {
  const durationMinutes = getQuizDurationMinutes(mode);
  const expiresAtMs = getQuizExpiresAtMs(startedAt, mode);

  const [items, setItems] = useState<QuizQuestionItem[]>(initialItems);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstUnanswered = initialItems.findIndex(
      (item) => item.selectedOptionIndex === null
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [navOpen, setNavOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isFinishing, startFinishTransition] = useTransition();

  const [examStarted, setExamStarted] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [violation, setViolation] = useState<ViolationState | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(GRACE_SECONDS);
  const [isInvalidating, setIsInvalidating] = useState(false);
  const [isTimeUp, setIsTimeUp] = useState(false);

  const submittingRef = useRef(false);
  const invalidatingRef = useRef(false);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const supportsFullscreen = useSyncExternalStore(
    emptySubscribe,
    () =>
      Boolean(
        document.fullscreenEnabled && document.documentElement.requestFullscreen
      ),
    () => true
  );

  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    () => true
  );

  const triggerInvalidation = useCallback(
    (reason: "fullscreen" | "visibility") => {
      if (invalidatingRef.current || submittingRef.current) return;
      invalidatingRef.current = true;
      setIsInvalidating(true);
      startNavigationProgress();

      const message =
        reason === "fullscreen"
          ? "Exited fullscreen mode and did not return within 30 seconds."
          : "Switched away from the exam window/app and did not return within 30 seconds.";

      void invalidateQuizAttempt(attemptId, message).catch(() => {
        invalidatingRef.current = false;
        setIsInvalidating(false);
      });
    },
    [attemptId]
  );

  const handleTimeUpSubmit = useCallback(() => {
    if (submittingRef.current || invalidatingRef.current) return;
    submittingRef.current = true;
    setIsTimeUp(true);
    setNavOpen(false);
    setConfirmOpen(false);
    setViolation(null);
    startNavigationProgress();

    startFinishTransition(async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      await finishQuizAttempt(attemptId);
    });
  }, [attemptId]);

  useEffect(() => {
    const updateRemaining = () => {
      const remaining = Math.max(
        0,
        Math.ceil((expiresAtMs - Date.now()) / 1000)
      );
      setRemainingSeconds(remaining);
      if (remaining <= 0) {
        handleTimeUpSubmit();
      }
    };

    const initialTimer = window.setTimeout(updateRemaining, 0);
    const interval = window.setInterval(updateRemaining, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [expiresAtMs, handleTimeUpSubmit]);

  // Block highlighting, copying, cutting, pasting, context menu, and drag/print shortcuts.
  useEffect(() => {
    const blockEvent = (event: Event) => {
      event.preventDefault();
    };

    const blockShortcut = (event: KeyboardEvent) => {
      if (event.key === "PrintScreen") {
        event.preventDefault();
        return;
      }

      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (["c", "x", "v", "a", "s", "p", "u"].includes(key)) {
          event.preventDefault();
        }
      }
    };

    document.addEventListener("copy", blockEvent);
    document.addEventListener("cut", blockEvent);
    document.addEventListener("paste", blockEvent);
    document.addEventListener("contextmenu", blockEvent);
    document.addEventListener("selectstart", blockEvent);
    document.addEventListener("dragstart", blockEvent);
    window.addEventListener("keydown", blockShortcut);

    return () => {
      document.removeEventListener("copy", blockEvent);
      document.removeEventListener("cut", blockEvent);
      document.removeEventListener("paste", blockEvent);
      document.removeEventListener("contextmenu", blockEvent);
      document.removeEventListener("selectstart", blockEvent);
      document.removeEventListener("dragstart", blockEvent);
      window.removeEventListener("keydown", blockShortcut);
    };
  }, []);

  // Monitor fullscreen exits and tab/app switches once the exam has started.
  useEffect(() => {
    if (!examStarted || isFinishing || isTimeUp) return;

    const handleFullscreenChange = () => {
      if (submittingRef.current || invalidatingRef.current) return;

      if (supportsFullscreen && !document.fullscreenElement) {
        setNavOpen(false);
        setConfirmOpen(false);
        setViolation((prev) => {
          if (prev) return prev;
          setSecondsLeft(GRACE_SECONDS);
          return {
            reason: "fullscreen",
            deadline: Date.now() + GRACE_SECONDS * 1000,
          };
        });
      } else if (document.fullscreenElement && !document.hidden) {
        setViolation(null);
        setSecondsLeft(GRACE_SECONDS);
      }
    };

    const handleVisibilityChange = () => {
      if (submittingRef.current || invalidatingRef.current) return;

      if (document.hidden) {
        setNavOpen(false);
        setConfirmOpen(false);
        setViolation((prev) => {
          if (prev) return prev;
          setSecondsLeft(GRACE_SECONDS);
          return {
            reason: "visibility",
            deadline: Date.now() + GRACE_SECONDS * 1000,
          };
        });
      } else {
        setViolation((prev) => {
          if (!prev) return null;
          const remaining = Math.ceil((prev.deadline - Date.now()) / 1000);
          if (remaining <= 0) {
            triggerInvalidation(prev.reason);
            return prev;
          }
          if (supportsFullscreen && document.fullscreenElement) {
            setSecondsLeft(GRACE_SECONDS);
            return null;
          }
          setSecondsLeft(remaining);
          return prev;
        });
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [examStarted, isFinishing, isTimeUp, supportsFullscreen, triggerInvalidation]);

  // 30-second grace timer tick while a violation overlay is active.
  useEffect(() => {
    if (!violation) return;

    const interval = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((violation.deadline - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        window.clearInterval(interval);
        triggerInvalidation(violation.reason);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [violation, triggerInvalidation]);

  const currentItem = items[currentIndex];
  const answeredCount = items.filter(
    (item) => item.selectedOptionIndex !== null
  ).length;
  const flaggedCount = items.filter((item) => item.isFlagged).length;
  const unansweredCount = items.length - answeredCount;
  const progressPct =
    items.length > 0 ? Math.round((answeredCount / items.length) * 100) : 0;

  const handleSelectOption = useCallback(
    async (optionIndex: number) => {
      if (!currentItem || isFinishing || isTimeUp || !examStarted || violation) {
        return;
      }
      const targetId = currentItem.id;

      setItems((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? { ...item, selectedOptionIndex: optionIndex }
            : item
        )
      );
      setSaveState("saving");

      const res = await saveAnswer(attemptId, targetId, optionIndex);
      setSaveState(res.ok ? "saved" : "error");
    },
    [attemptId, currentItem, examStarted, isFinishing, isTimeUp, violation]
  );

  const handleToggleFlag = useCallback(async () => {
    if (!currentItem || isFinishing || isTimeUp || !examStarted || violation) {
      return;
    }
    const targetId = currentItem.id;
    const nextFlagged = !currentItem.isFlagged;

    setItems((prev) =>
      prev.map((item) =>
        item.id === targetId ? { ...item, isFlagged: nextFlagged } : item
      )
    );
    setSaveState("saving");

    const res = await toggleFlag(attemptId, targetId, nextFlagged);
    setSaveState(res.ok ? "saved" : "error");
  }, [attemptId, currentItem, examStarted, isFinishing, isTimeUp, violation]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!examStarted || violation || confirmOpen || isFinishing || isTimeUp) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "n") {
        event.preventDefault();
        setNavOpen((prev) => !prev);
        return;
      }

      if (navOpen) return;

      if (key === "arrowleft") {
        event.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (key === "arrowright") {
        event.preventDefault();
        setCurrentIndex((prev) => Math.min(items.length - 1, prev + 1));
      } else if (key === "f") {
        event.preventDefault();
        void handleToggleFlag();
      } else if (["1", "2", "3", "4"].includes(key)) {
        event.preventDefault();
        void handleSelectOption(Number(key) - 1);
      } else if (["a", "b", "c", "d"].includes(key)) {
        event.preventDefault();
        void handleSelectOption("abcd".indexOf(key));
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    confirmOpen,
    examStarted,
    handleSelectOption,
    handleToggleFlag,
    isFinishing,
    isTimeUp,
    items.length,
    navOpen,
    violation,
  ]);

  async function handleStartExam() {
    setEntryError(null);
    if (supportsFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setEntryError(
          "Fullscreen permission was declined. Please allow fullscreen mode to begin the quiz."
        );
        return;
      }
    }
    setExamStarted(true);
  }

  async function handleResumeFromViolation() {
    if (supportsFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        return;
      }
    }
    setViolation(null);
    setSecondsLeft(GRACE_SECONDS);
  }

  function handleConfirmFinish() {
    submittingRef.current = true;
    startNavigationProgress();
    startFinishTransition(async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      await finishQuizAttempt(attemptId);
    });
  }

  if (!currentItem) {
    return null;
  }

  const isCriticalTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isLowTime =
    remainingSeconds !== null &&
    remainingSeconds > 60 &&
    remainingSeconds <= 300;

  if (!examStarted && !isTimeUp) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 exam-protected select-none">
        <Card className="border-primary/20">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{formatQuizModeLabel(mode)}</Badge>
              <Badge variant="outline">{items.length} Questions</Badge>
              <Badge variant="outline">{durationMinutes} min limit</Badge>
            </div>
            <CardTitle className="text-2xl">Exam Mode Ready</CardTitle>
            <CardDescription>
              Review the proctoring rules before entering the quiz:
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <ul className="space-y-2.5 rounded-lg border bg-muted/40 p-4 text-sm text-foreground/90">
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  You have <strong>{durationMinutes} minutes</strong> to
                  complete this quiz. When time expires, it submits
                  automatically and any remaining items stay unanswered.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  Highlighting, copying, pasting, and right-clicking are
                  disabled throughout the quiz.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Maximize2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  {!isClient || supportsFullscreen
                    ? "The quiz runs locked in Fullscreen Mode. Exiting fullscreen or switching tabs/apps starts a 30-second countdown."
                    : "Your mobile browser does not support Fullscreen API, so Focused Mode is active. Switching tabs or apps starts a 30-second countdown."}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
                <span>
                  If you do not return within 30 seconds, this quiz attempt is
                  automatically marked <strong>Invalidated</strong>.
                </span>
              </li>
            </ul>

            {entryError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{entryError}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleStartExam}
              >
                <Maximize2 className="size-4" />
                {!isClient || supportsFullscreen
                  ? "Enter Fullscreen & Start Quiz"
                  : "Start Focused Quiz"}
              </Button>

              <Button asChild variant="ghost" size="sm" className="w-full">
                <Link href="/">
                  <ArrowLeft className="size-4" />
                  Return to Dashboard
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6 exam-protected select-none">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Badge variant="secondary">{formatQuizModeLabel(mode)}</Badge>
              <span className="text-xs font-medium sm:text-sm">
                {answeredCount} of {items.length} answered
              </span>
              {flaggedCount > 0 && (
                <Badge variant="outline" className="gap-1">
                  <Flag className="size-3 text-amber-500" />
                  {flaggedCount} flagged
                </Badge>
              )}
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-mono font-medium sm:hidden",
                isCriticalTime
                  ? "border-destructive/50 bg-destructive/10 text-destructive animate-pulse"
                  : isLowTime
                    ? "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
              )}
            >
              <Clock className="size-3.5" />
              {remainingSeconds !== null
                ? formatCountdown(remainingSeconds)
                : "--:--"}
            </div>
          </div>
          <Progress value={progressPct} className="h-2 w-full sm:w-64" />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-2.5">
          <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            {saveState === "saving" && <span>Saving...</span>}
            {saveState === "saved" && (
              <span className="inline-flex items-center gap-1 text-success">
                <Check className="size-3.5" /> Saved
              </span>
            )}
            {saveState === "error" && (
              <span className="text-destructive">Sync issue — retrying</span>
            )}
          </div>

          <div
            className={cn(
              "hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-mono font-medium sm:inline-flex",
              isCriticalTime
                ? "border-destructive/50 bg-destructive/10 text-destructive animate-pulse"
                : isLowTime
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "text-muted-foreground"
            )}
          >
            <Clock className="size-3.5" />
            {remainingSeconds !== null
              ? formatCountdown(remainingSeconds)
              : "--:--"}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNavOpen(true)}
              disabled={isFinishing || isTimeUp || Boolean(violation)}
              className="relative w-full sm:w-auto"
            >
              <LayoutGrid className="size-3.5" />
              <span>
                Navigator ({answeredCount}/{items.length})
              </span>
              {flaggedCount > 0 && (
                <span aria-hidden className="size-2 rounded-full bg-amber-500" />
              )}
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={isFinishing || isTimeUp || Boolean(violation)}
              className="w-full sm:w-auto"
            >
              <Send className="size-3.5" />
              End Test
            </Button>
          </div>
        </div>
      </div>

      <Card className="flex flex-col justify-between">
        <CardHeader className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className="shrink-0">
                Question {currentItem.position} of {items.length}
              </Badge>

              <Button
                type="button"
                variant={currentItem.isFlagged ? "secondary" : "outline"}
                size="sm"
                onClick={handleToggleFlag}
                disabled={isFinishing || isTimeUp || Boolean(violation)}
                className={cn(
                  "h-7 shrink-0 gap-1.5 px-2.5 text-xs",
                  currentItem.isFlagged &&
                    "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-400"
                )}
              >
                <Flag
                  className={cn(
                    "size-3.5",
                    currentItem.isFlagged
                      ? "fill-amber-500 text-amber-500"
                      : "text-muted-foreground"
                  )}
                />
                {currentItem.isFlagged ? "Flagged" : "Flag"}
              </Button>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <Badge
                variant="secondary"
                className="max-w-full whitespace-normal text-left"
              >
                {currentItem.category}
              </Badge>
              <Badge variant="outline">
                {currentItem.sourceType === "term" ? "Term Item" : "Exam Item"}
              </Badge>
            </div>
          </div>

          <h2 className="text-base font-semibold leading-relaxed break-words sm:text-xl">
            {currentItem.prompt}
          </h2>
        </CardHeader>

        <CardContent className="space-y-5 sm:space-y-6">
          <div className="grid gap-2.5 sm:gap-3">
            {currentItem.options.map((optionText, idx) => {
              const isSelected = currentItem.selectedOptionIndex === idx;
              return (
                <button
                  key={`${currentItem.id}-${idx}`}
                  type="button"
                  disabled={isFinishing || isTimeUp || Boolean(violation)}
                  onClick={() => handleSelectOption(idx)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-all cursor-pointer sm:p-4",
                    isSelected
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background hover:bg-accent/60"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="min-w-0 break-words pt-0.5 text-sm leading-relaxed sm:text-base">
                    {optionText}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t pt-4 sm:flex sm:items-center sm:justify-between sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={
                currentIndex === 0 ||
                isFinishing ||
                isTimeUp ||
                Boolean(violation)
              }
              className="w-full sm:w-auto"
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>

            <span className="hidden text-xs text-muted-foreground sm:inline">
              Shortcuts: A–D / 1–4 answer • ←/→ navigate • F flag • N navigator
            </span>

            {currentIndex < items.length - 1 ? (
              <Button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(items.length - 1, prev + 1)
                  )
                }
                disabled={isFinishing || isTimeUp || Boolean(violation)}
                className="w-full sm:w-auto"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={isFinishing || isTimeUp || Boolean(violation)}
                className="w-full sm:w-auto"
              >
                Review &amp; End Test
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Drawer
        open={navOpen}
        onOpenChange={setNavOpen}
        swipeDirection={isDesktop ? "right" : "down"}
        showSwipeHandle
      >
        <DrawerContent className="data-[swipe-axis=y]:max-h-[80dvh] data-[swipe-axis=x]:w-[88vw] data-[swipe-axis=x]:max-w-sm">
          <DrawerHeader className="border-b">
            <DrawerTitle>Question Navigator</DrawerTitle>
            <DrawerDescription>
              Jump to any item ({answeredCount} of {items.length} answered
              {flaggedCount > 0 ? `, ${flaggedCount} flagged` : ""}).
            </DrawerDescription>
          </DrawerHeader>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-5 gap-2">
              {items.map((item, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = item.selectedOptionIndex !== null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setNavOpen(false);
                    }}
                    aria-label={`Question ${item.position}`}
                    className={cn(
                      "relative flex h-10 items-center justify-center rounded-md border text-xs font-medium transition-colors cursor-pointer",
                      isCurrent &&
                        "ring-2 ring-primary ring-offset-2 ring-offset-background",
                      isAnswered
                        ? "border-primary/40 bg-primary text-primary-foreground"
                        : "border-border bg-background hover:bg-accent"
                    )}
                  >
                    {item.position}
                    {item.isFlagged && (
                      <span
                        aria-hidden
                        className="absolute -top-1 -right-1 size-2.5 rounded-full bg-amber-500 ring-2 ring-background"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <DrawerFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap gap-3 pb-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-xs bg-primary" />
                Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-xs border bg-background" />
                Unanswered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" />
                Flagged
              </span>
            </div>
            <DrawerClose
              render={
                <Button type="button" variant="outline" size="sm" className="w-full" />
              }
            >
              Close
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {answeredCount === 0
                ? "Exit Without Recording?"
                : "End Test & View Results?"}
            </DialogTitle>
            <DialogDescription>
              {answeredCount === 0
                ? "You haven't answered any questions yet. Ending the test now will discard this attempt without counting or recording it."
                : "Once submitted, your answers will be graded and you can review every item with its correct answer."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/40 p-3 text-center">
            <div>
              <div className="text-lg font-bold">{answeredCount}</div>
              <div className="text-xs text-muted-foreground">Answered</div>
            </div>
            <div>
              <div className="text-lg font-bold">{unansweredCount}</div>
              <div className="text-xs text-muted-foreground">Unanswered</div>
            </div>
            <div>
              <div className="text-lg font-bold">{flaggedCount}</div>
              <div className="text-xs text-muted-foreground">Flagged</div>
            </div>
          </div>

          {answeredCount > 0 && unansweredCount > 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              You still have {unansweredCount} unanswered item
              {unansweredCount === 1 ? "" : "s"}. Unanswered items count as
              incorrect.
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isFinishing}
            >
              Keep Reviewing
            </Button>
            <Button
              type="button"
              onClick={handleConfirmFinish}
              disabled={isFinishing}
            >
              {isFinishing && <Loader2 className="animate-spin" />}
              {answeredCount === 0 ? "Discard & Exit" : "Submit & Grade Quiz"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isTimeUp && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-md"
        >
          <Card className="w-full max-w-md border-primary/30 shadow-xl">
            <CardHeader className="space-y-3 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Loader2 className="size-6 animate-spin" />
              </div>
              <CardTitle className="text-xl">
                Time&apos;s Up! Submitting your quiz...
              </CardTitle>
              <CardDescription>
                Your {durationMinutes}-minute limit ended. Any remaining
                questions have been left unanswered and your results are being
                graded now.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      )}

      {violation && !isTimeUp && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-md"
        >
          <Card className="w-full max-w-md border-destructive/50 shadow-xl">
            <CardHeader className="space-y-3 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                <AlertTriangle className="size-6" />
              </div>
              <CardTitle className="text-xl">
                {violation.reason === "fullscreen"
                  ? "Fullscreen Mode Exited"
                  : "You Left the Exam Window"}
              </CardTitle>
              <CardDescription>
                Return within{" "}
                <span className="font-semibold text-destructive">
                  {secondsLeft}s
                </span>{" "}
                or this quiz attempt will be permanently invalidated.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="space-y-2 text-center">
                <div className="font-mono text-4xl font-bold text-destructive">
                  {secondsLeft}s
                </div>
                <Progress value={(secondsLeft / GRACE_SECONDS) * 100} />
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleResumeFromViolation}
                disabled={isInvalidating}
              >
                {isInvalidating ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Invalidating Attempt...
                  </>
                ) : supportsFullscreen ? (
                  <>
                    <Maximize2 className="size-4" />
                    Return to Fullscreen Mode
                  </>
                ) : (
                  "Return to Quiz"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
