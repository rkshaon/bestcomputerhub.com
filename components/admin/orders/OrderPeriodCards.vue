<!-- File: /components/admin/orders/OrderPeriodCards.vue -->
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { CalendarDays, CalendarRange, Calendar } from 'lucide-vue-next';
import { useSalesService } from '@/composables/useSalesService';
import UiCard from '@/components/ui/UiCard.vue';
import { cn } from '@/utils';
import {
  ORDER_PERIOD_CARDS,
  describeOrderPeriodChange,
  type OrderPeriodCounts
} from '@/utils/orderPeriodCounts';

/**
 * Display-only cards: orders today, this week and this month, each with the
 * change against yesterday, last week and last month (same span so far).
 * The backend computes the numbers; cancelled and returned orders are not counted.
 */
const salesService = useSalesService();
const counts = ref<OrderPeriodCounts | null>(null);
const failed = ref(false);

const icons = { today: CalendarDays, week: CalendarRange, month: Calendar };
const toneClass = { up: 'text-emerald-600', down: 'text-rose-600', flat: 'text-muted-foreground' };

const fetchData = async () => {
  failed.value = false;
  try {
    counts.value = await salesService.getOrderPeriodCounts();
  } catch (err) {
    failed.value = true;
    console.error('Failed to load order period counts', err);
  }
};

defineExpose({ refresh: fetchData });
onMounted(fetchData);
</script>

<template>
  <div v-if="failed" class="text-rose-600 text-sm p-4 bg-rose-50 rounded-xl border border-rose-200">
    Failed to load today, week and month order counts
  </div>
  <div v-else class="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-in fade-in duration-500">
    <UiCard v-for="card in ORDER_PERIOD_CARDS" :key="card.key" class="flex items-center gap-3 p-3 rounded-xl">
      <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner bg-primary/10 text-primary">
        <component :is="icons[card.key]" class="w-4 h-4" />
      </div>
      <div class="min-w-0">
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">{{ card.label }}</p>
        <p class="text-xl font-display font-bold tracking-tight text-foreground leading-tight">{{ counts ? counts[card.key].current : '–' }}</p>
        <p
          v-if="counts"
          :class="cn('text-[10px] font-semibold truncate', toneClass[describeOrderPeriodChange(counts[card.key], card.versus).tone])"
        >{{ describeOrderPeriodChange(counts[card.key], card.versus).text }}</p>
      </div>
    </UiCard>
  </div>
</template>
