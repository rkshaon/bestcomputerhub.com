// File: /utils/priceWatchDisplay.ts
import { formatDecimalCurrency, formatRelativeTime } from '@/utils';
import type {
  CompetitorFetchStatus,
  CompetitorPriceRow
} from '@/types';

/**
 * Presentation helpers for competitor price data (issue #542).
 *
 * Prices arrive as decimal strings and may be null - a blocked, stale
 * or never-fetched competitor has no price and must read as "—", never
 * as `Tk 0` or any other invented value. Deltas and percentages come
 * computed from the backend and are only formatted here.
 */

export type FetchStatusMeta = { label: string; class: string };

const STATUS_STYLES: Record<CompetitorFetchStatus, FetchStatusMeta> = {
  OK: {
    label: 'Fetched',
    class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
  },
  NO_PRICE: {
    label: 'No price published',
    class: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
  },
  BLOCKED: {
    label: 'Blocked',
    class: 'bg-destructive/10 text-destructive border-destructive/20'
  },
  NOT_FOUND: {
    label: 'Page not found',
    class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  },
  PARSE_ERROR: {
    label: 'Price unreadable',
    class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  },
  NETWORK_ERROR: {
    label: 'Network error',
    class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  }
};

export const fetchStatusMeta = (
  status: CompetitorFetchStatus | null
): FetchStatusMeta => {
  if (!status) {
    return { label: 'Not fetched yet', class: 'bg-muted text-muted-foreground border-border' };
  }
  return STATUS_STYLES[status];
};

/** A missing price renders as "—" - never as a fabricated amount. */
export const formatWatchPrice = (
  value: string | number | null | undefined
): string => formatDecimalCurrency(value ?? '', { fallback: '—' });

export const formatDelta = (row: Pick<
  CompetitorPriceRow, 'delta' | 'delta_percent'
>): string => {
  if (row.delta === null || row.delta_percent === null) return '—';
  const percent = Number(row.delta_percent);
  const sign = percent > 0 ? '+' : '';
  return `${formatWatchPrice(row.delta)} (${sign}${percent}%)`;
};

/** Negative delta = the competitor is cheaper than us (undercut). */
export const deltaClass = (
  row: Pick<CompetitorPriceRow, 'delta'>
): string => {
  if (row.delta === null) return 'text-muted-foreground';
  return Number(row.delta) < 0
    ? 'text-destructive font-bold'
    : 'text-emerald-600 dark:text-emerald-400';
};

export const formatFetchedAt = (fetchedAt: string | null): string => {
  if (!fetchedAt) return 'never';
  return `fetched ${formatRelativeTime(fetchedAt)}`;
};
