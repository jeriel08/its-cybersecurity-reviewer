"use client";

import { useState, useTransition } from "react";
import { Loader2, Play, Shuffle, Sparkles } from "lucide-react";
import { startNavigationProgress } from "@/lib/navigation-progress";
import { startQuizAttempt } from "@/lib/quiz/actions";
import type { QuizMode } from "@/lib/supabase/database.types";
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

function getModeOptions(
  totalQuestions: number,
  totalTerms: number
): Array<{
  value: QuizMode;
  title: string;
  countLabel: string;
  description: string;
}> {
  return [
    {
      value: "mixed",
      title: "Mixed Reviewer",
      countLabel: "50 random items • 50 min",
      description: `Pure random draw from all ${totalQuestions} exam items + ${totalTerms} terms.`,
    },
    {
      value: "questions_only",
      title: "Exam Questions Only",
      countLabel: "50 random items • 50 min",
      description: `Pure random draw from all ${totalQuestions} ITS Reviewer questions.`,
    },
    {
      value: "terms_only",
      title: "Terms & Frameworks Drill",
      countLabel: `${totalTerms} shuffled items • 25 min`,
      description: `Randomized multiple-choice drill on all ${totalTerms} key terms.`,
    },
  ];
}

export function StartQuizCard({
  totalQuestions,
  totalTerms,
}: {
  totalQuestions: number;
  totalTerms: number;
}) {
  const [selectedMode, setSelectedMode] = useState<QuizMode>("mixed");
  const [isPending, startTransition] = useTransition();

  const modeOptions = getModeOptions(totalQuestions, totalTerms);
  const activeOption =
    modeOptions.find((opt) => opt.value === selectedMode) ?? modeOptions[0];

  function handleStart() {
    startNavigationProgress();
    startTransition(async () => {
      await startQuizAttempt(selectedMode);
    });
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-muted/40">
      <CardHeader className="gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <Shuffle className="size-3" />
              Non-Sequential Shuffle
            </Badge>
            <Badge variant="outline">
              {totalQuestions} Questions + {totalTerms} Terms
            </Badge>
          </div>
          <CardTitle className="text-xl sm:text-2xl">
            Start a Fresh Practice Quiz
          </CardTitle>
          <CardDescription>
            Every run deals a pure random set with shuffled answer choices so
            you master the concepts instead of memorizing question order.
          </CardDescription>
        </div>

        <Button
          size="lg"
          onClick={handleStart}
          disabled={isPending}
          className="h-auto min-h-10 w-full whitespace-normal py-2.5 text-center text-sm sm:text-base"
        >
          {isPending ? (
            <>
              <Loader2 className="animate-spin" />
              Generating Quiz...
            </>
          ) : (
            <>
              <Play className="size-4" />
              Start Quiz ({activeOption.countLabel})
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent>
        <div className="grid gap-3 sm:grid-cols-3">
          {modeOptions.map((option) => {
            const isSelected = option.value === selectedMode;
            return (
              <button
                key={option.value}
                type="button"
                disabled={isPending}
                onClick={() => setSelectedMode(option.value)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-background/70 hover:bg-accent/60"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{option.title}</span>
                  {option.value === "mixed" && (
                    <Sparkles className="size-3.5 text-primary" />
                  )}
                </div>
                <span className="text-xs font-medium text-primary">
                  {option.countLabel}
                </span>
                <p className="text-xs text-muted-foreground">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
