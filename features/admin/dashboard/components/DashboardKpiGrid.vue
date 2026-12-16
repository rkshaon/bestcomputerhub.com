<!-- File: /features/admin/dashboard/components/DashboardKpiGrid.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { useNow } from '@vueuse/core';
import {
  DollarSign,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Receipt,
  Clock,
  User,
  Mail
} from 'lucide-vue-next';
import { formatCurrency, formatRelativeTime } from '@/utils';
import {
  toMoney,
  calculateDeliveredRevenuePercentage,
  formatDeliveredRevenuePercentage,
  normalizeComparisonGrowth
} from '@/utils/order';
import type { SalesPerformanceReport, SalesPerformanceLastOrder } from '@/types';
import DashboardStatCard from '@/features/admin/components/DashboardStatCard.vue';
import UiCard from '@/components/ui/UiCard.vue';
import { formatSaleDate } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  performanceData: SalesPerformanceReport | null;
  performanceError: string | null;
  isPerformanceLoading: boolean;
  performanceDays: number;
  hasLoadedTodayOrders: boolean;
  todayOrdersSnapshot: number;
  lastOrderSnapshot: SalesPerformanceLastOrder | null;
}>();

const overview = computed(() => props.performanceData?.overview ?? null);
const totalRevenueAmount = computed(() => toMoney(overview.value?.total_revenue));
const deliveredOrderAmount = computed(() => toMoney(overview.value?.delivered_order_amount));
const deliveredRevenuePercentageValue = computed(() =>
  calculateDeliveredRevenuePercentage(overview.value?.delivered_order_amount, overview.value?.total_revenue)
);
const deliveredRevenuePercentage = computed(() =>
  formatDeliveredRevenuePercentage(overview.value?.delivered_order_amount, overview.value?.total_revenue)
);
const deliveredRevenueWatermarkColorClass = computed(() => {
  const pct = deliveredRevenuePercentageValue.value;
  if (pct > 75) {
    return 'text-green-700/[0.18] dark:text-green-400/[0.18]';
  }
  if (pct > 50) {
    return 'text-yellow-600/[0.22] dark:text-yellow-400/[0.18]';
  }
  return 'text-red-700/[0.18] dark:text-red-400/[0.18]';
});
const deliveredRevenueWatermarkSizeClass = computed(() => {
  const length = deliveredRevenuePercentage.value.length;
  if (length <= 3) return 'text-[length:min(104cqh,45cqw)]';
  if (length === 4) return 'text-[length:min(104cqh,35cqw)]';
  return 'text-[length:min(104cqh,29cqw)]';
});
const averageOrderValueAmount = computed(() => toMoney(overview.value?.average_order_value));
const totalOrdersCount = computed<number>(() => {
  const raw = overview.value?.total_orders;
  if (raw === null || raw === undefined) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
});
const comparison = computed(() => props.performanceData?.comparison ?? null);
const revenueGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.revenue_growth_percentage));
const orderGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.order_growth_percentage));

const todayOrders = computed<number>(() => {
  const raw = props.performanceData?.today_orders;
  if (raw !== null && raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return props.todayOrdersSnapshot;
});
const lastOrder = computed<SalesPerformanceLastOrder | null>(() => {
  if (props.performanceData?.last_order !== undefined) {
    return props.performanceData.last_order ?? null;
  }
  return props.lastOrderSnapshot;
});

const currentNow = useNow({ interval: 60_000 });

const formatLastOrderTimestamp = (order: SalesPerformanceLastOrder): string => {
  const relative = formatRelativeTime(order.created_at, {
    now: currentNow.value,
    fallback: '',
  });
  if (relative) {
    return relative;
  }
  return formatSaleDate(order.sale_date);
};

const formatLastOrderTooltip = (order: SalesPerformanceLastOrder): string | undefined => {
  if (typeof order.created_at === 'string' && order.created_at.trim()) {
    const parsed = new Date(order.created_at.trim());
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      });
    }
  }
  const saleDateFallback = formatSaleDate(order.sale_date);
  return saleDateFallback !== 'N/A' ? saleDateFallback : undefined;
};

