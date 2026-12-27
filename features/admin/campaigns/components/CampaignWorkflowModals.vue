<!-- File: /features/admin/campaigns/components/CampaignWorkflowModals.vue -->
<script setup lang="ts">
import CampaignConfirmModal from './CampaignConfirmModal.vue';
import CampaignPublishModal from './CampaignPublishModal.vue';
import type { useCampaignWorkflows } from '../composables/useCampaignWorkflows';

/** The two modals every campaign workflow needs, driven by `useCampaignWorkflows`. */
defineProps<{
  workflows: ReturnType<typeof useCampaignWorkflows>;
}>();
</script>

<template>
  <CampaignConfirmModal
    :is-open="!!workflows.confirmCopy.value"
    :title="workflows.confirmCopy.value?.title ?? ''"
    :message="workflows.confirmCopy.value?.message ?? ''"
    :confirm-label="workflows.confirmCopy.value?.confirm ?? ''"
    :destructive="workflows.confirmCopy.value?.destructive ?? false"
    :is-busy="workflows.isBusy.value"
    @close="workflows.closeConfirm"
    @confirm="workflows.runConfirmed"
  />
  <CampaignPublishModal
    :is-open="!!workflows.publishTarget.value"
    :campaign-id="workflows.publishTarget.value?.id ?? null"
    :campaign-name="workflows.publishTarget.value?.name ?? ''"
    :has-start="!!workflows.publishTarget.value?.start_at"
    @close="workflows.closePublish"
    @published="workflows.onPublished"
  />
</template>
