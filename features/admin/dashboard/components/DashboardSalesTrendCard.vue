<!-- File: /features/admin/dashboard/components/DashboardSalesTrendCard.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { buildSalesTrendSeries } from '@/utils/chart';
import type { ChartOptions } from 'chart.js';
import type { SalesPerformanceReport } from '@/types';
import AdminLineChart, { type AdminLineChartDataset } from '@/features/admin/components/AdminLineChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';

const props = defineProps<{
  dailyTrend: NonNullable<SalesPerformanceReport['daily_trend']>;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
}>();

defineEmits<{
  (e: 'retry'): void;
}>();

const activeTrendMetric = ref<'revenue' | 'orders'>('revenue');

const salesTrendSeries = computed(() => buildSalesTrendSeries(props.dailyTrend, activeTrendMetric.value));

const salesTrendDatasets = computed<AdminLineChartDataset[]>(() => {
  const isRevenue = activeTrendMetric.value === 'revenue';
  const color = isRevenue ? '#059669' : '#2563EB';
  const fill = isRevenue ? 'rgba(5, 150, 105, 0.12)' : 'rgba(37, 99, 235, 0.12)';

  return [
    {
      label: isRevenue ? 'Revenue' : 'Orders',
      data: salesTrendSeries.value.values,
      borderColor: color,
      backgroundColor: fill,
      borderWidth: 2.5,
      fill: true,
      tension: 0.3
    }
  ];
});

const salesTrendOptions = computed<ChartOptions<'line'>>(() => ({
  scales: {
    y: {
      beginAtZero: true,
      ticks: activeTrendMetric.value === 'orders' ? { precision: 0 } : {}
    }
  }
}));

const formatTrendYAxis = (value: number): string => {
  if (activeTrendMetric.value === 'revenue') {
    return formatCurrency(value);
  }
  return Math.round(value).toLocaleString('en-US');
};

const formatTrendTooltipValue = (value: number): string => {
  if (activeTrendMetric.value === 'revenue') {
    return formatCurrency(value);
  }
  const count = Math.round(value);
  return `${count.toLocaleString('en-US')} ${count === 1 ? 'order' : 'orders'}`;
};

const formatTrendTooltipTitle = (label: string, index: number): string => {
  return salesTrendSeries.value.fullDates[index] || label;
};
</script>

<template>
  <UiCard class="lg:col-span-8 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">Daily Sales Trend</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          Showing daily breakdown for the last {{ performanceDays }} days
        </p>
      </div>

      <!-- Metric Toggle -->
      <div class="flex items-center gap-1 self-start sm:self-auto bg-muted/50 p-1 rounded-xl border border-border">
        <button
          type="button"
          @click="activeTrendMetric = 'revenue'"
          :class="[
            'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
            activeTrendMetric === 'revenue' ? 'bg-emerald-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          Revenue
        </button>
        <button
          type="button"
          @click="activeTrendMetric = 'orders'"
          :class="[
            'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
            activeTrendMetric === 'orders' ? 'bg-blue-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          Orders
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
      <Loader2 class="w-5 h-5 text-primary animate-spin" />
      <span class="text-xs font-bold text-muted-foreground">Loading sales trend...</span>
    </div>

    <!-- Error State -->
    <DashboardPanelError v-else-if="error" :message="error" @retry="$emit('retry')" />

    <!-- Empty State -->
    <div
      v-else-if="!dailyTrend || dailyTrend.length === 0"
      class="flex-1 min-h-[240px] flex items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground"
    >
      No daily trend data available for this period.
    </div>

    <!-- Chart Area -->
    <template v-else>
      <div class="flex-1 flex flex-col justify-center min-w-0">
        <AdminLineChart
          :labels="salesTrendSeries.labels"
          :datasets="salesTrendDatasets"
          :options="salesTrendOptions"
          height-class="h-56 sm:h-64 pt-1"
          :y-axis-formatter="formatTrendYAxis"
          :tooltip-value-formatter="formatTrendTooltipValue"
          :tooltip-title-formatter="formatTrendTooltipTitle"
          aria-label="Daily sales trend chart"
        />
      </div>

      <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
        <span>Showing {{ dailyTrend.length }} {{ dailyTrend.length === 1 ? 'day' : 'days' }}</span>
        <span class="font-bold text-foreground tabular-nums">
          Peak {{ activeTrendMetric === 'revenue' ? 'Revenue' : 'Orders' }}:
          {{ activeTrendMetric === 'revenue' ? formatCurrency(salesTrendSeries.peak) : salesTrendSeries.peak.toLocaleString('en-US') }}
        </span>
      </div>
    </template>
  </UiCard>
</template>
