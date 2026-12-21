<!-- File: /components/admin/customers/AdminCustomersOverviewCard.vue -->
<script setup lang="ts">
import { Users, ShoppingBag, ShoppingCart, Repeat2, PhoneCall } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import { formatRate } from '@/utils/customerSummary';
import type { CustomerOverview } from '@/types';

/**
 * Headline figures of the customers page, from
 * GET /api/v1/customers/reports/overview/. Display only: the page fetches.
 *
 * Styled like the summary tiles on /admin/categories and
 * /admin/product-images: a UiCard per metric with a colored icon badge,
 * plus one secondary comparison line per tile (growth / rate).
 */
interface Props {
  overview: CustomerOverview | null;
  isLoading?: boolean;
  error?: string | null;
  /** The card currently filtering the list, if any. */
  active?: CardKey | null;
}

type CardKey = 'total' | 'ordering' | 'repeat' | 'reachable';

withDefaults(defineProps<Props>(), { isLoading: false, error: null, active: null });

const emit = defineEmits<{ (e: 'retry'): void; (e: 'select', key: CardKey): void }>();

const count = (value: number): string => value.toLocaleString('en-US');
</script>

<template>
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Customers overview">
    <template v-if="isLoading && !overview">
      <UiCard v-for="n in 5" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading customers overview">
        <div class="w-9 h-9 rounded-xl bg-muted animate-pulse shrink-0" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="h-2.5 w-20 rounded bg-muted animate-pulse" />
          <div class="h-5 w-12 rounded bg-muted animate-pulse" />
          <div class="h-2 w-16 rounded bg-muted animate-pulse" />
        </div>
      </UiCard>
    </template>

    <UiCard v-else-if="error" class="col-span-2 sm:col-span-3 lg:col-span-5 p-3 flex items-center justify-between gap-4" role="alert">
      <p class="text-sm font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </UiCard>

    <template v-else-if="overview">
      <AdminStatCard
        label="Total Customers"
        :value="count(overview.total_customers)"
        :note="`+${count(overview.new_last_7_days)} in 7 days · +${count(overview.new_last_30_days)} in 30 days`"
        icon-class="bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400"
        :active="active === 'total'"
        @click="emit('select', 'total')"
      >
        <template #icon><Users class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Total Orders"
        :value="count(overview.total_orders)"
        note="Not cancelled or returned"
        icon-class="bg-violet-100 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400"
      >
        <template #icon><ShoppingBag class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Ordering Customers"
        :value="count(overview.ordering_customers)"
        :note="`${formatRate(overview.conversion_rate)} conversion`"
        icon-class="bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
        :active="active === 'ordering'"
        @click="emit('select', 'ordering')"
      >
        <template #icon><ShoppingCart class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Repeat Customers"
        :value="count(overview.repeat_customers)"
        :note="`${formatRate(overview.repeat_rate)} repeat rate · 2+ orders`"
        icon-class="bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400"
        :active="active === 'repeat'"
        @click="emit('select', 'repeat')"
      >
        <template #icon><Repeat2 class="w-4 h-4" /></template>
      </AdminStatCard>

      <AdminStatCard
        label="Reachable Contacts"
        :value="count(overview.reachable_customers)"
        :note="`Valid phone ${formatRate(overview.valid_phone_rate)} · email ${formatRate(overview.valid_email_rate)}`"
        icon-class="bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
        :active="active === 'reachable'"
        @click="emit('select', 'reachable')"
      >
        <template #icon><PhoneCall class="w-4 h-4" /></template>
      </AdminStatCard>
    </template>
  </div>
</template>
