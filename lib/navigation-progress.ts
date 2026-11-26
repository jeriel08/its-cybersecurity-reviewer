export const NAVIGATION_START_EVENT = "app:navigation-start";

/** Dispatches a client event so the top progress bar starts for non-Link navigations (e.g., Server Action redirects). */
export function startNavigationProgress(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NAVIGATION_START_EVENT));
  }
}
