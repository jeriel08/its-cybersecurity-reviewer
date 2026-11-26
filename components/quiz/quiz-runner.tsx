"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { saveAnswer, toggleFlag } from "@/lib/quiz/actions";
import {
  getQuizDurationMinutes,
  getQuizExpiresAtMs,
  type QuizQuestionItem,
} from "@/lib/quiz/types";
import {
  EndQuizDialog,
  TimeUpOverlay,
  ViolationOverlay,
} from "@/components/quiz/quiz-dialogs";
import { QuizNavigatorDrawer } from "@/components/quiz/quiz-navigator-drawer";
import { QuizQuestionCard } from "@/components/quiz/quiz-question-card";
import { QuizStartScreen } from "@/components/quiz/quiz-start-screen";
import { QuizStatusBar } from "@/components/quiz/quiz-status-bar";
import {
  GRACE_SECONDS,
  useQuizProctoring,
} from "@/components/quiz/use-quiz-proctoring";

const DESKTOP_MEDIA_QUERY = "(min-width: 640px)";

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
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
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [navOpen, setNavOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    () => true
  );

  const dismissModals = useCallback(() => {
    setNavOpen(false);
    setConfirmOpen(false);
  }, []);

  const {
    isClient,
    supportsFullscreen,
    remainingSeconds,
    examStarted,
    entryError,
    violation,
    secondsLeft,
    isInvalidating,
    isTimeUp,
    isFinishing,
    handleStartExam,
    handleResumeFromViolation,
    handleConfirmFinish,
  } = useQuizProctoring({
    attemptId,
    expiresAtMs,
    onDismissModals: dismissModals,
  });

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

  if (!currentItem) {
    return null;
  }

  const isCriticalTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isLowTime =
    remainingSeconds !== null &&
    remainingSeconds > 60 &&
    remainingSeconds <= 300;
  const controlsDisabled = isFinishing || isTimeUp || Boolean(violation);

  if (!examStarted && !isTimeUp) {
    return (
      <QuizStartScreen
        mode={mode}
        totalQuestions={items.length}
        durationMinutes={durationMinutes}
        showFullscreenCopy={!isClient || supportsFullscreen}
        entryError={entryError}
        onStartExam={handleStartExam}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6 exam-protected select-none">
      <QuizStatusBar
        mode={mode}
        answeredCount={answeredCount}
        totalItems={items.length}
        flaggedCount={flaggedCount}
        progressPct={progressPct}
        saveState={saveState}
        remainingSeconds={remainingSeconds}
        isLowTime={isLowTime}
        isCriticalTime={isCriticalTime}
        disabled={controlsDisabled}
        onOpenNavigator={() => setNavOpen(true)}
        onOpenConfirm={() => setConfirmOpen(true)}
      />

      <QuizQuestionCard
        item={currentItem}
        currentIndex={currentIndex}
        totalItems={items.length}
        disabled={controlsDisabled}
        onSelectOption={handleSelectOption}
        onToggleFlag={handleToggleFlag}
        onPrevious={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
        onNext={() =>
          setCurrentIndex((prev) => Math.min(items.length - 1, prev + 1))
        }
        onOpenConfirm={() => setConfirmOpen(true)}
      />

      <QuizNavigatorDrawer
        open={navOpen}
        onOpenChange={setNavOpen}
        isDesktop={isDesktop}
        items={items}
        currentIndex={currentIndex}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
        onSelectQuestion={setCurrentIndex}
      />

      <EndQuizDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        answeredCount={answeredCount}
        unansweredCount={unansweredCount}
        flaggedCount={flaggedCount}
        isFinishing={isFinishing}
        onConfirmFinish={handleConfirmFinish}
      />

      {isTimeUp && <TimeUpOverlay durationMinutes={durationMinutes} />}

      {violation && !isTimeUp && (
        <ViolationOverlay
          reason={violation.reason}
          secondsLeft={secondsLeft}
          graceSeconds={GRACE_SECONDS}
          isInvalidating={isInvalidating}
          supportsFullscreen={supportsFullscreen}
          onResume={handleResumeFromViolation}
        />
      )}
    </div>
  );
}