const kpiCardLayoutClasses = {
  cardClass: 'p-4 sm:p-5 xl:p-3 rounded-xl',
  iconBoxClass: 'w-11 h-11 xl:w-9 xl:h-9 rounded-xl',
  iconClass: 'w-5 h-5',
  valueClass: 'text-2xl sm:text-3xl xl:text-xl',
};
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)] gap-3">
    <DashboardStatCard
      label="Total Revenue"
      :value="performanceError && !performanceData ? '—' : formatCurrency(totalRevenueAmount)"
      :icon="DollarSign"
      :trend="performanceError && !performanceData ? undefined : revenueGrowth"
      :trend-tooltip="`Revenue growth compared to previous ${performanceDays} days`"
      :is-loading="isPerformanceLoading"
      color="bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600"
      v-bind="kpiCardLayoutClasses"
    >
      <template #background>
        <div
          v-if="!isPerformanceLoading && !(performanceError && !performanceData)"
          class="w-full h-full flex items-end justify-end pr-3 sm:pr-4 xl:pr-2.5 [container-type:size]"
        >
          <span
            :class="[
              'font-display font-black leading-none tracking-tighter whitespace-nowrap translate-y-[0.1em] transition-colors duration-300',
              deliveredRevenueWatermarkSizeClass,
              deliveredRevenueWatermarkColorClass
            ]"
          >
            {{ deliveredRevenuePercentage }}
          </span>
        </div>
      </template>
      <template #footer>
        <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] space-y-0.5">
          <div class="flex items-center justify-between gap-2">
            <span
              class="text-muted-foreground font-medium"
              title="Share of Total Revenue from delivered orders"
            >
              Delivered ({{ deliveredRevenuePercentage }})
            </span>
            <span class="font-bold text-foreground tabular-nums">
              {{ performanceError && !performanceData ? '—' : formatCurrency(deliveredOrderAmount) }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-2 text-muted-foreground">
            <span>Last {{ performanceDays }} days</span>
            <span v-if="revenueGrowth !== undefined">vs. prev. {{ performanceDays }}d</span>
          </div>
        </div>
      </template>
    </DashboardStatCard>

    <DashboardStatCard
      label="Total Orders"
      :value="performanceError && !performanceData ? '—' : totalOrdersCount.toLocaleString()"
      :icon="ShoppingBag"
      :trend="performanceError && !performanceData ? undefined : orderGrowth"
      :trend-tooltip="`Order volume growth compared to previous ${performanceDays} days`"
      :is-loading="isPerformanceLoading"
      to="/admin/orders/"
      color="bg-blue-100 dark:bg-blue-950/30 text-blue-600"
      v-bind="kpiCardLayoutClasses"
    >
      <template #footer>
        <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
          <span>Last {{ performanceDays }} days</span>
          <span v-if="orderGrowth !== undefined">vs. prev. {{ performanceDays }}d</span>
        </div>
      </template>
    </DashboardStatCard>

    <DashboardStatCard
      label="Average Order Value"
      :value="performanceError && !performanceData ? '—' : formatCurrency(averageOrderValueAmount)"
      :icon="TrendingUp"
      :is-loading="isPerformanceLoading"
      color="bg-amber-100 dark:bg-amber-950/30 text-amber-600"
      v-bind="kpiCardLayoutClasses"
    >
      <template #footer>
        <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
          <span>Last {{ performanceDays }} days</span>
          <span>Per order avg.</span>
        </div>
      </template>
    </DashboardStatCard>

    <!-- Real-time Operational Cards (stay visible independently of performance loading state) -->
    <DashboardStatCard
      label="Today's Orders"
      :value="hasLoadedTodayOrders ? todayOrders.toLocaleString('en-US') : '—'"
      :icon="ShoppingCart"
      to="/admin/orders/"
      color="bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600"
      v-bind="kpiCardLayoutClasses"
    >
      <template #footer>
        <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
          <span>Today</span>
          <span>Live count</span>
        </div>
      </template>
    </DashboardStatCard>

    <UiCard class="sm:col-span-2 xl:col-span-1 p-4 sm:p-5 xl:p-3 rounded-xl flex flex-col justify-center">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center shrink-0 bg-violet-100 dark:bg-violet-950/30 text-violet-600">
          <Receipt class="w-5 h-5" />
        </div>

        <div v-if="lastOrder" class="flex-1 min-w-0 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Last Order</p>
            <span
              class="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0"
              :title="formatLastOrderTooltip(lastOrder)"
            >
              <Clock class="w-3 h-3 text-muted-foreground shrink-0" />
              <span>{{ formatLastOrderTimestamp(lastOrder) }}</span>
            </span>
          </div>

          <div class="flex items-baseline justify-between gap-2 flex-wrap">
            <NuxtLink
              :to="`/admin/orders/${lastOrder.id}/`"
              class="text-xl sm:text-2xl xl:text-lg font-display font-black tracking-tight text-foreground hover:text-primary transition-colors"
            >
              #{{ lastOrder.id }}
            </NuxtLink>
            <p class="text-xl sm:text-2xl xl:text-lg font-display font-black tracking-tight text-foreground">
              {{ formatCurrency(toMoney(lastOrder.total_amount)) }}
            </p>
          </div>

          <div class="pt-1.5 border-t border-border/70 flex flex-col sm:flex-row sm:items-center xl:flex-col xl:items-stretch gap-1 sm:gap-4 xl:gap-0.5 text-[11px] text-muted-foreground">
            <div class="flex items-center gap-1.5 min-w-0">
              <User class="w-3 h-3 text-muted-foreground shrink-0" />
              <span class="font-semibold text-foreground truncate">{{ lastOrder.customer_name || 'Guest Customer' }}</span>
            </div>
            <div class="flex items-center gap-1.5 min-w-0">
              <Mail class="w-3 h-3 text-muted-foreground shrink-0" />
              <span class="truncate">{{ lastOrder.customer_email || 'No email provided' }}</span>
            </div>
          </div>
        </div>

        <div v-else class="flex-1 min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Last Order</p>
          <p class="text-sm font-display font-bold text-foreground">
            {{ performanceError && !performanceData ? 'Unavailable' : isPerformanceLoading && !performanceData ? 'Loading...' : 'No orders yet' }}
          </p>
          <p class="text-[11px] text-muted-foreground mt-0.5 leading-snug">
            Most recent order details will appear here.
          </p>
        </div>
      </div>
    </UiCard>
  </div>
</template>
