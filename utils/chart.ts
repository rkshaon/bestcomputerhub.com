// File: /utils/chart.ts
import type { BrandSalesItem, CategorySalesItem, SalesPerformanceDailyPoint } from '@/types/admin';
import type { NewCustomersDailyPoint } from '@/types/customer';
import { decodeHtmlEntities, formatCalendarDate } from '@/utils/index';
import { toMoney } from '@/utils/order';

export interface SalesTrendSeries {
  labels: string[];
  fullDates: string[];
  values: number[];
  peak: number;
}

export interface NewCustomersSeries {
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

export type CategorySalesMetric = 'revenue' | 'units';

export interface NormalizedCategorySalesItem {
  id: number | string;
  name: string;
  slug: string;
  value: number;
  salesAmount: number;
  unitsSold: number;
  percentage: number;
  color: string;
}

export interface CategorySalesChartData {
  labels: string[];
  values: number[];
  colors: string[];
  percentages: number[];
  items: NormalizedCategorySalesItem[];
  total: number;
  hasData: boolean;
}

export const CATEGORY_CHART_PALETTE = [
  '#2563EB', // Blue
  '#059669', // Emerald
  '#7C3AED', // Violet
  '#D97706', // Amber
  '#E11D48', // Rose
  '#0891B2', // Cyan
  '#4F46E5', // Indigo
  '#EA580C', // Orange
  '#0D9488', // Teal
  '#DB2777'  // Pink
] as const;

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
 * Maps backend `NewCustomersDailyPoint[]` into Chart.js-ready labels,
 * tooltip full dates, non-negative integer customer counts, and peak daily value.
 */
export function buildNewCustomersSeries(
  dailyTrend: NewCustomersDailyPoint[] | null | undefined
): NewCustomersSeries {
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

    const rawCount = point?.count === null || point?.count === undefined || typeof point?.count === 'boolean'
      ? 0
      : Number(point.count);
    values.push(Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : 0);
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

function toNonNegativeMoney(value: number | string | null | undefined): number {
  const parsed = toMoney(value);
  return parsed > 0 ? parsed : 0;
}

function toNonNegativeUnits(value: unknown): number {
  if (value === null || value === undefined || typeof value === 'boolean' || value === '') {
    return 0;
  }
  const parsed = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.round(parsed);
}

type BreakdownSalesItem = CategorySalesItem | BrandSalesItem;

function buildBreakdownSalesChartData(
  rows: BreakdownSalesItem[] | null | undefined,
  metric: CategorySalesMetric,
  fallbackName: string
): CategorySalesChartData {
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      labels: [],
      values: [],
      colors: [],
      percentages: [],
      items: [],
      total: 0,
      hasData: false
    };
  }

  const sanitized = rows.map((row, index) => {
    const decodedName = decodeHtmlEntities(row?.name).trim();
    const salesAmount = toNonNegativeMoney(row?.sales_amount);
    const unitsSold = toNonNegativeUnits(row?.units_sold);
    const value = metric === 'revenue' ? salesAmount : unitsSold;

    return {
      id: row?.id ?? index,
      name: decodedName || fallbackName,
      slug: typeof row?.slug === 'string' ? row.slug : '',
      value,
      salesAmount,
      unitsSold,
      originalIndex: index
    };
  });

  sanitized.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    const aSecondary = metric === 'revenue' ? a.unitsSold : a.salesAmount;
    const bSecondary = metric === 'revenue' ? b.unitsSold : b.salesAmount;
    if (bSecondary !== aSecondary) return bSecondary - aSecondary;
    return a.originalIndex - b.originalIndex;
  });

  const total = sanitized.reduce((sum, item) => sum + item.value, 0);
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;

  const items: NormalizedCategorySalesItem[] = sanitized.map((item, index) => {
    const rawPct = safeTotal > 0 ? (item.value / safeTotal) * 100 : 0;
    const roundedPct = Number.isFinite(rawPct) ? Math.round(rawPct * 10) / 10 : 0;
    const percentage = Object.is(roundedPct, -0) ? 0 : roundedPct;
    const color = CATEGORY_CHART_PALETTE[index % CATEGORY_CHART_PALETTE.length]!;

    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
      value: item.value,
      salesAmount: item.salesAmount,
      unitsSold: item.unitsSold,
      percentage,
      color
    };
  });

  return {
    labels: items.map((item) => item.name),
    values: items.map((item) => item.value),
    colors: items.map((item) => item.color),
    percentages: items.map((item) => item.percentage),
    items,
    total: safeTotal,
    hasData: safeTotal > 0
  };
}

/**
 * Normalizes backend `CategorySalesItem[]` into sorted Chart.js doughnut series,
 * decoded category labels, theme-consistent palette colors, and safe percentages
 * for either `revenue` (`sales_amount`) or `units` (`units_sold`).
 */
export function buildCategorySalesChartData(
  categories: CategorySalesItem[] | null | undefined,
  metric: CategorySalesMetric
): CategorySalesChartData {
  return buildBreakdownSalesChartData(categories, metric, 'Uncategorized');
}

/**
 * Normalizes backend `BrandSalesItem[]` into sorted Chart.js doughnut series,
 * decoded brand labels, theme-consistent palette colors, and safe percentages
 * calculated strictly from the returned brands' `sales_amount` or `units_sold` sums.
 */
export function buildBrandSalesChartData(
  brands: BrandSalesItem[] | null | undefined,
  metric: CategorySalesMetric
): CategorySalesChartData {
  return buildBreakdownSalesChartData(brands, metric, 'Unbranded');
}

