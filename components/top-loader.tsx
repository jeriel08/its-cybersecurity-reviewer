"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NAVIGATION_START_EVENT } from "@/lib/navigation-progress";
import { cn } from "@/lib/utils";

type LoaderStatus = "idle" | "loading" | "finishing" | "fading";

export function TopLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<LoaderStatus>("idle");
  const [progress, setProgress] = useState(0);

  const isLoadingRef = useRef(false);
  const trickleTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const lastRouteRef = useRef(`${pathname}?${searchParams.toString()}`);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const completeLoading = useCallback(() => {
    if (!isLoadingRef.current) return;
    isLoadingRef.current = false;
    clearTimers();
    setStatus("finishing");
    setProgress(100);

    finishTimerRef.current = window.setTimeout(() => {
      setStatus("fading");
      fadeTimerRef.current = window.setTimeout(() => {
        setStatus("idle");
        setProgress(0);
      }, 220);
    }, 140);
  }, [clearTimers]);

  const startLoading = useCallback(() => {
    clearTimers();
    isLoadingRef.current = true;
    setStatus("loading");
    setProgress((prev) => (prev > 15 && prev < 90 ? prev : 15));

    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev < 40) return prev + 11;
        if (prev < 68) return prev + 5.5;
        if (prev < 84) return prev + 2.2;
        if (prev < 92) return prev + 0.5;
        return prev;
      });
    }, 200);

    safetyTimerRef.current = window.setTimeout(() => {
      completeLoading();
    }, 15000);
  }, [clearTimers, completeLoading]);

  useEffect(() => {
    const routeKey = `${pathname}?${searchParams.toString()}`;
    if (routeKey !== lastRouteRef.current) {
      lastRouteRef.current = routeKey;
      if (isLoadingRef.current) {
        const timer = window.setTimeout(() => completeLoading(), 0);
        return () => window.clearTimeout(timer);
      }
    }
  }, [pathname, searchParams, completeLoading]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (
          url.pathname === window.location.pathname &&
          url.search === window.location.search
        ) {
          return;
        }
        startLoading();
      } catch {
        // Ignore malformed URLs.
      }
    };

    const handleCustomStart = () => startLoading();
    const handlePopState = () => startLoading();

    document.addEventListener("click", handleDocumentClick, { capture: true });
    window.addEventListener(NAVIGATION_START_EVENT, handleCustomStart);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleDocumentClick, {
        capture: true,
      });
      window.removeEventListener(NAVIGATION_START_EVENT, handleCustomStart);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [startLoading, clearTimers]);

  if (status === "idle") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2.5px] transition-opacity duration-200",
        status === "fading" ? "opacity-0" : "opacity-100"
      )}
    >
      <div
        className="h-full bg-primary shadow-[0_0_8px_var(--color-primary)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
