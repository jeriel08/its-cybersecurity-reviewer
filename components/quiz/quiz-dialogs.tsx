"use client";

import { AlertTriangle, Loader2, Maximize2 } from "lucide-react";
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

export function EndQuizDialog({
  open,
  onOpenChange,
  answeredCount,
  unansweredCount,
  flaggedCount,
  isFinishing,
  onConfirmFinish,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  answeredCount: number;
  unansweredCount: number;
  flaggedCount: number;
  isFinishing: boolean;
  onConfirmFinish: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            onClick={() => onOpenChange(false)}
            disabled={isFinishing}
          >
            Keep Reviewing
          </Button>
          <Button type="button" onClick={onConfirmFinish} disabled={isFinishing}>
            {isFinishing && <Loader2 className="animate-spin" />}
            {answeredCount === 0 ? "Discard & Exit" : "Submit & Grade Quiz"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TimeUpOverlay({ durationMinutes }: { durationMinutes: number }) {
  return (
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
            Your {durationMinutes}-minute limit ended. Any remaining questions
            have been left unanswered and your results are being graded now.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export function ViolationOverlay({
  reason,
  secondsLeft,
  graceSeconds,
  isInvalidating,
  supportsFullscreen,
  onResume,
}: {
  reason: "fullscreen" | "visibility";
  secondsLeft: number;
  graceSeconds: number;
  isInvalidating: boolean;
  supportsFullscreen: boolean;
  onResume: () => void;
}) {
  return (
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
            {reason === "fullscreen"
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
            <Progress value={(secondsLeft / graceSeconds) * 100} />
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={onResume}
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
  );
}
