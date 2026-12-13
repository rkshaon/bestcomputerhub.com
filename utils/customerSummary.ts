// File: /utils/customerSummary.ts
// Display helpers for the admin customer summary cards
// (GET /api/v1/customers/{id}/summary/).

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole calendar days between a `YYYY-MM-DD` date and `today`. */
export function daysSince(date: string, today: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const then = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((now - then) / DAY_MS);
}

/** "Today", "Yesterday", "12 days ago", "3 months ago", "2 years ago". */
export function formatDaysAgo(date: string, today: Date = new Date()): string {
  const days = daysSince(date, today);
  if (days === null) return '—';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 60) return `${days} days ago`;
  if (days < 730) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

/** "25.0" → "25.0%"; null (nothing to divide by) → "—". */
export function formatRate(rate: string | null): string {
  if (rate === null || rate === '' || Number.isNaN(Number(rate))) return '—';
  return `${Number(rate).toFixed(1)}%`;
}

/** The return rate (nothing delivered or returned → "—"). */
export function formatReturnRate(rate: string | null): string {
  return formatRate(rate);
}
