// File: /composables/useLiveCampaigns.ts
import { useAsyncData } from '#app';
import { useCampaignService } from './useCampaignService';
import type { LiveCampaign } from '@/types';

/**
 * The campaigns that are live right now, for the footer and homepage links.
 * Loaded lazily and shared under one key, so the two places make one request.
 * A failure is not an error for the page: it simply shows no links.
 */
export const useLiveCampaigns = () => {
  const campaignService = useCampaignService();
  const { data } = useAsyncData<LiveCampaign[]>(
    'storefront-live-campaigns',
    () => campaignService.getLiveCampaigns().catch(() => []),
    { lazy: true, default: () => [] }
  );
  return data;
};
