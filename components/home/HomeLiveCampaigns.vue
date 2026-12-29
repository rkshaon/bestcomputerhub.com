<!-- File: /components/home/HomeLiveCampaigns.vue -->
<script setup lang="ts">
import { Megaphone } from 'lucide-vue-next';
import { useLiveCampaigns } from '@/composables/useLiveCampaigns';
import { decodeHtmlEntities } from '@/utils';

/** Links to the campaigns running now; renders nothing when there are none. */
const campaigns = useLiveCampaigns();
</script>

<template>
  <section
    v-if="campaigns && campaigns.length > 0"
    class="container mx-auto px-4"
    aria-label="Live campaigns"
    data-testid="home-live-campaigns"
  >
    <div class="flex flex-wrap items-center gap-2 sm:gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3">
      <Megaphone class="w-4 h-4 text-destructive shrink-0" />
      <span class="text-xs font-bold uppercase tracking-wider text-destructive">Live now</span>
      <NuxtLink
        v-for="campaign in campaigns"
        :key="campaign.id"
        :to="`/campaign/${campaign.slug}/`"
        class="text-sm font-bold text-foreground hover:text-primary underline-offset-4 hover:underline"
      >
        {{ decodeHtmlEntities(campaign.name) }}
      </NuxtLink>
    </div>
  </section>
</template>
