<!-- File: /components/admin/email/AdminEmailCampaignSummaryCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Megaphone, Send, CalendarClock, CheckCircle2 } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import { formatCampaignTime, formatFailureRate } from '@/utils/smsCampaign';
import type { EmailCampaignStatus, EmailCampaignSummary } from '@/types';

/**
 * Campaigns, Sending, Scheduled and Messages sent, from GET /api/v1/email-campaigns/summary/.
 * Display only: the page fetches. The first three select a status in the list (`select`; `all`
 * clears it); the messages card follows the period. Twin of `AdminSmsCampaignSummaryCards`
 * (`EmailCampaignSummary` is structurally identical, but kept as its own file to match the
 * project's existing choice to keep SMS and email as separate, parallel admin apps).
 */
const props = withDefaults(defineProps<{
  summary: EmailCampaignSummary | null;
  isLoading?: boolean;
  error?: string | null;
  /** The status selected in the list filter. */
  selected?: EmailCampaignStatus | 'all';
}>(), { isLoading: false, error: null, selected: 'all' });

const emit = defineEmits<{ (e: 'retry'): void; (e: 'select', status: EmailCampaignStatus | 'all'): void }>();

const count = (value: number): string => value.toLocaleString('en-US');

const cards = computed(() => {
  const s = props.summary;
  if (!s) return [];
  return [
    { key: 'all', label: 'Campaigns', value: s.total, note: `${count(s.by_status.COMPLETED)} completed · ${count(s.by_status.DRAFT)} draft`, filter: 'all' as const, icon: Megaphone, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
    { key: 'SENDING', label: 'Sending', value: s.by_status.SENDING, note: s.by_status.SENDING ? 'going out now' : 'none right now', filter: 'SENDING' as const, icon: Send, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' },
    { key: 'SCHEDULED', label: 'Scheduled', value: s.by_status.SCHEDULED, note: s.next_scheduled_at ? `next ${formatCampaignTime(s.next_scheduled_at)}` : 'none waiting', filter: 'SCHEDULED' as const, icon: CalendarClock, tone: 'bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400' },
    { key: 'messages', label: 'Messages sent', value: s.messages.sent, note: `${count(s.messages.failed)} failed · ${formatFailureRate(s.messages.failure_rate)}`, filter: null, icon: CheckCircle2, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' }
  ];
});
</script>

<template>
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Campaign summary">
    <template v-if="isLoading && !summary">
      <UiCard v-for="n in 4" :key="n" class="flex items-center gap-3 p-3 rounded-xl" role="status" aria-label="Loading campaign summary">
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
        :active="card.filter !== null && selected === card.filter"
        @click="card.filter !== null && emit('select', card.filter)"
      >
        <template #icon><component :is="card.icon" class="w-4 h-4" /></template>
      </AdminStatCard>
    </template>
  </div>
</template>
