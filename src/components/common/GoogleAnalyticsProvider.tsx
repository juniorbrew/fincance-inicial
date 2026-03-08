'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useAuth } from '@/contexts/AuthContext';
import { GA_MEASUREMENT_ID, setUserId, clearUserId, pageView } from '@/lib/analytics';
import { featureFlags } from '@/lib/env';

/**
 * GoogleAnalyticsProvider
 *
 * Responsibilities:
 * 1. Loads the GA4 gtag.js script (only when analytics flag is enabled)
 * 2. Sends page_view on every SPA route change
 * 3. Sets user_id when the user is authenticated, clears it on logout
 *
 * Rendered once inside RootLayout — has no visible output.
 */
export default function GoogleAnalyticsProvider() {
  const pathname = usePathname();
  const { user } = useAuth();
  const prevUserIdRef = useRef<string | null>(null);
  const scriptLoadedRef = useRef(false);

  // Skip entirely when analytics is disabled or no Measurement ID
  if (!featureFlags?.analytics || !GA_MEASUREMENT_ID) return null;

  // ── Sync user_id whenever auth state changes ──────────────────────────────
  useEffect(() => {
    const currentId = user?.id ?? null;
    if (currentId === prevUserIdRef?.current) return; // no change

    if (currentId) {
      setUserId(currentId);
    } else {
      clearUserId();
    }
    prevUserIdRef.current = currentId;
  }, [user]);

  // ── Track SPA page views on route change ─────────────────────────────────
  useEffect(() => {
    if (!scriptLoadedRef?.current) return; // wait until gtag is ready
    pageView(window.location?.href);
  }, [pathname]);

  const handleScriptLoad = () => {
    scriptLoadedRef.current = true;
    // Send the initial page_view after the script loads
    pageView(window.location?.href);
    // If user is already logged in when the script loads, set user_id immediately
    if (user?.id) {
      setUserId(user?.id);
      prevUserIdRef.current = user?.id;
    }
  };

  return (
    <>
      {/* Load gtag.js — strategy="afterInteractive" defers until after hydration */}
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
        onLoad={handleScriptLoad}
      />
      {/* Inline init — runs before any gtag() calls */}
      <Script
        id="ga4-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}', {
              send_page_view: false
            });
          `,
        }}
      />
    </>
  );
}
