"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  LayoutGrid,
  Loader2,
  Send,
} from "lucide-react";
import {
  finishQuizAttempt,
  saveAnswer,
  toggleFlag,
} from "@/lib/quiz/actions";
import { formatQuizModeLabel, type QuizQuestionItem } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function formatElapsed(seconds: number): string {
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
  const [items, setItems] = useState<QuizQuestionItem[]>(initialItems);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstUnanswered = initialItems.findIndex(
      (item) => item.selectedOptionIndex === null
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [navOpen, setNavOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isFinishing, startFinishTransition] = useTransition();

  useEffect(() => {
    const updateElapsed = () => {
      setElapsedSeconds(
        Math.max(
          0,
          Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
        )
      );
    };
    const initialTimer = window.setTimeout(updateElapsed, 0);
    const interval = window.setInterval(updateElapsed, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [startedAt]);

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
      if (!currentItem || isFinishing) return;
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
    [attemptId, currentItem, isFinishing]
  );

  const handleToggleFlag = useCallback(async () => {
    if (!currentItem || isFinishing) return;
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
  }, [attemptId, currentItem, isFinishing]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (confirmOpen || isFinishing) return;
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
    handleSelectOption,
    handleToggleFlag,
    isFinishing,
    items.length,
    navOpen,
  ]);

  function handleConfirmFinish() {
    startFinishTransition(async () => {
      await finishQuizAttempt(attemptId);
    });
  }

  if (!currentItem) {
    return null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{formatQuizModeLabel(mode)}</Badge>
            <span className="text-sm font-medium">
              {answeredCount} of {items.length} answered
            </span>
            {flaggedCount > 0 && (
              <Badge variant="outline" className="gap-1">
                <Flag className="size-3 text-amber-500" />
                {flaggedCount} flagged
              </Badge>
            )}
          </div>
          <Progress value={progressPct} className="h-2 sm:w-64" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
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

          <div className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-mono text-muted-foreground">
            <Clock className="size-3.5" />
            {elapsedSeconds !== null ? formatElapsed(elapsedSeconds) : "--:--"}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setNavOpen(true)}
            disabled={isFinishing}
            className="relative"
          >
            <LayoutGrid className="size-3.5" />
            <span>
              Navigator ({answeredCount}/{items.length})
            </span>
            {flaggedCount > 0 && (
              <span
                aria-hidden
                className="size-2 rounded-full bg-amber-500"
              />
            )}
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={isFinishing}
          >
            <Send className="size-3.5" />
            End Test
          </Button>
        </div>
      </div>

      <Card className="flex flex-col justify-between">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  Question {currentItem.position} of {items.length}
                </Badge>
                <Badge variant="secondary">{currentItem.category}</Badge>
                <Badge variant="outline">
                  {currentItem.sourceType === "term" ? "Term Item" : "Exam Item"}
                </Badge>
              </div>

              <Button
                type="button"
                variant={currentItem.isFlagged ? "secondary" : "ghost"}
                size="sm"
                onClick={handleToggleFlag}
                disabled={isFinishing}
              >
                <Flag
                  className={cn(
                    "size-4",
                    currentItem.isFlagged
                      ? "fill-amber-500 text-amber-500"
                      : "text-muted-foreground"
                  )}
                />
                {currentItem.isFlagged ? "Flagged" : "Flag"}
              </Button>
            </div>

            <h2 className="text-lg font-semibold leading-relaxed sm:text-xl">
              {currentItem.prompt}
            </h2>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-3">
              {currentItem.options.map((optionText, idx) => {
                const isSelected = currentItem.selectedOptionIndex === idx;
                return (
                  <button
                    key={`${currentItem.id}-${idx}`}
                    type="button"
                    disabled={isFinishing}
                    onClick={() => handleSelectOption(idx)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all cursor-pointer",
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
                    <span className="pt-0.5 text-sm leading-relaxed sm:text-base">
                      {optionText}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0 || isFinishing}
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
                  disabled={isFinishing}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={isFinishing}
                >
                  Review &amp; End Test
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Question Navigator</SheetTitle>
            <SheetDescription>
              Jump to any item ({answeredCount} of {items.length} answered
              {flaggedCount > 0 ? `, ${flaggedCount} flagged` : ""}).
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-5 gap-2 py-1">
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

          <div className="flex flex-wrap gap-3 border-t pt-4 text-xs text-muted-foreground">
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
        </SheetContent>
      </Sheet>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>End Test &amp; View Results?</DialogTitle>
            <DialogDescription>
              Once submitted, your answers will be graded and you can review
              every item with its correct answer.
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

          {unansweredCount > 0 && (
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
              Submit &amp; Grade Quiz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
