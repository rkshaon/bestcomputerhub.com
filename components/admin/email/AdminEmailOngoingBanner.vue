<!-- File: /components/admin/email/AdminEmailOngoingBanner.vue -->
<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { AlertTriangle } from 'lucide-vue-next';
import { useOngoingEmailCampaigns } from '@/composables/useOngoingEmailCampaigns';
import { campaignDoneCount, campaignDonePercent, formatOverdue } from '@/utils/smsCampaign';

/**
 * Campaigns going out right now: name, sent / total, progress bar, failed count, link. Hidden when none.
 * A campaign whose next batch is long overdue turns the banner red (Celery Beat or the worker is probably stopped).
 * Twin of `AdminSmsOngoingBanner`.
 */
const MAX_SHOWN = 3;

const { ongoing, refresh } = useOngoingEmailCampaigns();

const shown = computed(() => ongoing.value.slice(0, MAX_SHOWN));
const stalledCount = computed(() => ongoing.value.filter((campaign) => campaign.stalled).length);
const hiddenCount = computed(() => Math.max(0, ongoing.value.length - MAX_SHOWN));

onMounted(refresh);
</script>

<template>
  <section
    v-if="ongoing.length"
    :class="stalledCount ? 'bg-destructive/10 border-destructive/40' : 'bg-amber-500/10 border-amber-500/30'"
    class="border rounded-xl px-3.5 py-3 space-y-2.5"
    :role="stalledCount ? 'alert' : 'status'"
    :aria-live="stalledCount ? 'assertive' : 'polite'"
  >
    <p v-if="stalledCount" class="flex items-start gap-2 text-xs font-bold text-destructive">
      <AlertTriangle class="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>
        {{ stalledCount === 1 ? 'A campaign has stopped sending' : `${stalledCount} campaigns have stopped sending` }}.
        <span class="font-medium text-foreground">
          The sender (Celery Beat or the worker) may not be running. Ask whoever runs the server to check it; sending continues where it stopped once it is back, and no address is sent twice.
        </span>
      </span>
    </p>
    <p v-else class="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
      <span class="relative flex h-2.5 w-2.5">
        <span class="absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-60 animate-ping" />
        <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
      </span>
      {{ ongoing.length === 1 ? '1 campaign is sending' : `${ongoing.length} campaigns are sending` }}
    </p>

    <ul class="space-y-2">
      <li v-for="campaign in shown" :key="campaign.id" class="space-y-1">
        <div class="flex items-center justify-between gap-3 text-xs">
          <NuxtLink :to="`/admin/email/campaigns/${campaign.id}/`" class="font-semibold text-foreground hover:underline truncate">
            {{ campaign.name }}
          </NuxtLink>
          <span class="tabular-nums text-muted-foreground shrink-0">
            <span v-if="campaign.stalled" class="text-destructive font-semibold">stopped {{ formatOverdue(campaign.overdue_seconds) }} ago · </span>{{ campaignDoneCount(campaign) }} / {{ campaign.total_recipients }}
            <span v-if="campaign.progress.failed" class="text-destructive font-semibold"> · {{ campaign.progress.failed }} failed</span>
          </span>
        </div>
        <div
          class="h-1.5 rounded-full bg-amber-500/20 overflow-hidden"
          role="progressbar"
          :aria-valuenow="campaignDonePercent(campaign)"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`${campaign.name} progress`"
        >
          <div class="h-full bg-amber-500 transition-all duration-500" :style="{ width: `${campaignDonePercent(campaign)}%` }" />
        </div>
      </li>
    </ul>

    <p v-if="hiddenCount" class="text-[11px] text-muted-foreground">
      and {{ hiddenCount }} more —
      <NuxtLink to="/admin/email/campaigns/" class="font-bold text-primary hover:underline">see all campaigns</NuxtLink>
    </p>
  </section>
</template>
