// File: /composables/useCampaignService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  CampaignDetail,
  CampaignFilters,
  CampaignListResponse,
  CampaignPayload,
  CampaignPreview,
  CampaignPublishResult,
  CampaignUpdateResult,
  LiveCampaign,
  PublicCampaign
} from '@/types';

const CAMPAIGNS_ENDPOINT = '/api/v1/campaigns/';
const campaignEndpoint = (id: number | string) => `${CAMPAIGNS_ENDPOINT}${id}/`;

/**
 * Sales campaigns. The backend decides everything that matters: the phase
 * (from the clock), which products are skipped and why, which are left out
 * because another campaign holds them, and the price customers pay. This
 * service only sends and reads; it never works out a phase or a price.
 */
export const useCampaignService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  const run = async <T>(fallback: string, task: () => Promise<T>): Promise<T> => {
    isLoading.value = true;
    errorMsg.value = null;
    try {
      return await task();
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, fallback);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // --- Staff (model permissions) ------------------------------------

  const getCampaigns = (params: CampaignFilters = {}): Promise<CampaignListResponse> =>
    run('Failed to load campaigns.', () =>
      apiClient.request<CampaignListResponse>(CAMPAIGNS_ENDPOINT, {
        method: 'GET',
        params: { ...params }
      })
    );

  const getCampaign = (id: number | string): Promise<CampaignDetail> =>
    run('Failed to load the campaign.', () =>
      apiClient.request<CampaignDetail>(campaignEndpoint(id), { method: 'GET' })
    );

  const createCampaign = (payload: CampaignPayload): Promise<CampaignDetail> =>
    run('Failed to create the campaign.', () =>
      apiClient.request<CampaignDetail>(CAMPAIGNS_ENDPOINT, { method: 'POST', body: payload })
    );

  /** PATCH only: a live campaign accepts just its editable fields. */
  const updateCampaign = (
    id: number | string,
    payload: CampaignPayload
  ): Promise<CampaignUpdateResult> =>
    run('Failed to update the campaign.', () =>
      apiClient.request<CampaignUpdateResult>(campaignEndpoint(id), {
        method: 'PATCH',
        body: payload
      })
    );

  const deleteCampaign = (id: number | string): Promise<void> =>
    run('Failed to delete the campaign.', () =>
      apiClient.request<void>(campaignEndpoint(id), { method: 'DELETE' })
    );

  const previewCampaign = (id: number | string): Promise<CampaignPreview> =>
    run('Failed to preview the campaign.', () =>
      apiClient.request<CampaignPreview>(`${campaignEndpoint(id)}preview/`, { method: 'POST' })
    );

  const publishCampaign = (
    id: number | string,
    options: { startNow?: boolean } = {}
  ): Promise<CampaignPublishResult> =>
    run('Failed to publish the campaign.', () =>
      apiClient.request<CampaignPublishResult>(`${campaignEndpoint(id)}publish/`, {
        method: 'POST',
        body: { start_now: Boolean(options.startNow) }
      })
    );

  const refreshCampaignProducts = (id: number | string): Promise<CampaignPublishResult> =>
    run('Failed to refresh the campaign products.', () =>
      apiClient.request<CampaignPublishResult>(`${campaignEndpoint(id)}refresh-products/`, {
        method: 'POST'
      })
    );

  const cancelCampaign = (id: number | string): Promise<CampaignDetail> =>
    run('Failed to cancel the campaign.', () =>
      apiClient.request<CampaignDetail>(`${campaignEndpoint(id)}cancel/`, { method: 'POST' })
    );

  const cloneCampaign = (id: number | string): Promise<CampaignDetail> =>
    run('Failed to clone the campaign.', () =>
      apiClient.request<CampaignDetail>(`${campaignEndpoint(id)}clone/`, { method: 'POST' })
    );

  // --- Public (storefront) -------------------------------------------

  /** Live campaigns, for the footer and homepage links. */
  const getLiveCampaigns = (): Promise<LiveCampaign[]> =>
    apiClient.request<LiveCampaign[]>(`${CAMPAIGNS_ENDPOINT}public/live/`, {
      method: 'GET',
      isPublic: true
    });

  /** A live campaign's landing data; 404 before it starts and after it ends. */
  const getPublicCampaign = (slug: string): Promise<PublicCampaign> =>
    apiClient.request<PublicCampaign>(
      `${CAMPAIGNS_ENDPOINT}public/${encodeURIComponent(slug)}/`,
      { method: 'GET', isPublic: true }
    );

  return {
    isLoading,
    errorMsg,
    getCampaigns,
    getCampaign,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    previewCampaign,
    publishCampaign,
    refreshCampaignProducts,
    cancelCampaign,
    cloneCampaign,
    getLiveCampaigns,
    getPublicCampaign
  };
};
