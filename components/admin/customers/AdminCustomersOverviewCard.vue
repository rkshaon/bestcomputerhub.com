<!-- File: /components/admin/customers/AdminCustomersOverviewCard.vue -->
<script setup lang="ts">
import { Users, ShoppingCart, Repeat2, PhoneCall } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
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
  <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Customers overview">
    <template v-if="isLoading && !overview">
      <UiCard v-for="n in 4" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading customers overview">
        <div class="w-9 h-9 rounded-xl bg-muted animate-pulse shrink-0" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="h-2.5 w-20 rounded bg-muted animate-pulse" />
          <div class="h-5 w-12 rounded bg-muted animate-pulse" />
          <div class="h-2 w-16 rounded bg-muted animate-pulse" />
        </div>
      </UiCard>
    </template>

    <UiCard v-else-if="error" class="col-span-2 lg:col-span-4 p-3 flex items-center justify-between gap-4" role="alert">
      <p class="text-sm font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </UiCard>

    <template v-else-if="overview">
      <button type="button" class="text-left rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40" :aria-pressed="active === 'total'" @click="emit('select', 'total')">
      <UiCard :class="['flex items-center gap-3 p-3 rounded-xl h-full transition-colors hover:bg-muted/50', active === 'total' && 'border-primary ring-1 ring-primary bg-primary/5']">
        <div class="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-inner">
          <Users class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Total Customers</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ count(overview.total_customers) }}</p>
          <p class="text-[10px] text-muted-foreground truncate">+{{ count(overview.new_last_7_days) }} in 7 days · +{{ count(overview.new_last_30_days) }} in 30 days</p>
        </div>
      </UiCard>
      </button>

      <button type="button" class="text-left rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40" :aria-pressed="active === 'ordering'" @click="emit('select', 'ordering')">
      <UiCard :class="['flex items-center gap-3 p-3 rounded-xl h-full transition-colors hover:bg-muted/50', active === 'ordering' && 'border-primary ring-1 ring-primary bg-primary/5']">
        <div class="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
          <ShoppingCart class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Ordering Customers</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ count(overview.ordering_customers) }}</p>
          <p class="text-[10px] text-muted-foreground truncate">{{ formatRate(overview.conversion_rate) }} conversion</p>
        </div>
      </UiCard>
      </button>

      <button type="button" class="text-left rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40" :aria-pressed="active === 'repeat'" @click="emit('select', 'repeat')">
      <UiCard :class="['flex items-center gap-3 p-3 rounded-xl h-full transition-colors hover:bg-muted/50', active === 'repeat' && 'border-primary ring-1 ring-primary bg-primary/5']">
        <div class="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-inner">
          <Repeat2 class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Repeat Customers</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ count(overview.repeat_customers) }}</p>
          <p class="text-[10px] text-muted-foreground truncate">{{ formatRate(overview.repeat_rate) }} repeat rate · 2+ orders</p>
        </div>
      </UiCard>
      </button>

      <button type="button" class="text-left rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40" :aria-pressed="active === 'reachable'" @click="emit('select', 'reachable')">
      <UiCard :class="['flex items-center gap-3 p-3 rounded-xl h-full transition-colors hover:bg-muted/50', active === 'reachable' && 'border-primary ring-1 ring-primary bg-primary/5']">
        <div class="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
          <PhoneCall class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">Reachable Contacts</p>
          <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ count(overview.reachable_customers) }}</p>
          <p class="text-[10px] text-muted-foreground truncate">Valid phone {{ formatRate(overview.valid_phone_rate) }} · email {{ formatRate(overview.valid_email_rate) }}</p>
        </div>
      </UiCard>
      </button>
    </template>
  </div>
</template>
