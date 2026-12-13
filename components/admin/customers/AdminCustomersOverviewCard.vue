<!-- File: /components/admin/customers/AdminCustomersOverviewCard.vue -->
<script setup lang="ts">
import { Users, ShoppingCart, Repeat2, PhoneCall } from 'lucide-vue-next';
import { formatRate } from '@/utils/customerSummary';
import type { CustomerOverview } from '@/types';

/**
 * One card with the headline figures of the customers page, from
 * GET /api/v1/customers/reports/overview/. Display only: the page fetches.
 */
interface Props {
  overview: CustomerOverview | null;
  isLoading?: boolean;
  error?: string | null;
}

withDefaults(defineProps<Props>(), { isLoading: false, error: null });

const emit = defineEmits<{ (e: 'retry'): void }>();

const count = (value: number): string => value.toLocaleString('en-US');

const sectionClass = 'flex flex-col gap-1.5 min-w-0 p-5';
const labelClass = 'flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground';
const valueClass = 'text-2xl font-display font-extrabold text-foreground truncate';
const hintClass = 'text-xs text-muted-foreground';
</script>

<template>
  <section class="bg-card border border-border rounded-2xl shadow-sm" aria-label="Customers overview">
    <div v-if="isLoading && !overview" class="grid grid-cols-2 lg:grid-cols-4 divide-x divide-border" role="status" aria-label="Loading customers overview">
      <div v-for="n in 4" :key="n" :class="sectionClass">
        <div class="h-3 w-24 rounded bg-muted animate-pulse" />
        <div class="h-7 w-20 rounded bg-muted animate-pulse" />
        <div class="h-3 w-32 rounded bg-muted animate-pulse" />
      </div>
    </div>

    <div v-else-if="error" class="p-5 text-sm flex items-center justify-between gap-4" role="alert">
      <p class="font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </div>

    <div v-else-if="overview" class="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border">
      <div :class="sectionClass">
        <p :class="labelClass"><Users class="w-3.5 h-3.5" aria-hidden="true" /> Total Customers</p>
        <p :class="valueClass">{{ count(overview.total_customers) }}</p>
        <p :class="hintClass">
          <span class="font-semibold text-emerald-600 dark:text-emerald-400">+{{ count(overview.new_last_7_days) }}</span> in 7 days ·
          <span class="font-semibold text-emerald-600 dark:text-emerald-400">+{{ count(overview.new_last_30_days) }}</span> in 30 days
        </p>
      </div>

      <div :class="sectionClass">
        <p :class="labelClass"><ShoppingCart class="w-3.5 h-3.5" aria-hidden="true" /> Ordering Customers</p>
        <p :class="valueClass">{{ count(overview.ordering_customers) }}</p>
        <p :class="hintClass"><span class="font-semibold text-foreground">{{ formatRate(overview.conversion_rate) }}</span> conversion</p>
      </div>

      <div :class="sectionClass">
        <p :class="labelClass"><Repeat2 class="w-3.5 h-3.5" aria-hidden="true" /> Repeat Customers</p>
        <p :class="valueClass">{{ count(overview.repeat_customers) }}</p>
        <p :class="hintClass"><span class="font-semibold text-foreground">{{ formatRate(overview.repeat_rate) }}</span> repeat rate · 2+ orders</p>
      </div>

      <div :class="sectionClass">
        <p :class="labelClass"><PhoneCall class="w-3.5 h-3.5" aria-hidden="true" /> Reachable Contacts</p>
        <p :class="valueClass">{{ formatRate(overview.reachable_rate) }}</p>
        <p :class="hintClass">
          Valid phone <span class="font-semibold text-foreground">{{ formatRate(overview.valid_phone_rate) }}</span> ·
          email <span class="font-semibold text-foreground">{{ formatRate(overview.valid_email_rate) }}</span>
        </p>
      </div>
    </div>
  </section>
</template>
