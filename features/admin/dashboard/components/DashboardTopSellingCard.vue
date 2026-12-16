<!-- File: /features/admin/dashboard/components/DashboardTopSellingCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { useRuntimeConfig } from '#app';
import { Package } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import { resolveOriginFromUrl } from '@/utils/cms';
import type { TopSellingProduct, TopSellingProductsReport } from '@/types';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import { formatPeriodDateRange } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  topSellingData: TopSellingProductsReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
  failedImages: Record<string, boolean>;
}>();

const emit = defineEmits<{
  (e: 'retry'): void;
  (e: 'image-error', index: number, url: string): void;
}>();

const runtimeConfig = useRuntimeConfig();

const topSellingProducts = computed<TopSellingProduct[]>(() =>
  Array.isArray(props.topSellingData?.products) ? props.topSellingData.products : []
);
const topSellingPeriodDays = computed(() => {
  const days = Number(props.topSellingData?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : props.performanceDays;
});
const topSellingDateRange = computed(() => formatPeriodDateRange(props.topSellingData?.period));

const mediaBaseOrigin = computed(() => {
  const publicCfg = runtimeConfig.public as Record<string, any> | undefined;
  return resolveOriginFromUrl(publicCfg?.mediaBase || publicCfg?.apiBase);
});

const resolveTopSellingImageUrl = (rawImage: string | { image?: string } | null | undefined): string => {
  const candidate = typeof rawImage === 'string'
    ? rawImage
    : (rawImage && typeof rawImage === 'object' && typeof rawImage.image === 'string' ? rawImage.image : '');
  const trimmed = candidate.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed) || trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return mediaBaseOrigin.value ? `${mediaBaseOrigin.value}${trimmed}` : trimmed;
  }
  return trimmed;
};

const getTopSellingImageKey = (index: number, url: string): string => `${index}:${url}`;

const markTopSellingImageFailed = (index: number, url: string) => {
  if (!url) return;
  emit('image-error', index, url);
};

const formatTopSellingCount = (value: number | string | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '0';
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)).toLocaleString('en-US') : '0';
};

const getTopSellingProductUrl = (item: TopSellingProduct): string | null => {
  if (typeof item?.slug !== 'string') return null;
  const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const topSellingColumns: UiTableColumn<TopSellingProduct>[] = [
  {
    key: 'rank',
    label: '#',
    align: 'center',
    width: '40px',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 whitespace-nowrap'
  },
  {
    key: 'product_name',
    label: 'Product',
    wrap: true,
    headerClass: '!px-2 !py-2.5',
    cellClass: '!px-2 !py-2.5 min-w-[130px]'
  },
  {
    key: 'sold_units',
    label: 'Sold Units',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  },
  {
    key: 'order_count',
    label: 'Orders',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  }
];
</script>

<template>
  <UiCard class="lg:col-span-4 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
    <div class="flex flex-col sm:flex-row lg:flex-col 2xl:flex-row sm:items-center lg:items-start 2xl:items-center justify-between gap-1.5 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold">Top Selling Products</h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">
            Loading top products for the last {{ performanceDays }} days...
          </template>
          <template v-else>
            Top products by units sold for the last {{ topSellingPeriodDays }} days
          </template>
        </p>
      </div>
      <span
        v-if="!isLoading && !error && topSellingDateRange"
        class="text-[11px] text-muted-foreground tabular-nums shrink-0"
      >
        {{ topSellingDateRange }}
      </span>
    </div>

    <!-- Independent Top Selling Products Error State with Retry -->
    <DashboardPanelError
      v-if="error"
      :message="error"
      min-height-class="min-h-[180px]"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <!-- Top Selling Products Table (Loading Skeleton, Empty State, and Ranked Rows) -->
    <template v-else>
      <div class="flex-1 min-w-0">
        <UiTable
          :columns="topSellingColumns"
          :data="topSellingProducts"
          :loading="isLoading"
          :loading-rows="5"
          :hoverable="true"
          wrapper-class="bg-transparent dark:bg-transparent border-0 shadow-none rounded-none"
        >
          <template #cell-rank="{ index }">
            <span
              :class="[
                'w-6 h-6 rounded-md text-xs font-bold inline-flex items-center justify-center tabular-nums',
                index === 0
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground'
              ]"
            >
              {{ index + 1 }}
            </span>
          </template>

          <template #cell-product_name="{ item, index }">
            <div class="flex items-center gap-2 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-muted/60 border border-border/70 overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  v-if="resolveTopSellingImageUrl(item.default_image) && !failedImages[getTopSellingImageKey(index, resolveTopSellingImageUrl(item.default_image))]"
                  :src="resolveTopSellingImageUrl(item.default_image)"
                  :alt="decodeHtmlEntities(item.product_name) || 'Product image'"
                  class="w-full h-full object-cover"
                  loading="lazy"
                  @error="markTopSellingImageFailed(index, resolveTopSellingImageUrl(item.default_image))"
                />
                <Package v-else class="w-3.5 h-3.5 text-muted-foreground/70" aria-hidden="true" />
              </div>
              <NuxtLink
                v-if="getTopSellingProductUrl(item)"
                :to="getTopSellingProductUrl(item)!"
                class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words hover:text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm transition-colors"
              >
                {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
              </NuxtLink>
              <span
                v-else
                class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words"
              >
                {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
              </span>
            </div>
          </template>

          <template #cell-sold_units="{ item }">
            <span class="text-xs sm:text-sm font-display font-extrabold text-foreground tabular-nums">
              {{ formatTopSellingCount(item.sold_units) }}
            </span>
          </template>

          <template #cell-order_count="{ item }">
            <span class="text-xs font-medium text-muted-foreground tabular-nums">
              {{ formatTopSellingCount(item.order_count) }}
            </span>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center text-center py-2">
              <Package class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
              <p class="text-xs font-bold text-foreground">No top selling products for this period.</p>
              <p class="text-xs text-muted-foreground mt-1">
                No product unit sales were recorded in the selected date range.
              </p>
            </div>
          </template>
        </UiTable>
      </div>

      <div
        v-if="!isLoading && topSellingProducts.length > 0"
        class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border"
      >
        <span>
          Showing top {{ topSellingProducts.length }} {{ topSellingProducts.length === 1 ? 'product' : 'products' }}
        </span>
        <span v-if="topSellingDateRange" class="tabular-nums">
          Period: {{ topSellingDateRange }}
        </span>
      </div>
    </template>
  </UiCard>
</template>
