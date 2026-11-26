"use client";

import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import type { QuizQuestionItem } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function QuizQuestionCard({
  item,
  currentIndex,
  totalItems,
  disabled,
  onSelectOption,
  onToggleFlag,
  onPrevious,
  onNext,
  onOpenConfirm,
}: {
  item: QuizQuestionItem;
  currentIndex: number;
  totalItems: number;
  disabled: boolean;
  onSelectOption: (optionIndex: number) => void;
  onToggleFlag: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onOpenConfirm: () => void;
}) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className="shrink-0">
              Question {item.position} of {totalItems}
            </Badge>

            <Button
              type="button"
              variant={item.isFlagged ? "secondary" : "outline"}
              size="sm"
              onClick={onToggleFlag}
              disabled={disabled}
              className={cn(
                "h-7 shrink-0 gap-1.5 px-2.5 text-xs",
                item.isFlagged &&
                  "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-400"
              )}
            >
              <Flag
                className={cn(
                  "size-3.5",
                  item.isFlagged
                    ? "fill-amber-500 text-amber-500"
                    : "text-muted-foreground"
                )}
              />
              {item.isFlagged ? "Flagged" : "Flag"}
            </Button>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="max-w-full whitespace-normal text-left"
            >
              {item.category}
            </Badge>
            <Badge variant="outline">
              {item.sourceType === "term" ? "Term Item" : "Exam Item"}
            </Badge>
          </div>
        </div>

        <h2 className="text-base font-semibold leading-relaxed break-words sm:text-xl">
          {item.prompt}
        </h2>
      </CardHeader>

      <CardContent className="space-y-5 sm:space-y-6">
        <div className="grid gap-2.5 sm:gap-3">
          {item.options.map((optionText, idx) => {
            const isSelected = item.selectedOptionIndex === idx;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => onSelectOption(idx)}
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
            onClick={onPrevious}
            disabled={currentIndex === 0 || disabled}
            className="w-full sm:w-auto"
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>

          <span className="hidden text-xs text-muted-foreground sm:inline">
            Shortcuts: A–D / 1–4 answer • ←/→ navigate • F flag • N navigator
          </span>

          {currentIndex < totalItems - 1 ? (
            <Button
              type="button"
              onClick={onNext}
              disabled={disabled}
              className="w-full sm:w-auto"
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={onOpenConfirm}
              disabled={disabled}
              className="w-full sm:w-auto"
            >
              Review &amp; End Test
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
