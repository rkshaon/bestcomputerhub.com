<!-- File: /components/admin/sms/AdminSmsOngoingBanner.vue -->
<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useOngoingSmsCampaigns } from '@/composables/useOngoingSmsCampaigns';
import { campaignDoneCount, campaignDonePercent } from '@/utils/smsCampaign';

/** Campaigns going out right now: name, sent / total, progress bar, failed count, link. Hidden when none. */
const MAX_SHOWN = 3;

const { ongoing, refresh } = useOngoingSmsCampaigns();

const shown = computed(() => ongoing.value.slice(0, MAX_SHOWN));
const hiddenCount = computed(() => Math.max(0, ongoing.value.length - MAX_SHOWN));

onMounted(refresh);
</script>

<template>
  <section
    v-if="ongoing.length"
    class="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-3 space-y-2.5"
    role="status"
    aria-live="polite"
  >
    <p class="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
      <span class="relative flex h-2.5 w-2.5">
        <span class="absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-60 animate-ping" />
        <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
      </span>
      {{ ongoing.length === 1 ? '1 campaign is sending' : `${ongoing.length} campaigns are sending` }}
    </p>

    <ul class="space-y-2">
      <li v-for="campaign in shown" :key="campaign.id" class="space-y-1">
        <div class="flex items-center justify-between gap-3 text-xs">
          <NuxtLink :to="`/admin/sms/campaigns/${campaign.id}/`" class="font-semibold text-foreground hover:underline truncate">
            {{ campaign.name }}
          </NuxtLink>
          <span class="tabular-nums text-muted-foreground shrink-0">
            {{ campaignDoneCount(campaign) }} / {{ campaign.total_recipients }}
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
      <NuxtLink to="/admin/sms/campaigns/" class="font-bold text-primary hover:underline">see all campaigns</NuxtLink>
    </p>
  </section>
</template>
