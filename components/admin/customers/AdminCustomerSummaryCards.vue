<!-- File: /components/admin/customers/AdminCustomerSummaryCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Wallet, ShoppingBag, Receipt, Undo2, CalendarClock, Loader2 } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { formatDaysAgo, formatReturnRate } from '@/utils/customerSummary';
import type { CustomerSummary } from '@/types';

/**
 * Five summary cards for the admin customer details page, from
 * GET /api/v1/customers/{id}/summary/. Display only: the page fetches.
 */
interface Props {
  summary: CustomerSummary | null;
  isLoading?: boolean;
  error?: string | null;
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false,
  error: null
});

const emit = defineEmits<{ (e: 'retry'): void }>();

const lastOrderDate = computed(() => {
  const date = props.summary?.last_order?.sale_date;
  if (!date) return '';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
});

const cardClass = 'bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-2 min-w-0';
const labelClass = 'flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground';
const valueClass = 'text-2xl font-display font-extrabold text-foreground truncate';
const hintClass = 'text-xs text-muted-foreground truncate';
</script>

<template>
  <section aria-label="Customer summary">
    <div v-if="isLoading && !summary" class="grid grid-cols-2 lg:grid-cols-5 gap-4" role="status" aria-label="Loading customer summary">
      <div v-for="n in 5" :key="n" :class="cardClass">
        <div class="h-3 w-20 rounded bg-muted animate-pulse" />
        <div class="h-7 w-24 rounded bg-muted animate-pulse" />
      </div>
    </div>

    <div v-else-if="error" class="p-5 rounded-2xl border border-destructive/30 bg-destructive/5 text-sm flex items-center justify-between gap-4" role="alert">
      <p class="font-medium">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0" @click="emit('retry')">Try again</button>
    </div>

    <div v-else-if="summary" class="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <div :class="cardClass">
        <p :class="labelClass"><Wallet class="w-3.5 h-3.5" aria-hidden="true" /> Net LTV</p>
        <p :class="valueClass">{{ formatCurrency(Number(summary.net_ltv)) }}</p>
        <p :class="hintClass">From {{ summary.delivered_orders }} delivered {{ summary.delivered_orders === 1 ? 'order' : 'orders' }}</p>
      </div>

      <div :class="cardClass">
        <p :class="labelClass"><ShoppingBag class="w-3.5 h-3.5" aria-hidden="true" /> Total Orders</p>
        <p :class="valueClass">
          {{ summary.total_orders }}
          <span v-if="summary.cancelled_orders > 0" class="text-sm font-semibold text-muted-foreground">({{ summary.cancelled_orders }} cancelled)</span>
        </p>
        <p :class="hintClass">{{ summary.delivered_orders }} delivered · {{ summary.returned_orders }} returned</p>
      </div>

      <div :class="cardClass">
        <p :class="labelClass"><Receipt class="w-3.5 h-3.5" aria-hidden="true" /> Avg Order Value</p>
        <p :class="valueClass">{{ summary.average_order_value === null ? '—' : formatCurrency(Number(summary.average_order_value)) }}</p>
        <p :class="hintClass">Delivered orders</p>
      </div>

      <div :class="cardClass">
        <p :class="labelClass"><Undo2 class="w-3.5 h-3.5" aria-hidden="true" /> Return Rate</p>
        <p :class="valueClass">{{ formatReturnRate(summary.return_rate) }}</p>
        <p :class="hintClass">{{ summary.returned_orders }} returned of {{ summary.delivered_orders + summary.returned_orders }} received</p>
      </div>

      <div :class="[cardClass, 'col-span-2 lg:col-span-1']">
        <p :class="labelClass"><CalendarClock class="w-3.5 h-3.5" aria-hidden="true" /> Last Order</p>
        <template v-if="summary.last_order">
          <p :class="valueClass">{{ formatDaysAgo(summary.last_order.sale_date) }}</p>
          <NuxtLink :to="`/admin/orders/${summary.last_order.id}`" class="text-xs font-bold text-primary hover:underline truncate">
            {{ summary.last_order.invoice_number || `#${summary.last_order.id}` }} · {{ lastOrderDate }}
          </NuxtLink>
        </template>
        <template v-else>
          <p :class="valueClass">—</p>
          <p :class="hintClass">No orders yet</p>
        </template>
      </div>
    </div>

    <p v-if="isLoading && summary" class="mt-2 text-xs text-muted-foreground flex items-center gap-1.5" role="status">
      <Loader2 class="w-3 h-3 animate-spin" aria-hidden="true" /> Refreshing...
    </p>
  </section>
</template>
