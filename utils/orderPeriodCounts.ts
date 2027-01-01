// File: /utils/orderPeriodCounts.ts
// Today / this week / this month order cards on /admin/orders.

export type OrderPeriodKey = 'today' | 'week' | 'month';

export interface OrderPeriodCount {
  current: number;
  previous: number;
  growthPercentage: number | null;
}

export type OrderPeriodCounts = Record<OrderPeriodKey, OrderPeriodCount>;

export const ORDER_PERIOD_CARDS: { key: OrderPeriodKey; label: string; versus: string }[] = [
  { key: 'today', label: "Today's Orders", versus: 'yesterday' },
  { key: 'week', label: "This Week's Orders", versus: 'last week' },
  { key: 'month', label: "This Month's Orders", versus: 'last month' }
];

const toCount = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const mapPeriod = (raw: any): OrderPeriodCount => ({
  current: toCount(raw?.current),
  previous: toCount(raw?.previous),
  growthPercentage: typeof raw?.growth_percentage === 'number' && Number.isFinite(raw.growth_percentage)
    ? raw.growth_percentage
    : null
});

export const mapOrderPeriodCounts = (raw: any): OrderPeriodCounts => {
  const data = raw?.data ?? raw ?? {};
  return { today: mapPeriod(data.today), week: mapPeriod(data.week), month: mapPeriod(data.month) };
};

export type OrderPeriodTone = 'up' | 'down' | 'flat';

/** "▲ 20% vs yesterday (10)". No percentage exists when the previous count is 0. */
export const describeOrderPeriodChange = (
  period: OrderPeriodCount,
  versus: string
): { text: string; tone: OrderPeriodTone } => {
  const { current, previous, growthPercentage } = period;
  const base = `vs ${versus} (${previous})`;
  if (growthPercentage === null) {
    return current > 0
      ? { text: `▲ New ${base}`, tone: 'up' }
      : { text: `No orders ${base}`, tone: 'flat' };
  }
  const rounded = Math.round(Math.abs(growthPercentage) * 10) / 10;
  if (rounded === 0) return { text: `No change ${base}`, tone: 'flat' };
  return growthPercentage > 0
    ? { text: `▲ ${rounded}% ${base}`, tone: 'up' }
    : { text: `▼ ${rounded}% ${base}`, tone: 'down' };
};
