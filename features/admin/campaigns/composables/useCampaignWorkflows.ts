// File: /features/admin/campaigns/composables/useCampaignWorkflows.ts
import { computed, ref } from 'vue';
import { navigateTo } from '#app';
import { useCampaignService } from '@/composables/useCampaignService';
import { handleApiError, toastSuccess } from '@/composables/useToast';
import type { CampaignPublishResult } from '@/types';

export type CampaignConfirmKind = 'cancel' | 'delete' | 'refresh' | 'clone';

export interface CampaignRef {
  id: number;
  name: string;
  start_at?: string | null;
}

const COPY: Record<CampaignConfirmKind, {
  title: (name: string) => string;
  message: string;
  confirm: string;
  destructive: boolean;
}> = {
  cancel: {
    title: (name) => `Cancel "${name}"?`,
    message:
      'The campaign ends now: prices go back to normal and its banners and page are hidden. Nothing is deleted, but a cancelled campaign cannot be restarted (clone it to run it again).',
    confirm: 'Cancel campaign',
    destructive: true
  },
  delete: {
    title: (name) => `Delete "${name}"?`,
    message: 'Only a draft can be deleted. It is removed from the list.',
    confirm: 'Delete draft',
    destructive: true
  },
  refresh: {
    title: (name) => `Refresh the products of "${name}"?`,
    message:
      'The product list is rebuilt from the selection: products that now match are added, products that no longer match are removed. Products already in another campaign are left out.',
    confirm: 'Refresh products',
    destructive: false
  },
  clone: {
    title: (name) => `Clone "${name}"?`,
    message: 'A new draft is created with the same rule, selection and links, and no dates.',
    confirm: 'Create copy',
    destructive: false
  }
};

/**
 * The publish, cancel, delete, refresh and clone workflows, shared by the
 * campaigns list and the edit page. `onChanged` runs after anything that
 * changed a campaign so the caller can reload.
 */
export const useCampaignWorkflows = (onChanged: () => void | Promise<void>) => {
  const campaignService = useCampaignService();

  const confirmKind = ref<CampaignConfirmKind | null>(null);
  const confirmTarget = ref<CampaignRef | null>(null);
  const isBusy = ref(false);
  const publishTarget = ref<CampaignRef | null>(null);

  const confirmCopy = computed(() =>
    confirmKind.value && confirmTarget.value
      ? {
          title: COPY[confirmKind.value].title(confirmTarget.value.name),
          message: COPY[confirmKind.value].message,
          confirm: COPY[confirmKind.value].confirm,
          destructive: COPY[confirmKind.value].destructive
        }
      : null
  );

  const openConfirm = (kind: CampaignConfirmKind, campaign: CampaignRef) => {
    confirmKind.value = kind;
    confirmTarget.value = campaign;
  };
  const closeConfirm = () => {
    confirmKind.value = null;
    confirmTarget.value = null;
  };

  const runConfirmed = async () => {
    const kind = confirmKind.value;
    const target = confirmTarget.value;
    if (!kind || !target || isBusy.value) return;
    isBusy.value = true;
    try {
      if (kind === 'cancel') {
        await campaignService.cancelCampaign(target.id);
        toastSuccess('Campaign cancelled.');
      } else if (kind === 'delete') {
        await campaignService.deleteCampaign(target.id);
        toastSuccess('Draft deleted.');
      } else if (kind === 'refresh') {
        const result = await campaignService.refreshCampaignProducts(target.id);
        const left = result.left_out.length;
        toastSuccess(
          `Products refreshed: ${result.discounted_count} discounted of ${result.product_count} matched` +
            (left ? `, ${left} left out (in another campaign).` : '.')
        );
      } else {
        const copy = await campaignService.cloneCampaign(target.id);
        toastSuccess('Copy created.');
        closeConfirm();
        await navigateTo(`/admin/campaigns/${copy.id}`);
        return;
      }
      closeConfirm();
      await onChanged();
    } catch (err: unknown) {
      handleApiError(err, 'The campaign action failed.');
    } finally {
      isBusy.value = false;
    }
  };

  const openPublish = (campaign: CampaignRef) => {
    publishTarget.value = campaign;
  };
  const closePublish = () => {
    publishTarget.value = null;
  };
  const onPublished = async (_result: CampaignPublishResult) => {
    await onChanged();
  };

  return {
    confirmKind,
    confirmTarget,
    confirmCopy,
    isBusy,
    publishTarget,
    openConfirm,
    closeConfirm,
    runConfirmed,
    openPublish,
    closePublish,
    onPublished
  };
};
