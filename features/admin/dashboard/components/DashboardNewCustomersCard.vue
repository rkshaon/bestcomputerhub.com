<!-- File: /features/admin/dashboard/components/DashboardNewCustomersCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { buildNewCustomersSeries } from '@/utils/chart';
import type { ChartOptions } from 'chart.js';
import type { NewCustomersReport } from '@/types';
import AdminBarChart, { type AdminBarChartDataset } from '@/features/admin/components/AdminBarChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import { formatPeriodDateRange } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  newCustomersData: NewCustomersReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
  sharesRow: boolean;
}>();

defineEmits<{
  (e: 'retry'): void;
}>();

const newCustomersDailyTrend = computed(() =>
  Array.isArray(props.newCustomersData?.daily_trend) ? props.newCustomersData.daily_trend : []
);

const newCustomersPeriodDays = computed(() => {
  const days = Number(props.newCustomersData?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : props.performanceDays;
});

const newCustomersDateRange = computed(() => formatPeriodDateRange(props.newCustomersData?.period));

const newCustomersSeries = computed(() => buildNewCustomersSeries(newCustomersDailyTrend.value));

const newCustomersDatasets = computed<AdminBarChartDataset[]>(() => [
  {
    label: 'New Customers',
    data: newCustomersSeries.value.values,
    themeRole: 'primary',
    borderRadius: 6,
    maxBarThickness: 36
  }
]);

const newCustomersChartOptions = computed<ChartOptions<'bar'>>(() => ({
  scales: {
    y: {
      beginAtZero: true,
      suggestedMax: 1,
      ticks: {
        precision: 0
      }
    }
  }
}));

const formatNewCustomersYAxis = (value: number): string => {
  return Math.round(value).toLocaleString('en-US');
};

const formatNewCustomersTooltipValue = (value: number): string => {
  const count = Math.round(value);
  return count.toLocaleString('en-US');
};

const formatNewCustomersTooltipTitle = (label: string, index: number): string => {
  return newCustomersSeries.value.fullDates[index] || label;
};
</script>

<template>
  <UiCard
    :class="sharesRow ? 'lg:col-span-6' : 'lg:col-span-12'"
    class="min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">New Customers</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">
            Loading new customer registrations for the last {{ performanceDays }} days...
          </template>
          <template v-else>
            Daily new customer registrations for the last {{ newCustomersPeriodDays }} days
          </template>
        </p>
      </div>
      <span
        v-if="!isLoading && !error && newCustomersDateRange"
        class="text-[11px] text-muted-foreground tabular-nums shrink-0"
      >
        {{ newCustomersDateRange }}
      </span>
    </div>

    <!-- Independent New Customers Loading State -->
    <div v-if="isLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
      <Loader2 class="w-5 h-5 text-primary animate-spin" />
      <span class="text-xs font-bold text-muted-foreground">Loading new customers report...</span>
    </div>

    <!-- Independent New Customers Error State with Retry -->
    <DashboardPanelError
      v-else-if="error"
      :message="error"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <!-- Empty State -->
    <div
      v-else-if="newCustomersDailyTrend.length === 0"
      class="flex-1 min-h-[240px] flex items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center text-xs text-muted-foreground"
    >
      No new customer data available for this period.
    </div>

    <!-- Bar Chart Area -->
    <template v-else>
      <div class="flex-1 flex flex-col justify-center min-w-0">
        <AdminBarChart
          :labels="newCustomersSeries.labels"
          :datasets="newCustomersDatasets"
          :options="newCustomersChartOptions"
          height-class="h-56 sm:h-64 pt-1"
          empty-message="No new customer data available for this period."
          :y-axis-formatter="formatNewCustomersYAxis"
          :tooltip-value-formatter="formatNewCustomersTooltipValue"
          :tooltip-title-formatter="formatNewCustomersTooltipTitle"
          aria-label="New customers daily bar chart"
        />
      </div>

      <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
        <span>
          Showing {{ newCustomersDailyTrend.length }} {{ newCustomersDailyTrend.length === 1 ? 'day' : 'days' }}
        </span>
        <span class="font-bold text-foreground tabular-nums">
          Peak: {{ newCustomersSeries.peak.toLocaleString('en-US') }} {{ newCustomersSeries.peak === 1 ? 'customer' : 'customers' }} / day
        </span>
      </div>
    </template>
  </UiCard>
</template>
