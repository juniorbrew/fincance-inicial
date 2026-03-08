/**
 * FinanceOS — Environment Configuration
 *
 * Detects dev / staging / production from NEXT_PUBLIC_APP_ENV (explicit)
 * or falls back to NODE_ENV. Exposes feature flags, API endpoints, and
 * the active environment name for use across the app.
 */

export type AppEnv = 'development' | 'staging' | 'production';

// ─── Environment Detection ────────────────────────────────────────────────────

function detectEnv(): AppEnv {
  const explicit = process.env.NEXT_PUBLIC_APP_ENV as AppEnv | undefined;
  if (explicit === 'development' || explicit === 'staging' || explicit === 'production') {
    return explicit;
  }
  if (process.env.NODE_ENV === 'production') return 'production';
  return 'development';
}

export const APP_ENV: AppEnv = detectEnv();

export const IS_DEV = APP_ENV === 'development';
export const IS_STAGING = APP_ENV === 'staging';
export const IS_PROD = APP_ENV === 'production';

// ─── API Endpoints ────────────────────────────────────────────────────────────

const API_ENDPOINTS: Record<AppEnv, { baseUrl: string; supabaseUrl: string }> = {
  development: {
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL_DEV || 'http://localhost:3000/api',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  },
  staging: {
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL_STAGING || 'https://staging.financeos.online/api',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  },
  production: {
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL_PROD || 'https://financeos.online/api',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  },
};

export const endpoints = API_ENDPOINTS[APP_ENV];

// ─── Feature Flags ────────────────────────────────────────────────────────────

export interface FeatureFlags {
  /** Show AI transaction assistant */
  aiAssistant: boolean;
  /** Enable recurring transactions panel */
  recurringTransactions: boolean;
  /** Enable credit-card invoice flow */
  creditCardInvoices: boolean;
  /** Show performance metrics overlay (dev/staging only) */
  performanceOverlay: boolean;
  /** Enable detailed debug logging in the browser console */
  verboseLogging: boolean;
  /** Enable Google Analytics tracking */
  analytics: boolean;
}

const FLAGS: Record<AppEnv, FeatureFlags> = {
  development: {
    aiAssistant: true,
    recurringTransactions: true,
    creditCardInvoices: true,
    performanceOverlay: true,
    verboseLogging: true,
    analytics: false,
  },
  staging: {
    aiAssistant: true,
    recurringTransactions: true,
    creditCardInvoices: true,
    performanceOverlay: true,
    verboseLogging: true,
    analytics: true,
  },
  production: {
    aiAssistant: true,
    recurringTransactions: true,
    creditCardInvoices: true,
    performanceOverlay: false,
    verboseLogging: false,
    analytics: true,
  },
};

export const featureFlags: FeatureFlags = FLAGS[APP_ENV];

// ─── Convenience helper ───────────────────────────────────────────────────────

/** Returns true when the named flag is enabled for the current environment. */
export function isFeatureEnabled(flag: keyof FeatureFlags): boolean {
  return featureFlags[flag];
}
