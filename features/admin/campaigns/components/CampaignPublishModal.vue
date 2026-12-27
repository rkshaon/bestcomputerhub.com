<!-- File: /features/admin/campaigns/components/CampaignPublishModal.vue -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import CampaignSkippedList from './CampaignSkippedList.vue';
import { useCampaignService } from '@/composables/useCampaignService';
import { extractErrorMessage } from '@/composables/useToast';
import type { CampaignPreview, CampaignPublishResult } from '@/types';

/**
 * Publish step: shows the backend's preview first (how many products are
 * discounted, which are skipped and why), then publishes, then reports the
 * products an overlapping campaign kept out. The backend decides all of it.
 */
const props = defineProps<{
  isOpen: boolean;
  campaignId: number | null;
  campaignName: string;
  hasStart: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'published', result: CampaignPublishResult): void;
}>();

const campaignService = useCampaignService();
const preview = ref<CampaignPreview | null>(null);
const result = ref<CampaignPublishResult | null>(null);
const startNow = ref(false);
const isLoadingPreview = ref(false);
const isPublishing = ref(false);
const error = ref<string | null>(null);

const loadPreview = async () => {
  if (props.campaignId == null) return;
  isLoadingPreview.value = true;
  error.value = null;
  try {
    preview.value = await campaignService.previewCampaign(props.campaignId);
  } catch (err: unknown) {
    error.value = extractErrorMessage(err, 'Failed to preview the campaign.');
  } finally {
    isLoadingPreview.value = false;
  }
};

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return;
    preview.value = null;
    result.value = null;
    startNow.value = false;
    void loadPreview();
  }
);

const canPublish = computed(
  () => !!preview.value && !isPublishing.value && !result.value
);

const publish = async () => {
  if (props.campaignId == null || isPublishing.value) return;
  isPublishing.value = true;
  error.value = null;
  try {
    result.value = await campaignService.publishCampaign(props.campaignId, {
      startNow: startNow.value
    });
    emit('published', result.value);
  } catch (err: unknown) {
    error.value = extractErrorMessage(err, 'Failed to publish the campaign.');
  } finally {
    isPublishing.value = false;
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-lg" :show-close-button="false" @close="$emit('close')">
    <div class="p-6 space-y-5">
      <div>
        <h3 class="text-lg font-bold text-foreground">
          {{ result ? 'Campaign published' : `Publish "${campaignName}"` }}
        </h3>
        <p v-if="!result" class="text-sm text-muted-foreground mt-1.5">
          Publishing reserves the products for the campaign's dates. A product can be in only one campaign at a time.
        </p>
      </div>

      <p v-if="isLoadingPreview" class="text-sm text-muted-foreground flex items-center gap-2">
        <Loader2 class="w-4 h-4 animate-spin" /> Checking the products…
      </p>

      <div v-if="preview && !result" class="space-y-4" data-testid="campaign-preview">
        <p class="text-sm text-foreground">
          <span class="font-bold">{{ preview.discounted_count }}</span> of
          <span class="font-bold">{{ preview.matched_count }}</span> matching products will be discounted.
        </p>
        <p v-if="!preview.dates_checked" class="text-xs font-medium text-amber-600">
          This campaign has no dates yet, so overlaps with other campaigns were not checked.
        </p>
        <CampaignSkippedList :items="preview.skipped" heading="Skipped products" />
        <label v-if="!hasStart" class="flex items-center gap-2 text-sm font-medium text-foreground">
          <input v-model="startNow" type="checkbox" class="rounded border-input" data-testid="campaign-start-now" />
          Start now (instead of a start time)
        </label>
      </div>

      <div v-if="result" class="space-y-4" data-testid="campaign-publish-result">
        <p class="text-sm text-foreground">
          <span class="font-bold">{{ result.discounted_count }}</span> of
          <span class="font-bold">{{ result.product_count }}</span> products are in the campaign.
        </p>
        <CampaignSkippedList :items="result.left_out" heading="Left out (in another campaign)" />
      </div>

      <p v-if="error" class="text-xs font-medium text-destructive" role="alert">{{ error }}</p>

      <div class="flex items-center justify-end gap-3">
        <UiButton variant="outline" class="rounded-xl h-10 px-5 text-xs font-bold" @click="$emit('close')">
          {{ result ? 'Close' : 'Not now' }}
        </UiButton>
        <UiButton
          v-if="!result"
          class="rounded-xl h-10 px-5 text-xs font-bold gap-2"
          :disabled="!canPublish"
          @click="publish"
        >
          <Loader2 v-if="isPublishing" class="w-4 h-4 animate-spin" />
          Publish
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
