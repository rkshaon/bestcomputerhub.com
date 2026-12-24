<!-- File: /features/admin/products/components/ProductOverviewCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Package, CheckCircle2, PackageX, Clock, CircleDollarSign, TriangleAlert, MessageSquareMore, Trophy } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import { describeAttention, type ProductCardKey } from '@/utils/productOverview';
import type { ProductOverview } from '@/types';

/**
 * Catalog summary cards for /admin/products, from
 * GET /api/v1/products/reports/overview/ (whole catalog, independent of the
 * list filters, no stock figure). Display only: the page fetches and owns
 * the filter state. Total / Available / Out of stock / Upcoming / Zero price
 * map to list filters; the other cards are informational or navigate.
 */
interface Props {
  overview: ProductOverview | null;
  isLoading?: boolean;
  error?: string | null;
  /** The card currently filtering the list, if any. */
  active?: ProductCardKey | null;
}

export type ProductOverviewCardKey = ProductCardKey | 'attention' | 'waiting' | 'bestSeller';

const props = withDefaults(defineProps<Props>(), { isLoading: false, error: null, active: null });

const emit = defineEmits<{ (e: 'retry'): void; (e: 'select', key: ProductOverviewCardKey): void }>();

const count = (value: number): string => value.toLocaleString('en-US');

const availableShare = computed(() => {
  const o = props.overview;
  if (!o || !o.total) return '0% of catalog';
  return `${Math.round((o.available / o.total) * 100)}% of catalog`;
});

// Reviews and questions each come from another app's permission: show what
// is present, hide the card when neither is.
const waiting = computed(() => {
  const o = props.overview;
  if (!o || (o.pending_reviews === null && o.unanswered_questions === null)) return null;
  const reviews = o.pending_reviews ?? 0;
  const questions = o.unanswered_questions ?? 0;
  const parts: string[] = [];
  if (o.pending_reviews !== null) parts.push(`${count(reviews)} reviews`);
  if (o.unanswered_questions !== null) parts.push(`${count(questions)} questions`);
  return { total: reviews + questions, note: parts.join(' · ') };
});

const skeletonCount = 6;
</script>

<template>
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3" aria-label="Products overview">
    <template v-if="isLoading && !overview">
      <UiCard v-for="n in skeletonCount" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading products overview">
        <div class="w-9 h-9 rounded-xl bg-muted animate-pulse shrink-0" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="h-2.5 w-20 rounded bg-muted animate-pulse" />
          <div class="h-5 w-12 rounded bg-muted animate-pulse" />
          <div class="h-2 w-16 rounded bg-muted animate-pulse" />
        </div>
      </UiCard>
    </template>

    <UiCard v-else-if="error" class="col-span-2 sm:col-span-3 lg:col-span-4 p-3 flex items-center justify-between gap-4" role="alert">
      <p class="text-sm font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </UiCard>

    <template v-else-if="overview">
      <AdminStatCard
        label="Total Products"
        :value="count(overview.total)"
        :note="`+${count(overview.new_last_30_days)} in 30 days`"
        icon-class="bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400"
        :active="active === 'total'"
        @click="emit('select', 'total')"
      >
        <template #icon><Package class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Available"
        :value="count(overview.available)"
        :note="availableShare"
        icon-class="bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
        :active="active === 'available'"
        @click="emit('select', 'available')"
      >
        <template #icon><CheckCircle2 class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Out of Stock"
        :value="count(overview.out_of_stock)"
        note="Marked out of stock by staff"
        icon-class="bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400"
        :active="active === 'outOfStock'"
        @click="emit('select', 'outOfStock')"
      >
        <template #icon><PackageX class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Upcoming"
        :value="count(overview.upcoming)"
        note="Price hidden, not purchasable"
        icon-class="bg-violet-100 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400"
        :active="active === 'upcoming'"
        @click="emit('select', 'upcoming')"
      >
        <template #icon><Clock class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Zero Price"
        :value="count(overview.zero_price)"
        note="Upcoming products excluded"
        icon-class="bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
        :active="active === 'zeroPrice'"
        @click="emit('select', 'zeroPrice')"
      >
        <template #icon><CircleDollarSign class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Needs Attention"
        :value="count(overview.needs_attention)"
        :note="describeAttention(overview)"
        title="Products missing an active image, a category or a brand"
        icon-class="bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400"
        @click="emit('select', 'attention')"
      >
        <template #icon><TriangleAlert class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        v-if="waiting"
        label="Awaiting Response"
        :value="count(waiting.total)"
        :note="waiting.note"
        title="Reviews to moderate and questions to answer"
        icon-class="bg-sky-100 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400"
        @click="emit('select', 'waiting')"
      >
        <template #icon><MessageSquareMore class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        v-if="overview.best_seller_30d"
        label="Best Seller · 30 days"
        :value="`${count(overview.best_seller_30d.sold_units)} sold`"
        :note="overview.best_seller_30d.product_name"
        :title="overview.best_seller_30d.product_name"
        icon-class="bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400"
        @click="emit('select', 'bestSeller')"
      >
        <template #icon><Trophy class="w-4 h-4" /></template>
      </AdminStatCard>
    </template>
  </div>
</template>
