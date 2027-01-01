<!-- File: /pages/admin/analytics/index.vue -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  RefreshCcw,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Users,
  Repeat2,
  Radio,
  AlertCircle,
  ShieldAlert,
  RotateCw
} from 'lucide-vue-next';
import { cn, formatCurrency } from '@/utils';
import { toMoney, normalizeComparisonGrowth } from '@/utils/order';
import { formatRate } from '@/utils/customerSummary';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useDashboardReports } from '@/features/admin/dashboard/composables/useDashboardReports';
import { useLiveVisitors } from '@/composables/useLiveVisitors';
import { useSalesService } from '@/composables/useSalesService';
import { useCustomerService } from '@/composables/useCustomerService';
import DashboardStatCard from '@/features/admin/components/DashboardStatCard.vue';
import DashboardSalesTrendCard from '@/features/admin/dashboard/components/DashboardSalesTrendCard.vue';
import DashboardTopSellingCard from '@/features/admin/dashboard/components/DashboardTopSellingCard.vue';
import DashboardRestockInsightCard from '@/features/admin/dashboard/components/DashboardRestockInsightCard.vue';
import AnalyticsMonthlyBarCard from '@/features/admin/dashboard/components/AnalyticsMonthlyBarCard.vue';
import DashboardTrafficCard from '@/features/admin/dashboard/components/DashboardTrafficCard.vue';

definePageMeta({
  layout: 'admin'
});

const TIMEFRAME_OPTIONS = [7, 30, 90] as const;

const { hasPermission } = useAdminPermissions();
const canViewSalesPerformance = computed(() => hasPermission('sale_api.view_sale'));
const canViewCustomerReport = computed(() => hasPermission('customer_api.view_customerprofile'));

const performanceDays = ref<number>(30);

const salesService = useSalesService();
const customerService = useCustomerService();
const monthlyOrdersRef = ref<InstanceType<typeof AnalyticsMonthlyBarCard> | null>(null);
const monthlySignupsRef = ref<InstanceType<typeof AnalyticsMonthlyBarCard> | null>(null);

const {
  performanceData,
  isPerformanceLoading,
  performanceError,
  topSellingData,
  isTopSellingLoading,
  topSellingError,
  failedTopSellingImages,
  newCustomersData,
  isNewCustomersLoading,
  newCustomersError,
  customerOverview,
  isCustomerOverviewLoading,
  customerOverviewError,
  restockInsightData,
  isRestockInsightLoading,
  restockInsightError,
  trafficData,
  isTrafficLoading,
  trafficError,
  fetchPerformance,
  fetchTopSellingProducts,
  fetchNewCustomersReport,
  fetchCustomerOverview,
  fetchRestockInsight,
  fetchTrafficReport
} = useDashboardReports({
  days: performanceDays,
  canViewSalesPerformance,
  canViewCustomerReport
});

const {
  count: liveVisitorCount,
  isLoading: isLiveVisitorsLoading,
  error: liveVisitorsError,
  fetchLiveVisitors
} = useLiveVisitors();

// Both permissions: matches the overview report's own backend gate
// (customer_api.view_customerprofile and sale_api.view_sale), the same
// pair the Customers page's overview card already requires.
const canViewRetentionRate = computed(() => canViewSalesPerformance.value && canViewCustomerReport.value);

const isRefreshing = computed(
  () =>
    isPerformanceLoading.value ||
    isTopSellingLoading.value ||
    isNewCustomersLoading.value ||
    isCustomerOverviewLoading.value ||
    isRestockInsightLoading.value ||
    isTrafficLoading.value
);

const dailyTrend = computed(() => performanceData.value?.daily_trend || []);
const overview = computed(() => performanceData.value?.overview ?? null);
const comparison = computed(() => performanceData.value?.comparison ?? null);

const totalRevenueAmount = computed(() => toMoney(overview.value?.total_revenue));
const averageOrderValueAmount = computed(() => toMoney(overview.value?.average_order_value));
const totalOrdersCount = computed<number>(() => {
  const parsed = Number(overview.value?.total_orders);
  return Number.isFinite(parsed) ? parsed : 0;
});
const revenueGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.revenue_growth_percentage));
const orderGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.order_growth_percentage));

const newCustomersTotal = computed<number>(() => {
  const trend = newCustomersData.value?.daily_trend;
  if (!Array.isArray(trend)) return 0;
  return trend.reduce((sum, point) => sum + (Number(point?.count) || 0), 0);
});

const markTopSellingImageFailed = (index: number, url: string) => {
  const key = `${index}:${url}`;
  if (!failedTopSellingImages.value[key]) {
    failedTopSellingImages.value = {
      ...failedTopSellingImages.value,
      [key]: true
    };
  }
};

