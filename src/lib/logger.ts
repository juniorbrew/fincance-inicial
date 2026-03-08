/**
 * FinanceOS — Structured Logger
 *
 * Log levels per environment:
 *   development  → debug | info | warn | error  (all levels)
 *   staging      → info  | warn | error
 *   production   → warn  | error  (silent in console, errors still captured)
 *
 * Usage:
 *   import { logger } from '@/lib/logger';
 *   logger.debug('[MyComponent] state:', value);
 *   logger.info('[Service] data loaded');
 *   logger.warn('[Auth] session expiring soon');
 *   logger.error('[API] request failed', err);
 */

import { APP_ENV, IS_DEV, IS_STAGING } from './env';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: Record<typeof APP_ENV, LogLevel> = {
  development: 'debug',
  staging: 'info',
  production: 'warn',
};

const minPriority = LEVEL_PRIORITY[MIN_LEVEL[APP_ENV]];

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= minPriority;
}

function prefix(level: LogLevel): string {
  const env = IS_DEV ? 'DEV' : IS_STAGING ? 'STG' : 'PRD';
  return `[FinanceOS:${env}]`;
}

function formatArgs(level: LogLevel, message: string, ...args: unknown[]): [string, ...unknown[]] {
  return [`${prefix(level)} ${message}`, ...args];
}

export const logger = {
  debug(message: string, ...args: unknown[]): void {
    if (!shouldLog('debug')) return;
    console.debug(...formatArgs('debug', message, ...args));
  },

  info(message: string, ...args: unknown[]): void {
    if (!shouldLog('info')) return;
    console.info(...formatArgs('info', message, ...args));
  },

  warn(message: string, ...args: unknown[]): void {
    if (!shouldLog('warn')) return;
    console.warn(...formatArgs('warn', message, ...args));
  },

  error(message: string, ...args: unknown[]): void {
    if (!shouldLog('error')) return;
    console.error(...formatArgs('error', message, ...args));
  },

  /** Group multiple debug lines under a collapsible label (dev/staging only). */
  group(label: string, fn: () => void): void {
    if (!shouldLog('debug')) return;
    console.group(`${prefix('debug')} ${label}`);
    fn();
    console.groupEnd();
  },
};

export default logger;
