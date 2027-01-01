// File: /utils/orderDateRange.ts
// Date presets for the admin orders list. Dates are calendar days in the
// browser's local time, sent as the sales API's inclusive start_date/end_date.

export type OrderDateRange =
  | 'all' | 'today' | 'yesterday' | 'last_3_days'
  | 'this_week' | 'last_week' | 'last_3_weeks'
  | 'this_month' | 'last_month' | 'last_3_months' | 'custom';

export const ORDER_DATE_RANGE_OPTIONS: { value: OrderDateRange; label: string }[] = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_3_days', label: 'Last 3 days' },
  { value: 'this_week', label: 'This week' },
  { value: 'last_week', label: 'Last week' },
  { value: 'last_3_weeks', label: 'Last 3 weeks' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'last_3_months', label: 'Last 3 months' },
  { value: 'custom', label: 'Custom date' }
];

const VALUES = new Set<string>(ORDER_DATE_RANGE_OPTIONS.map(o => o.value));

export const parseOrderDateRange = (value: unknown): OrderDateRange =>
  typeof value === 'string' && VALUES.has(value) ? (value as OrderDateRange) : 'all';

const pad = (n: number) => String(n).padStart(2, '0');
export const toDateParam = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
// Weeks start on Monday.
const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/**
 * Query params for a preset. "Last N days/weeks/months" are rolling windows
 * that end today and include it. Custom uses the chosen From/To days, and
 * ignores an empty side or a From that is after To.
 */
export const orderDateRangeParams = (
  range: OrderDateRange,
  custom: { from?: string; to?: string } = {},
  now: Date = new Date()
): { start_date?: string; end_date?: string } => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const span = (start: Date, end: Date) => ({ start_date: toDateParam(start), end_date: toDateParam(end) });

  switch (range) {
    case 'today': return span(today, today);
    case 'yesterday': return span(addDays(today, -1), addDays(today, -1));
    case 'last_3_days': return span(addDays(today, -2), today);
    case 'this_week': return span(startOfWeek(today), today);
    case 'last_week': {
      const start = addDays(startOfWeek(today), -7);
      return span(start, addDays(start, 6));
    }
    case 'last_3_weeks': return span(addDays(today, -20), today);
    case 'this_month': return span(new Date(today.getFullYear(), today.getMonth(), 1), today);
    case 'last_month':
      return span(
        new Date(today.getFullYear(), today.getMonth() - 1, 1),
        new Date(today.getFullYear(), today.getMonth(), 0)
      );
    case 'last_3_months': {
      // Same day three months ago (clamped to month end), plus one day.
      const monthStart = new Date(today.getFullYear(), today.getMonth() - 3, 1);
      const lastDay = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
      const back = new Date(monthStart.getFullYear(), monthStart.getMonth(), Math.min(today.getDate(), lastDay));
      return span(addDays(back, 1), today);
    }
    case 'custom': {
      const { from, to } = custom;
      if (from && to && from > to) return {};
      return { ...(from ? { start_date: from } : {}), ...(to ? { end_date: to } : {}) };
    }
    default: return {};
  }
};
