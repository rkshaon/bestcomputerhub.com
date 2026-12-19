// File: /composables/usePriceWatchService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  Competitor,
  CompetitorFetchStatus,
  CompetitorPriceSnapshot,
  CompetitorProductLink,
  CreateCompetitorPayload,
  CreateCompetitorProductLinkPayload,
  PaginatedResponse,
  PriceWatchQueryParams,
  ProductPriceComparison,
  RefreshQueued,
  UpdateCompetitorPayload,
  UpdateCompetitorProductLinkPayload
} from '@/types';

const COMPETITORS_ENDPOINT = '/api/v1/price-watch/competitors/';
const LINKS_ENDPOINT = '/api/v1/price-watch/product-links/';
const linkEndpoint = (linkId: number | string) =>
  `${LINKS_ENDPOINT}${linkId}/`;
const productPricesEndpoint = (productId: number | string) =>
  `/api/v1/price-watch/products/${productId}/prices/`;

/**
 * Competitor price tracking (admin only, issue #542).
 *
 * Values come from the backend exactly as computed: deltas and
 * percentages are displayed, never recalculated. Fetching happens in
 * the background only — `queueLinkRefresh` returns after the job is
 * queued (202), never after a price is fetched, and the answer may be
 * `BLOCKED`/`NO_PRICE`/stale when it lands. Money is `string | number |
 * null`: a missing price stays missing and is shown as such.
 */
export const usePriceWatchService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  const run = async <T>(
    fallback: string,
    task: () => Promise<T>
  ): Promise<T> => {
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

  // --- Competitors -------------------------------------------------

  const getCompetitors = (
    params: PriceWatchQueryParams = {}
  ): Promise<PaginatedResponse<Competitor>> =>
    run('Failed to load competitors.', () =>
      apiClient.request<PaginatedResponse<Competitor>>(COMPETITORS_ENDPOINT, {
        method: 'GET',
        params: { ...params }
      })
    );

  const createCompetitor = (
    payload: CreateCompetitorPayload
  ): Promise<Competitor> =>
    run('Failed to create the competitor.', () =>
      apiClient.request<Competitor>(COMPETITORS_ENDPOINT, {
        method: 'POST',
        body: payload
      })
    );

  const updateCompetitor = (
    id: number | string,
    payload: UpdateCompetitorPayload
  ): Promise<Competitor> =>
    run('Failed to update the competitor.', () =>
      apiClient.request<Competitor>(`${COMPETITORS_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: payload
      })
    );

  const deleteCompetitor = (id: number | string): Promise<void> =>
    run('Failed to delete the competitor.', () =>
      apiClient.request<void>(`${COMPETITORS_ENDPOINT}${id}/`, {
        method: 'DELETE'
      })
    );

  // --- Product links ----------------------------------------------

  const getLinks = (
    params: PriceWatchQueryParams = {}
  ): Promise<PaginatedResponse<CompetitorProductLink>> =>
    run('Failed to load competitor links.', () =>
      apiClient.request<PaginatedResponse<CompetitorProductLink>>(
        LINKS_ENDPOINT,
        { method: 'GET', params: { ...params } }
      )
    );

  const createLink = (
    payload: CreateCompetitorProductLinkPayload
  ): Promise<CompetitorProductLink> =>
    run('Failed to link the competitor product.', () =>
      apiClient.request<CompetitorProductLink>(LINKS_ENDPOINT, {
        method: 'POST',
        body: payload
      })
    );

  const updateLink = (
    id: number | string,
    payload: UpdateCompetitorProductLinkPayload
  ): Promise<CompetitorProductLink> =>
    run('Failed to update the competitor link.', () =>
      apiClient.request<CompetitorProductLink>(linkEndpoint(id), {
        method: 'PATCH',
        body: payload
      })
    );

  const deleteLink = (id: number | string): Promise<void> =>
    run('Failed to remove the competitor link.', () =>
      apiClient.request<void>(linkEndpoint(id), { method: 'DELETE' })
    );

  /**
   * Queue a background price fetch. Resolves when the job is queued
   * (202) — the price arrives later through `getProductPrices` /
   * `getLinkSnapshots`.
   */
  const queueLinkRefresh = (
    id: number | string
  ): Promise<RefreshQueued> =>
    run('Failed to queue the price refresh.', () =>
      apiClient.request<RefreshQueued>(`${linkEndpoint(id)}refresh/`, {
        method: 'POST'
      })
    );

  const getLinkSnapshots = (
    id: number | string,
    params: PriceWatchQueryParams = {}
  ): Promise<PaginatedResponse<CompetitorPriceSnapshot>> =>
    run('Failed to load the price history.', () =>
      apiClient.request<PaginatedResponse<CompetitorPriceSnapshot>>(
        `${linkEndpoint(id)}snapshots/`,
        { method: 'GET', params: { ...params } }
      )
    );

  // --- Comparison -------------------------------------------------

  const getProductPrices = (
    productId: number | string
  ): Promise<ProductPriceComparison> =>
    run('Failed to load the competitor prices.', () =>
      apiClient.request<ProductPriceComparison>(
        productPricesEndpoint(productId),
        { method: 'GET' }
      )
    );

  return {
    isLoading,
    errorMsg,
    getCompetitors,
    createCompetitor,
    updateCompetitor,
    deleteCompetitor,
    getLinks,
    createLink,
    updateLink,
    deleteLink,
    queueLinkRefresh,
    getLinkSnapshots,
    getProductPrices
  };
};

/** Display label for a fetch status (null = never fetched). */
export const fetchStatusLabel = (
  status: CompetitorFetchStatus | null
): string => {
  switch (status) {
    case 'OK':
      return 'Fetched';
    case 'NO_PRICE':
      return 'No price published';
    case 'BLOCKED':
      return 'Blocked';
    case 'NOT_FOUND':
      return 'Page not found';
    case 'PARSE_ERROR':
      return 'Price unreadable';
    case 'NETWORK_ERROR':
      return 'Network error';
    default:
      return 'Not fetched yet';
  }
};
