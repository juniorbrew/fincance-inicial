/**
 * FinanceOS — Google Analytics 4 Utility
 *
 * Wraps window.gtag with typed helpers.
 * - setUserId: called after login to associate GA sessions with Supabase user IDs
 * - clearUserId: called on logout to revert to anonymous tracking
 * - pageView: called on SPA route changes
 * - event: generic GA4 event helper
 *
 * All calls are no-ops when the GA script is not loaded or when the
 * analytics feature flag is disabled.
 */

export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

/** Type-safe wrapper around window.gtag */
function gtag(...args: unknown[]) {
  if (typeof window === 'undefined') return;
  if (typeof (window as any).gtag !== 'function') return;
  (window as any).gtag(...args);
}

/**
 * Associate the authenticated Supabase user with this GA session.
 * Must be called after a successful login.
 */
export function setUserId(userId: string) {
  if (!GA_MEASUREMENT_ID || !userId) return;
  gtag('config', GA_MEASUREMENT_ID, { user_id: userId });
}

/**
 * Clear the user_id so subsequent hits are anonymous.
 * Must be called on logout.
 */
export function clearUserId() {
  if (!GA_MEASUREMENT_ID) return;
  gtag('config', GA_MEASUREMENT_ID, { user_id: undefined });
}

/**
 * Send a page_view hit — call this on every SPA route change.
 */
export function pageView(url: string, title?: string) {
  if (!GA_MEASUREMENT_ID) return;
  gtag('event', 'page_view', {
    page_location: url,
    page_title: title || document.title,
  });
}

/**
 * Send a generic GA4 event.
 */
export function gaEvent(
  eventName: string,
  params?: Record<string, unknown>
) {
  if (!GA_MEASUREMENT_ID) return;
  gtag('event', eventName, params);
}
