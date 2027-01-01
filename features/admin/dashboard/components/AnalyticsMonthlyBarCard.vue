<!-- File: /features/admin/dashboard/components/AnalyticsMonthlyBarCard.vue -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import type { ChartOptions } from 'chart.js';
import AdminBarChart, { type AdminBarChartDataset } from '@/features/admin/components/AdminBarChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import { extractErrorMessage } from '@/composables/useToast';
import { monthAxisLabel, monthTooltipTitle, type MonthlyReportPoint } from '@/utils/monthlyReport';

/**
 * A month-wise bar chart for the last 12 months (no filters). It loads its
 * own data through `fetcher` and exposes `refresh()` for the page's refresh
 * button. The newest bar is the current, unfinished month.
 */
const props = defineProps<{
  title: string;
  /** Singular and plural noun for tooltips, e.g. `order` / `orders`. */
  noun: [string, string];
  fetcher: () => Promise<MonthlyReportPoint[]>;
  color: string;
  chartLabel: string;
}>();

const points = ref<MonthlyReportPoint[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

const refresh = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    points.value = await props.fetcher();
  } catch (err) {
    error.value = extractErrorMessage(err, `Failed to load ${props.title.toLowerCase()}.`);
  } finally {
    isLoading.value = false;
  }
};

defineExpose({ refresh });
onMounted(refresh);

const labels = computed(() => points.value.map(p => p.month).map(monthAxisLabel));
const total = computed(() => points.value.reduce((sum, p) => sum + p.count, 0));

const datasets = computed<AdminBarChartDataset[]>(() => [
  { label: props.title, data: points.value.map(p => p.count), backgroundColor: props.color, borderRadius: 6, maxBarThickness: 36 }
]);

const options = computed<ChartOptions<'bar'>>(() => ({
  scales: { x: { ticks: { maxTicksLimit: 12 } }, y: { beginAtZero: true, ticks: { precision: 0 } } }
}));

const tooltipTitle = (_label: string, index: number) => {
  const point = points.value[index];
  return point ? monthTooltipTitle(point.month, index === points.value.length - 1) : _label;
};
const tooltipValue = (value: number) => {
  const count = Math.round(value);
  return `${count.toLocaleString('en-US')} ${count === 1 ? props.noun[0] : props.noun[1]}`;
};
</script>

<template>
  <UiCard class="lg:col-span-6 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="border-b border-border pb-3.5">
      <h3 class="text-base font-display font-bold">{{ title }}</h3>
      <p class="text-xs text-muted-foreground mt-0.5">Last 12 months, including the current month so far</p>
    </div>

    <div v-if="isLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
      <Loader2 class="w-5 h-5 text-primary animate-spin" />
      <span class="text-xs font-bold text-muted-foreground">Loading...</span>
    </div>

    <DashboardPanelError v-else-if="error" :message="error" @retry="refresh" />

    <template v-else>
      <div class="flex-1 flex flex-col justify-center min-w-0">
        <AdminBarChart
          :labels="labels"
          :datasets="datasets"
          :options="options"
          height-class="h-56 sm:h-64 pt-1"
          empty-message="No data available."
          :tooltip-value-formatter="tooltipValue"
          :tooltip-title-formatter="tooltipTitle"
          :aria-label="chartLabel"
        />
      </div>
      <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
        <span>The last bar is the current month and is not complete.</span>
        <span class="font-bold text-foreground tabular-nums">Total: {{ total.toLocaleString('en-US') }}</span>
      </div>
    </template>
  </UiCard>
</template>
