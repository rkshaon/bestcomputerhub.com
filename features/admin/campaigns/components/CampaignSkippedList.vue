<!-- File: /features/admin/campaigns/components/CampaignSkippedList.vue -->
<script setup lang="ts">
import { skipReasonLabel } from '@/utils/campaign';
import type { CampaignSkippedProduct } from '@/types';

/** Products a campaign skips or leaves out, each with the reason the API gave. */
defineProps<{
  items: CampaignSkippedProduct[];
  heading: string;
}>();
</script>

<template>
  <div v-if="items.length > 0" class="space-y-2" data-testid="campaign-skipped-list">
    <h4 class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
      {{ heading }} ({{ items.length }})
    </h4>
    <ul class="max-h-48 overflow-auto rounded-xl border border-border divide-y divide-border text-xs">
      <li v-for="item in items" :key="`${item.product_id}-${item.reason}`" class="px-3 py-2">
        <span class="font-semibold text-foreground">{{ item.product_name }}</span>
        <span class="text-muted-foreground"> — {{ skipReasonLabel(item.reason) }}</span>
        <span v-if="item.campaign_name" class="text-muted-foreground"> ({{ item.campaign_name }})</span>
      </li>
    </ul>
  </div>
</template>
