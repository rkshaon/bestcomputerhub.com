<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSalesService } from '@/composables/useSalesService';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import type { OrderStatusOption } from '@/types/order';
import {
  Clock,
  RefreshCcw,
  Truck,
  CheckCircle2,
  XCircle,
  type LucideIcon
} from 'lucide-vue-next';

const props = defineProps<{
  statuses: OrderStatusOption[];
  /** The status currently filtering the list ('all' or empty for none). */
  modelValue?: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

// Clicking the active card again clears the filter.
const toggle = (value: string) => {
  emit('update:modelValue', props.modelValue === value ? 'all' : value);
};

const statusConfig: Record<string, { icon: LucideIcon, color: string, bg: string }> = {
  pending: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-950/30' },
  processing: { icon: RefreshCcw, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-950/30' },
  shipped: { icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-100 dark:bg-indigo-950/30' },
  delivered: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-100 dark:bg-emerald-950/30' },
  cancelled: { icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-100 dark:bg-rose-950/30' },
  refunded: { icon: RefreshCcw, color: 'text-slate-600', bg: 'bg-slate-100 dark:bg-slate-950/30' },
};

const getStatusConfig = (status: string) => statusConfig[status.toLowerCase()] ?? statusConfig.pending;

const salesService = useSalesService();
const counts = ref<number[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

const fetchData = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    const summary = await salesService.getSalesSummary();
    counts.value = Object.values(summary.data);
  } catch (err: any) {
    error.value = 'Failed to load statistics';
    console.error(err);
  } finally {
    isLoading.value = false;
  }
};

const refresh = () => fetchData();

defineExpose({ refresh });

onMounted(() => fetchData());
</script>

<template>
  <div v-if="error" class="text-rose-600 text-sm p-4 bg-rose-50 rounded-xl border border-rose-200">
    {{ error }}
  </div>
  <div v-else class="flex overflow-x-auto pb-4 gap-3 animate-in fade-in duration-500 lg:grid lg:grid-cols-9 lg:overflow-visible lg:pb-0">
    <AdminStatCard
      v-for="(status, index) in statuses"
      :key="status.value"
      class="min-w-[160px] lg:min-w-0"
      :label="status.label"
      :value="(counts && counts[index] !== undefined) ? counts[index] : 0"
      :icon-class="`${getStatusConfig(status.value)?.bg} ${getStatusConfig(status.value)?.color}`"
      :active="modelValue === status.value"
      :title="modelValue === status.value ? 'Clear the status filter' : `Show only ${status.label} orders`"
      @click="toggle(status.value)"
    >
      <template #icon><component :is="getStatusConfig(status.value)?.icon" class="w-4 h-4" /></template>
    </AdminStatCard>
  </div>
</template>
