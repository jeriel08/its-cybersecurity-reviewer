"use client";

import { Check, Clock, Flag, LayoutGrid, Send } from "lucide-react";
import { formatQuizModeLabel } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

function formatCountdown(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizStatusBar({
  mode,
  answeredCount,
  totalItems,
  flaggedCount,
  progressPct,
  saveState,
  remainingSeconds,
  isLowTime,
  isCriticalTime,
  disabled,
  onOpenNavigator,
  onOpenConfirm,
}: {
  mode: string;
  answeredCount: number;
  totalItems: number;
  flaggedCount: number;
  progressPct: number;
  saveState: "idle" | "saving" | "saved" | "error";
  remainingSeconds: number | null;
  isLowTime: boolean;
  isCriticalTime: boolean;
  disabled: boolean;
  onOpenNavigator: () => void;
  onOpenConfirm: () => void;
}) {
  const timerToneClass = isCriticalTime
    ? "border-destructive/50 bg-destructive/10 text-destructive animate-pulse"
    : isLowTime
      ? "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400"
      : "text-muted-foreground";
  const timerLabel =
    remainingSeconds !== null ? formatCountdown(remainingSeconds) : "--:--";

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge variant="secondary">{formatQuizModeLabel(mode)}</Badge>
            <span className="text-xs font-medium sm:text-sm">
              {answeredCount} of {totalItems} answered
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
              timerToneClass
            )}
          >
            <Clock className="size-3.5" />
            {timerLabel}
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
            timerToneClass
          )}
        >
          <Clock className="size-3.5" />
          {timerLabel}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenNavigator}
            disabled={disabled}
            className="relative w-full sm:w-auto"
          >
            <LayoutGrid className="size-3.5" />
            <span>
              Navigator ({answeredCount}/{totalItems})
            </span>
            {flaggedCount > 0 && (
              <span aria-hidden className="size-2 rounded-full bg-amber-500" />
            )}
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={onOpenConfirm}
            disabled={disabled}
            className="w-full sm:w-auto"
          >
            <Send className="size-3.5" />
            End Test
          </Button>
        </div>
      </div>
    </div>
  );
}
