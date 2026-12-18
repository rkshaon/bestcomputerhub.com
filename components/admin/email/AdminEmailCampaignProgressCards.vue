<!-- File: /components/admin/email/AdminEmailCampaignProgressCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Users, CheckCircle2, XCircle, Clock, MinusCircle } from 'lucide-vue-next';
import AdminStatCard from '@/components/admin/ui/AdminStatCard.vue';
import type { EmailCampaign, EmailStatus } from '@/types';

/**
 * Recipients, Sent, Failed, Waiting and Skipped for one campaign, from its own `progress` (no extra
 * request; the page already refreshes it while the campaign is sending). Sent and Failed open that
 * campaign's messages in the email log (`open-log`). Twin of `AdminSmsCampaignProgressCards`.
 */
const props = defineProps<{ campaign: EmailCampaign }>();
const emit = defineEmits<{ (e: 'open-log', statuses: EmailStatus[]): void }>();

const count = (value: number): string => value.toLocaleString('en-US');

const cards = computed(() => {
  const { progress, total_recipients: total } = props.campaign;
  const finished = progress.sent + progress.failed;
  const failedNote = finished ? `${Math.round((progress.failed * 1000) / finished) / 10}% of finished` : 'none finished yet';
  const sentNote = total ? `${Math.round((progress.sent * 100) / total)}% of recipients` : '';
  return [
    { key: 'recipients', label: 'Recipients', value: total, note: 'one email each', logStatuses: null, icon: Users, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
    { key: 'sent', label: 'Sent', value: progress.sent, note: sentNote, logStatuses: [3] as EmailStatus[], icon: CheckCircle2, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' },
    { key: 'failed', label: 'Failed', value: progress.failed, note: failedNote, logStatuses: [4] as EmailStatus[], icon: XCircle, tone: 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400' },
    { key: 'waiting', label: 'Waiting', value: progress.pending + progress.in_progress, note: progress.in_progress ? `${count(progress.in_progress)} being sent` : 'not sent yet', logStatuses: null, icon: Clock, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' },
    { key: 'skipped', label: 'Skipped', value: progress.skipped, note: 'left out at the start', logStatuses: null, icon: MinusCircle, tone: 'bg-slate-100 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400' }
  ];
});
</script>

<template>
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Campaign summary">
    <AdminStatCard
      v-for="card in cards"
      :key="card.key"
      :label="card.label"
      :value="count(card.value)"
      :note="card.note"
      :icon-class="card.tone"
      :title="card.logStatuses ? `Show these messages in the email log` : undefined"
      @click="card.logStatuses && emit('open-log', card.logStatuses)"
    >
      <template #icon><component :is="card.icon" class="w-4 h-4" /></template>
    </AdminStatCard>
  </div>
</template>
