<!-- File: /features/admin/dashboard/components/DashboardBrandSalesCard.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { buildBrandSalesChartData, type CategorySalesMetric } from '@/utils/chart';
import { toMoney } from '@/utils/order';
import type { BrandSalesReport } from '@/types';
import AdminPieChart from '@/features/admin/components/AdminPieChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import { formatPeriodDateRange } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  brandData: BrandSalesReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
  sharesRow: boolean;
}>();

defineEmits<{
  (e: 'retry'): void;
}>();

const activeBrandMetric = ref<CategorySalesMetric>('revenue');

const brandItems = computed(() =>
  Array.isArray(props.brandData?.brands) ? props.brandData.brands : []
);
const brandRevenueSummary = computed(() => buildBrandSalesChartData(brandItems.value, 'revenue'));
const brandUnitsSummary = computed(() => buildBrandSalesChartData(brandItems.value, 'units'));
const brandTotalSales = computed(() => {
  const rawTotal = props.brandData?.total_sales;
  if (rawTotal !== undefined && rawTotal !== null && rawTotal !== '') {
    return toMoney(rawTotal);
  }
  return brandRevenueSummary.value.total;
});
const brandPeriodDays = computed(() => {
  const days = Number(props.brandData?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : props.performanceDays;
});
const brandDateRange = computed(() => formatPeriodDateRange(props.brandData?.period));
</script>

<template>
  <UiCard
    :class="sharesRow ? 'lg:col-span-6' : 'lg:col-span-12'"
    class="min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">Sales by Brand</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">
            Loading brand sales for the last {{ performanceDays }} days...
          </template>
          <template v-else>
            Brand share for the last {{ brandPeriodDays }} days
          </template>
        </p>
      </div>
      <span
        v-if="!isLoading && !error && brandDateRange"
        class="text-[11px] text-muted-foreground tabular-nums shrink-0"
      >
        {{ brandDateRange }}
      </span>
    </div>

    <!-- Independent Brand Loading State -->
    <div v-if="isLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
      <Loader2 class="w-5 h-5 text-primary animate-spin" />
      <span class="text-xs font-bold text-muted-foreground">Loading brand sales...</span>
    </div>

    <!-- Independent Brand Error State with Retry -->
    <DashboardPanelError
      v-else-if="error"
      :message="error"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <!-- Doughnut Chart & Ranked Legend -->
    <template v-else>
      <div class="flex-1 flex flex-col justify-between min-w-0">
        <AdminPieChart
          v-model:metric="activeBrandMetric"
          variant="brand"
          :brands="brandItems"
          empty-message="No brand sales data available for this period."
          aria-label="Sales by brand doughnut chart"
          layout-class="flex flex-col sm:flex-row sm:items-center lg:flex-col lg:items-stretch xl:flex-row xl:items-center"
        />
      </div>

      <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
        <span>
          {{ brandItems.length }} {{ brandItems.length === 1 ? 'brand' : 'brands' }}
        </span>
        <span class="font-bold text-foreground tabular-nums">
          <template v-if="activeBrandMetric === 'revenue'">
            Total: {{ formatCurrency(brandTotalSales) }}
          </template>
          <template v-else>
            Total: {{ brandUnitsSummary.total.toLocaleString('en-US') }} {{ brandUnitsSummary.total === 1 ? 'unit' : 'units' }}
          </template>
        </span>
      </div>
    </template>
  </UiCard>
</template>
