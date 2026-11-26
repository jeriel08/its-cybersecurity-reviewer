import { CheckCircle2, Flag, HelpCircle, XCircle } from "lucide-react";
import type { ReviewedAnswerItem } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function ReviewedQuestionCard({ item }: { item: ReviewedAnswerItem }) {
  const isUnanswered = item.selectedOptionIndex === null;

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Badge variant="outline">#{item.position}</Badge>
          <Badge
            variant="secondary"
            className="max-w-full whitespace-normal text-left"
          >
            {item.category}
          </Badge>
          <Badge variant="outline">
            {item.sourceType === "term" ? "Term Item" : "Exam Item"}
          </Badge>
          {item.isFlagged && (
            <Badge variant="outline" className="gap-1">
              <Flag className="size-3 fill-amber-500 text-amber-500" />
              Flagged
            </Badge>
          )}
        </div>

        {item.isCorrect ? (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="size-3" />
            Correct
          </Badge>
        ) : isUnanswered ? (
          <Badge variant="destructive" className="gap-1">
            <HelpCircle className="size-3" />
            Unanswered
          </Badge>
        ) : (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="size-3" />
            Incorrect
          </Badge>
        )}
      </div>

      <p className="font-medium leading-relaxed break-words">{item.prompt}</p>

      <div className="grid gap-2">
        {item.options.map((optText, idx) => {
          const isCorrectOption = idx === item.correctOptionIndex;
          const isUserSelected = idx === item.selectedOptionIndex;

          return (
            <div
              key={`${item.id}-opt-${idx}`}
              className={cn(
                "flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-3.5",
                isCorrectOption
                  ? "border-success/50 bg-success/10 text-foreground"
                  : isUserSelected
                    ? "border-destructive/50 bg-destructive/10 text-foreground"
                    : "border-border bg-muted/20 text-muted-foreground"
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border text-xs font-semibold",
                    isCorrectOption
                      ? "border-success bg-success text-success-foreground"
                      : isUserSelected
                        ? "border-destructive bg-destructive text-destructive-foreground"
                        : "border-border bg-background"
                  )}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="min-w-0 break-words leading-relaxed">
                  {optText}
                </span>
              </div>

              {(isCorrectOption || isUserSelected) && (
                <div className="shrink-0 pl-8 text-xs font-medium sm:pl-0 sm:pt-0.5">
                  {isCorrectOption && (
                    <span className="text-success">
                      {isUserSelected ? "Your answer ✓" : "Correct answer"}
                    </span>
                  )}
                  {!isCorrectOption && isUserSelected && (
                    <span className="text-destructive">Your answer</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
