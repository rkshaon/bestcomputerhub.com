// File: /utils/monthlyReport.ts
// Month-wise bar charts on /admin/analytics (orders, customer signups).

export interface MonthlyReportPoint {
  /** `YYYY-MM` */
  month: string;
  count: number;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const parseMonth = (month: string): { year: string; index: number } | null => {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const index = Number(match[2]) - 1;
  return index >= 0 && index < 12 ? { year: match[1] as string, index } : null;
};

/** `2026-12` becomes `Dec 2026`; an unreadable value is returned as is. */
export const monthAxisLabel = (month: string): string => {
  const parsed = parseMonth(month);
  return parsed ? `${SHORT_MONTHS[parsed.index]} ${parsed.year}` : month;
};

/** `2026-12` becomes `December 2026`, plus ` (so far)` for the unfinished month. */
export const monthTooltipTitle = (month: string, isCurrent: boolean): string => {
  const parsed = parseMonth(month);
  const name = parsed ? `${LONG_MONTHS[parsed.index]} ${parsed.year}` : month;
  return isCurrent ? `${name} (so far)` : name;
};

/** Maps `/reports/monthly-*` responses to points, oldest first. */
export const mapMonthlyReport = (raw: any): MonthlyReportPoint[] => {
  const trend = raw?.data?.monthly_trend ?? raw?.monthly_trend;
  if (!Array.isArray(trend)) return [];
  return trend
    .filter((row: any) => row && typeof row.month === 'string')
    .map((row: any) => {
      const count = Number(row.count);
      return { month: row.month as string, count: Number.isFinite(count) ? count : 0 };
    });
};
