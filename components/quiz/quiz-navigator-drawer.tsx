"use client";

import type { QuizQuestionItem } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export function QuizNavigatorDrawer({
  open,
  onOpenChange,
  isDesktop,
  items,
  currentIndex,
  answeredCount,
  flaggedCount,
  onSelectQuestion,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isDesktop: boolean;
  items: QuizQuestionItem[];
  currentIndex: number;
  answeredCount: number;
  flaggedCount: number;
  onSelectQuestion: (index: number) => void;
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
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
                    onSelectQuestion(idx);
                    onOpenChange(false);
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
              />
            }
          >
            Close
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
