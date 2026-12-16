<!-- File: /features/admin/dashboard/components/DashboardCategorySalesCard.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { buildCategorySalesChartData, type CategorySalesMetric } from '@/utils/chart';
import { toMoney } from '@/utils/order';
import type { CategorySalesReport } from '@/types';
import AdminPieChart from '@/features/admin/components/AdminPieChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';

const props = defineProps<{
  categoryData: CategorySalesReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
}>();

defineEmits<{
  (e: 'retry'): void;
}>();

const activeCategoryMetric = ref<CategorySalesMetric>('revenue');

const categoryItems = computed(() =>
  Array.isArray(props.categoryData?.categories) ? props.categoryData.categories : []
);
const categoryTotalSales = computed(() => toMoney(props.categoryData?.total_sales));
const categoryUnitsSummary = computed(() => buildCategorySalesChartData(categoryItems.value, 'units'));
const categoryPeriodDays = computed(() => {
  const days = Number(props.categoryData?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : props.performanceDays;
});
</script>

<template>
  <UiCard class="lg:col-span-4 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="border-b border-border pb-3.5">
      <h3 class="text-base font-display font-bold">Sales by Category</h3>
      <p class="text-xs text-muted-foreground mt-0.5">
        Category share for the last {{ categoryPeriodDays }} days
      </p>
    </div>

    <!-- Independent Category Loading State -->
    <div v-if="isLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
      <Loader2 class="w-5 h-5 text-primary animate-spin" />
      <span class="text-xs font-bold text-muted-foreground">Loading category sales...</span>
    </div>

    <!-- Independent Category Error State with Retry -->
    <DashboardPanelError v-else-if="error" :message="error" @retry="$emit('retry')" />

    <!-- Doughnut Chart & Ranked Legend -->
    <template v-else>
      <div class="flex-1 flex flex-col justify-between min-w-0">
        <AdminPieChart
          v-model:metric="activeCategoryMetric"
          :categories="categoryItems"
          aria-label="Sales by category doughnut chart"
        />
      </div>

      <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
        <span>
          {{ categoryItems.length }} {{ categoryItems.length === 1 ? 'category' : 'categories' }}
        </span>
        <span class="font-bold text-foreground tabular-nums">
          <template v-if="activeCategoryMetric === 'revenue'">
            Total: {{ formatCurrency(categoryTotalSales) }}
          </template>
          <template v-else>
            Total: {{ categoryUnitsSummary.total.toLocaleString('en-US') }} {{ categoryUnitsSummary.total === 1 ? 'unit' : 'units' }}
          </template>
        </span>
      </div>
    </template>
  </UiCard>
</template>
