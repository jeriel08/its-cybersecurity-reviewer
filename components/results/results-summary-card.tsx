"use client";

import {
  CheckCircle2,
  Flag,
  HelpCircle,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ResultsSummaryCard({
  total,
  score,
  pct,
  passed,
  correctCount,
  incorrectCount,
  unansweredCount,
  flaggedCount,
  isPending,
  onStartAnother,
}: {
  total: number;
  score: number;
  pct: number;
  passed: boolean;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  flaggedCount: number;
  isPending: boolean;
  onStartAnother: () => void;
}) {
  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-muted/40">
      <CardHeader className="gap-4">
        <div className="space-y-2">
          <Badge variant={passed ? "success" : "destructive"}>
            {passed ? "Exam Ready (≥ 70%)" : "Keep Practicing (< 70%)"}
          </Badge>
          <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
            {score} / {total}{" "}
            <span className="text-muted-foreground font-semibold">
              ({pct}%)
            </span>
          </CardTitle>
          <CardDescription>
            Review every question below, or start a brand-new pure random set
            from the full question and term bank.
          </CardDescription>
        </div>

        <Button
          size="lg"
          onClick={onStartAnother}
          disabled={isPending}
          className="h-auto min-h-10 w-full whitespace-normal py-2.5 text-center text-sm sm:text-base"
        >
          {isPending ? (
            <>
              <Loader2 className="animate-spin" />
              Generating New Set...
            </>
          ) : (
            <>
              <RotateCcw className="size-4" />
              Start Another {total}-Item Quiz
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border bg-background/70 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-success" />
              Correct
            </div>
            <div className="mt-1 text-xl font-bold">{correctCount}</div>
          </div>
          <div className="rounded-lg border bg-background/70 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <XCircle className="size-3.5 text-destructive" />
              Incorrect
            </div>
            <div className="mt-1 text-xl font-bold">{incorrectCount}</div>
          </div>
          <div className="rounded-lg border bg-background/70 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <HelpCircle className="size-3.5 text-muted-foreground" />
              Unanswered
            </div>
            <div className="mt-1 text-xl font-bold">{unansweredCount}</div>
          </div>
          <div className="rounded-lg border bg-background/70 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flag className="size-3.5 text-amber-500" />
              Flagged
            </div>
            <div className="mt-1 text-xl font-bold">{flaggedCount}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
