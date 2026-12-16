<!-- File: /components/admin/sms/AdminSmsLogSummaryCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { MessageSquare, CheckCircle2, XCircle, Clock } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import { formatFailureRate } from '@/utils/smsCampaign';
import type { SmsLogSummary, SmsStatus } from '@/types';

/**
 * Total, Sent, Failed and In progress for the SMS log, from GET /api/v1/sms-logs/summary/.
 * Display only: the page fetches. A card selects the matching status chips (`select`), and is
 * highlighted when exactly those statuses are selected; Total means no status filter.
 */
const props = withDefaults(defineProps<{
  summary: SmsLogSummary | null;
  isLoading?: boolean;
  error?: string | null;
  /** The statuses selected in the log filter. */
  selected?: SmsStatus[];
}>(), { isLoading: false, error: null, selected: () => [] });

const emit = defineEmits<{ (e: 'retry'): void; (e: 'select', statuses: SmsStatus[]): void }>();

const count = (value: number): string => value.toLocaleString('en-US');
const isActive = (statuses: SmsStatus[]): boolean =>
  statuses.length === props.selected.length && statuses.every((status) => props.selected.includes(status));

const cards = computed(() => {
  const s = props.summary;
  if (!s) return [];
  return [
    { key: 'total', label: 'Messages', value: s.total, note: 'in this period', statuses: [] as SmsStatus[], icon: MessageSquare, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
    { key: 'sent', label: 'Sent', value: s.sent, note: 'accepted by the gateway', statuses: [3] as SmsStatus[], icon: CheckCircle2, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' },
    { key: 'failed', label: 'Failed', value: s.failed, note: formatFailureRate(s.failure_rate), statuses: [4] as SmsStatus[], icon: XCircle, tone: 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400' },
    { key: 'in-progress', label: 'In progress', value: s.in_progress, note: `${count(s.pending)} pending · ${count(s.processing)} processing`, statuses: [1, 2] as SmsStatus[], icon: Clock, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' }
  ];
});
</script>

<template>
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="SMS summary">
    <template v-if="isLoading && !summary">
      <UiCard v-for="n in 4" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading SMS summary">
        <div class="w-9 h-9 rounded-xl bg-muted animate-pulse shrink-0" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="h-2.5 w-20 rounded bg-muted animate-pulse" />
          <div class="h-5 w-12 rounded bg-muted animate-pulse" />
        </div>
      </UiCard>
    </template>

    <UiCard v-else-if="error" class="col-span-2 lg:col-span-4 p-3 flex items-center justify-between gap-4" role="alert">
      <p class="text-sm font-medium text-destructive">{{ error }}</p>
      <button type="button" class="text-xs font-bold text-primary hover:underline shrink-0 cursor-pointer" @click="emit('retry')">Try again</button>
    </UiCard>

    <template v-else>
      <AdminStatCard
        v-for="card in cards"
        :key="card.key"
        :label="card.label"
        :value="count(card.value)"
        :note="card.note"
        :icon-class="card.tone"
        :active="isActive(card.statuses)"
        @click="emit('select', card.statuses)"
      >
        <template #icon><component :is="card.icon" class="w-4 h-4" /></template>
      </AdminStatCard>
    </template>
  </div>
</template>
