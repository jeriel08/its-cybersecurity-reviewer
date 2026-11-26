"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { startNavigationProgress } from "@/lib/navigation-progress";
import { finishQuizAttempt, invalidateQuizAttempt } from "@/lib/quiz/actions";

export const GRACE_SECONDS = 30;
const emptySubscribe = () => () => {};

export type ViolationState = {
  reason: "fullscreen" | "visibility";
  deadline: number;
};

export function useQuizProctoring({
  attemptId,
  expiresAtMs,
  onDismissModals,
}: {
  attemptId: string;
  expiresAtMs: number;
  onDismissModals: () => void;
}) {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [examStarted, setExamStarted] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [violation, setViolation] = useState<ViolationState | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(GRACE_SECONDS);
  const [isInvalidating, setIsInvalidating] = useState(false);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [isFinishing, startFinishTransition] = useTransition();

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
    onDismissModals();
    setViolation(null);
    startNavigationProgress();

    startFinishTransition(async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      await finishQuizAttempt(attemptId);
    });
  }, [attemptId, onDismissModals]);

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

    const startViolation = (reason: ViolationState["reason"]) => {
      onDismissModals();
      setViolation((prev) => {
        if (prev) return prev;
        setSecondsLeft(GRACE_SECONDS);
        return { reason, deadline: Date.now() + GRACE_SECONDS * 1000 };
      });
    };

    const handleFullscreenChange = () => {
      if (submittingRef.current || invalidatingRef.current) return;

      if (supportsFullscreen && !document.fullscreenElement) {
        startViolation("fullscreen");
      } else if (document.fullscreenElement && !document.hidden) {
        setViolation(null);
        setSecondsLeft(GRACE_SECONDS);
      }
    };

    const handleVisibilityChange = () => {
      if (submittingRef.current || invalidatingRef.current) return;

      if (document.hidden) {
        startViolation("visibility");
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
  }, [
    examStarted,
    isFinishing,
    isTimeUp,
    onDismissModals,
    supportsFullscreen,
    triggerInvalidation,
  ]);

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

  return {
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
  };
}