const refreshAnalytics = async () => {
  const tasks: Promise<unknown>[] = [];
  if (canViewSalesPerformance.value) {
    tasks.push(fetchPerformance(), fetchTopSellingProducts(), fetchRestockInsight(), fetchTrafficReport());
  }
  if (canViewCustomerReport.value) {
    tasks.push(fetchNewCustomersReport());
  }
  if (canViewRetentionRate.value) {
    tasks.push(fetchCustomerOverview());
  }
  await Promise.allSettled(tasks);
};

// The monthly charts take no filter, so only the refresh button reloads them.
const refreshAll = async () => {
  await Promise.allSettled([
    refreshAnalytics(),
    monthlyOrdersRef.value?.refresh(),
    monthlySignupsRef.value?.refresh()
  ]);
};

watch(performanceDays, refreshAnalytics);

onMounted(refreshAnalytics);
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-700">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div>
        <div class="flex items-center gap-2 text-primary font-bold text-[10px] uppercase tracking-[0.2em] mb-2">
          <div class="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
          Enterprise Intelligence Engine
        </div>
        <h1 class="text-3xl font-display font-extrabold tracking-tight">Market Analytics</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Real sales performance and top product metrics for the selected period.</p>
      </div>

      <div class="flex items-center gap-3">
        <div class="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1 shadow-sm">
          <button
            v-for="d in TIMEFRAME_OPTIONS"
            :key="d"
            type="button"
            @click="performanceDays = d"
            :class="cn(
              'px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer',
              performanceDays === d ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            )"
          >
            {{ d }}D
          </button>
        </div>
        <UiButton variant="outline" class="rounded-2xl h-11 px-4 gap-2 border-slate-200 dark:border-slate-800" :disabled="isRefreshing" @click="refreshAll">
          <RefreshCcw :class="cn('w-4 h-4', isRefreshing && 'animate-spin')" />
        </UiButton>
      </div>
    </div>

    <!-- Permission Fallback -->
    <UiCard v-if="!canViewSalesPerformance && !canViewCustomerReport" class="p-6 rounded-xl border border-border">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
          <ShieldAlert class="w-5 h-5" />
        </div>
        <div class="space-y-1">
          <h2 class="text-base font-display font-bold text-foreground">No Reports Available</h2>
          <p class="text-xs text-muted-foreground leading-relaxed">
            You don't have permission to view any analytics reports yet. Use the navigation menu to access your permitted modules.
          </p>
        </div>
      </div>
    </UiCard>

    <template v-else>
      <!-- Scoped Performance Report Error Banner -->
      <div
        v-if="canViewSalesPerformance && performanceError"
        class="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs font-bold flex items-center justify-between gap-3 flex-wrap"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ performanceError }}</span>
        </div>
        <button
          type="button"
          @click="fetchPerformance"
          :disabled="isPerformanceLoading"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer shrink-0"
        >
          <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isPerformanceLoading }" />
          <span>Retry</span>
        </button>
      </div>

      <!-- Quick Stats Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatCard
          v-if="canViewSalesPerformance"
          label="Net Revenue"
          :value="performanceError && !performanceData ? '—' : formatCurrency(totalRevenueAmount)"
          :icon="DollarSign"
          :trend="performanceError && !performanceData ? undefined : revenueGrowth"
          :trend-tooltip="`Revenue growth vs. previous ${performanceDays} days`"
          :is-loading="isPerformanceLoading"
          color="bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <p class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground">Last {{ performanceDays }} days</p>
          </template>
        </DashboardStatCard>

        <DashboardStatCard
          v-if="canViewSalesPerformance"
          label="Total Orders"
          :value="performanceError && !performanceData ? '—' : totalOrdersCount.toLocaleString('en-US')"
          :icon="ShoppingBag"
          :trend="performanceError && !performanceData ? undefined : orderGrowth"
          :trend-tooltip="`Order volume growth vs. previous ${performanceDays} days`"
          :is-loading="isPerformanceLoading"
          color="bg-blue-100 dark:bg-blue-950/30 text-blue-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <p class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground">Last {{ performanceDays }} days</p>
          </template>
        </DashboardStatCard>

        <DashboardStatCard
          v-if="canViewSalesPerformance"
          label="Avg. Order Value"
          :value="performanceError && !performanceData ? '—' : formatCurrency(averageOrderValueAmount)"
          :icon="TrendingUp"
          :is-loading="isPerformanceLoading"
          color="bg-amber-100 dark:bg-amber-950/30 text-amber-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <p class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground">Per order, last {{ performanceDays }} days</p>
          </template>
        </DashboardStatCard>

        <DashboardStatCard
          v-if="canViewCustomerReport"
          label="New Customers"
          :value="newCustomersError && !newCustomersData ? '—' : newCustomersTotal.toLocaleString('en-US')"
          :icon="Users"
          :is-loading="isNewCustomersLoading"
          color="bg-violet-100 dark:bg-violet-950/30 text-violet-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <div class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground flex items-center justify-between gap-2">
              <span>Last {{ performanceDays }} days</span>
              <button
                v-if="newCustomersError"
                type="button"
                class="text-destructive font-bold hover:underline cursor-pointer"
                @click="fetchNewCustomersReport"
              >
                Retry
              </button>
            </div>
          </template>
        </DashboardStatCard>

        <DashboardStatCard
          v-if="canViewRetentionRate"
          label="Retention Rate"
          :value="customerOverviewError && !customerOverview ? '—' : formatRate(customerOverview?.repeat_rate ?? null)"
          :icon="Repeat2"
          :is-loading="isCustomerOverviewLoading"
          color="bg-rose-100 dark:bg-rose-950/30 text-rose-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <div class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground flex items-center justify-between gap-2">
              <span>Repeat customers, all time</span>
              <button
                v-if="customerOverviewError"
                type="button"
                class="text-destructive font-bold hover:underline cursor-pointer"
                @click="fetchCustomerOverview"
              >
                Retry
              </button>
            </div>
          </template>
        </DashboardStatCard>

        <DashboardStatCard
          label="Live Visitors"
          :value="liveVisitorsError && liveVisitorCount === null ? '—' : (liveVisitorCount ?? 0).toLocaleString('en-US')"
          :icon="Radio"
          :is-loading="isLiveVisitorsLoading && liveVisitorCount === null"
          color="bg-sky-100 dark:bg-sky-950/30 text-sky-600"
          card-class="p-6 rounded-xl"
        >
          <template #footer>
            <div class="pt-2 border-t border-border/70 text-[11px] text-muted-foreground flex items-center justify-between gap-2">
              <span>On the storefront right now</span>
              <button
                v-if="liveVisitorsError"
                type="button"
                class="text-destructive font-bold hover:underline cursor-pointer"
                @click="fetchLiveVisitors"
              >
                Retry
              </button>
            </div>
          </template>
        </DashboardStatCard>
      </div>

      <!-- Month-wise reports (last 12 months, no filters) -->
      <div v-if="canViewSalesPerformance || canViewCustomerReport" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <AnalyticsMonthlyBarCard
          v-if="canViewCustomerReport"
          ref="monthlySignupsRef"
          title="Customer Sign-ups by Month"
          :noun="['sign-up', 'sign-ups']"
          :fetcher="customerService.getMonthlySignups"
          color="#7c3aed"
          chart-label="Customer sign-ups by month bar chart"
        />
        <AnalyticsMonthlyBarCard
          v-if="canViewSalesPerformance"
          ref="monthlyOrdersRef"
          title="Orders by Month"
          :noun="['order', 'orders']"
          :fetcher="salesService.getMonthlyOrders"
          color="#2563eb"
          chart-label="Orders by month bar chart"
        />
      </div>

      <!-- Revenue Trend + Top Products -->
      <div v-if="canViewSalesPerformance" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <DashboardSalesTrendCard
          :daily-trend="dailyTrend"
          :performance-days="performanceDays"
          :is-loading="isPerformanceLoading"
          :error="performanceError"
          @retry="fetchPerformance"
        />

        <DashboardTopSellingCard
          :top-selling-data="topSellingData"
          :performance-days="performanceDays"
          :is-loading="isTopSellingLoading"
          :error="topSellingError"
          :failed-images="failedTopSellingImages"
          @retry="fetchTopSellingProducts"
          @image-error="markTopSellingImageFailed"
        />
      </div>

      <!-- Restock Insight -->
      <div v-if="canViewSalesPerformance" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <DashboardRestockInsightCard
          :restock-insight-data="restockInsightData"
          :performance-days="performanceDays"
          :is-loading="isRestockInsightLoading"
          :error="restockInsightError"
          @retry="fetchRestockInsight"
        />
      </div>

      <!-- GA4 Traffic & Conversion -->
      <div v-if="canViewSalesPerformance" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <DashboardTrafficCard
          :traffic-data="trafficData"
          :performance-days="performanceDays"
          :is-loading="isTrafficLoading"
          :error="trafficError"
          @retry="fetchTrafficReport"
        />
      </div>
    </template>
  </div>
</template>
