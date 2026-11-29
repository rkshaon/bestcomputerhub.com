// File: /utils/chart.ts
import type { SalesPerformanceDailyPoint } from '@/types/admin';
import { formatCalendarDate } from '@/utils/index';
import { toMoney } from '@/utils/order';

export interface SalesTrendSeries {
  labels: string[];
  fullDates: string[];
  values: number[];
  peak: number;
}

export interface AnalyticsRevenuePoint {
  date: string;
  value: number;
  secondary: number;
}

const DEFAULT_AXIS_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: '2-digit'
};

/**
 * Formats a calendar date string (`YYYY-MM-DD`), ISO timestamp, or `Date`
 * into a concise chart axis label using native `Intl.DateTimeFormat`.
 */
export function formatChartDateLabel(
  value: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = DEFAULT_AXIS_DATE_FORMAT
): string {
  if (!value) return '';

  const formatter = new Intl.DateTimeFormat('en-US', options);

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : formatter.format(value);
  }

  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
      !Number.isNaN(utcDate.getTime()) &&
      utcDate.getUTCFullYear() === year &&
      utcDate.getUTCMonth() === month - 1 &&
      utcDate.getUTCDate() === day
    ) {
      return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(utcDate);
    }
    return '';
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? '' : formatter.format(parsed);
}

/**
 * Maps backend `SalesPerformanceDailyPoint[]` into Chart.js-ready labels,
 * tooltip full dates, numeric series values, and peak summary.
 */
export function buildSalesTrendSeries(
  dailyTrend: SalesPerformanceDailyPoint[] | null | undefined,
  metric: 'revenue' | 'orders'
): SalesTrendSeries {
  if (!Array.isArray(dailyTrend) || dailyTrend.length === 0) {
    return {
      labels: [],
      fullDates: [],
      values: [],
      peak: 0
    };
  }

  const labels: string[] = [];
  const fullDates: string[] = [];
  const values: number[] = [];

  for (const point of dailyTrend) {
    const axisLabel = formatChartDateLabel(point?.date) || 'N/A';
    const fullDate = formatCalendarDate(point?.date);
    labels.push(axisLabel);
    fullDates.push(fullDate !== 'N/A' ? fullDate : axisLabel);

    if (metric === 'revenue') {
      values.push(toMoney(point?.revenue));
    } else {
      const rawOrders = Number(point?.order_count ?? 0);
      values.push(Number.isFinite(rawOrders) ? Math.round(rawOrders) : 0);
    }
  }

  return {
    labels,
    fullDates,
    values,
    peak: values.length > 0 ? Math.max(...values) : 0
  };
}

/**
 * Preserves the mock analytics revenue series contract using native Date arithmetic
 * and `Intl.DateTimeFormat`.
 */
export function generateMockRevenueSeries(
  days: number,
  referenceDate: Date = new Date()
): AnalyticsRevenuePoint[] {
  const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 0;
  const baseDate = Number.isNaN(referenceDate.getTime()) ? new Date() : referenceDate;

  return Array.from({ length: safeDays }, (_, i) => {
    const pointDate = new Date(baseDate.getTime());
    pointDate.setDate(pointDate.getDate() - safeDays + i);
    return {
      date: formatChartDateLabel(pointDate),
      value: Math.floor(Math.random() * 500) + 1500,
      secondary: Math.floor(Math.random() * 300) + 800
    };
  });
}

/**
 * Converts space-separated HSL CSS variable channels (e.g. `213 83% 53%`)
 * into a Canvas-compatible `hsl(...)` color string.
 */
export function parseHslChannelsToCss(channels: string | null | undefined, alpha?: number): string | null {
  if (typeof channels !== 'string') return null;
  const normalized = channels.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;

  if (typeof alpha === 'number' && Number.isFinite(alpha)) {
    const clampedAlpha = Math.min(1, Math.max(0, alpha));
    return `hsl(${normalized} / ${clampedAlpha})`;
  }
  return `hsl(${normalized})`;
}
