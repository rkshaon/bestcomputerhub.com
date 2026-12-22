<!-- File: /features/admin/dashboard/components/DashboardRestockInsightCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { PackageSearch } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { RestockInsightProduct, RestockInsightReport } from '@/types';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import { formatPeriodDateRange } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  restockInsightData: RestockInsightReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
}>();

defineEmits<{ (e: 'retry'): void }>();

const restockProducts = computed<RestockInsightProduct[]>(() =>
  Array.isArray(props.restockInsightData?.products) ? props.restockInsightData.products : []
);
const restockPeriodDays = computed(() => {
  const days = Number(props.restockInsightData?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : props.performanceDays;
});
const restockDateRange = computed(() => formatPeriodDateRange(props.restockInsightData?.period));
const coverDays = computed(() => props.restockInsightData?.cover_days ?? 7);

const formatCount = (value: number | null | undefined): string => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)).toLocaleString('en-US') : '0';
};

const getProductUrl = (item: RestockInsightProduct): string | null => {
  if (typeof item?.slug !== 'string') return null;
  const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const columns: UiTableColumn<RestockInsightProduct>[] = [
  {
    key: 'product_name',
    label: 'Product',
    wrap: true,
    headerClass: '!px-2 !py-2.5',
    cellClass: '!px-2 !py-2.5 min-w-[130px]'
  },
  {
    key: 'sold_units',
    label: 'Sold',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  },
  {
    key: 'current_stock',
    label: 'In Stock',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  },
  {
    key: 'days_of_cover',
    label: 'Days Left',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  }
];
</script>

<template>
  <UiCard class="lg:col-span-12 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="flex flex-col sm:flex-row lg:flex-col 2xl:flex-row sm:items-center lg:items-start 2xl:items-center justify-between gap-1.5 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">Restock Insight</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">
            Checking stock levels for the last {{ performanceDays }} days...
          </template>
          <template v-else>
            Products selling faster than their stock will last, under {{ coverDays }} days of cover
          </template>
        </p>
      </div>
      <span
        v-if="!isLoading && !error && restockDateRange"
        class="text-[11px] text-muted-foreground tabular-nums shrink-0"
      >
        {{ restockDateRange }}
      </span>
    </div>

    <DashboardPanelError
      v-if="error"
      :message="error"
      min-height-class="min-h-[180px]"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <template v-else>
      <div class="flex-1 min-w-0">
        <UiTable
          :columns="columns"
          :data="restockProducts"
          :loading="isLoading"
          :loading-rows="5"
          :hoverable="true"
          wrapper-class="bg-transparent dark:bg-transparent border-0 shadow-none rounded-none"
        >
          <template #cell-product_name="{ item }">
            <NuxtLink
              v-if="getProductUrl(item)"
              :to="getProductUrl(item)!"
              class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words hover:text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm transition-colors"
            >
              {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
            </NuxtLink>
            <span v-else class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words">
              {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
            </span>
          </template>

          <template #cell-sold_units="{ item }">
            <span class="text-xs font-medium text-muted-foreground tabular-nums">
              {{ formatCount(item.sold_units) }}
            </span>
          </template>

          <template #cell-current_stock="{ item }">
            <span class="text-xs font-medium text-muted-foreground tabular-nums">
              {{ formatCount(item.current_stock) }}
            </span>
          </template>

          <template #cell-days_of_cover="{ item }">
            <span
              :class="cn(
                'text-xs font-display font-extrabold tabular-nums px-1.5 py-0.5 rounded',
                item.days_of_cover <= 2
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400'
              )"
            >
              {{ item.days_of_cover }}
            </span>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center text-center py-2">
              <PackageSearch class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
              <p class="text-xs font-bold text-foreground">No products at risk of stocking out.</p>
              <p class="text-xs text-muted-foreground mt-1">
                Nothing sold in this period has fewer than {{ coverDays }} days of stock left.
              </p>
            </div>
          </template>
        </UiTable>
      </div>

      <div
        v-if="!isLoading && restockProducts.length > 0"
        class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border"
      >
        <span>
          {{ restockProducts.length }} {{ restockProducts.length === 1 ? 'product' : 'products' }} at risk
        </span>
        <span v-if="restockDateRange" class="tabular-nums">
          Period: {{ restockDateRange }}
        </span>
      </div>
    </template>
  </UiCard>
</template>
