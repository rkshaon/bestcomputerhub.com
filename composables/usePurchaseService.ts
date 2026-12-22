// File: /composables/usePurchaseService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  Purchase,
  PurchaseListItem,
  PurchaseQueryParams,
  PurchasePayload,
  UpdatePurchasePayload,
  PurchaseConfirmPayload,
  PaginatedPurchasesResponse
} from '@/types/purchase';

const PURCHASES_ENDPOINT = '/api/v1/purchases/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

const normalizePage = (data: { count?: number; next?: string | null; previous?: string | null; results?: PurchaseListItem[] } | null | undefined): PaginatedPurchasesResponse => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

export const usePurchaseService = () => {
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

  const getPurchasesPage = (params: PurchaseQueryParams = {}): Promise<PaginatedPurchasesResponse> =>
    run('Failed to retrieve purchases.', async () => {
      const data = await apiClient.request<any>(PURCHASES_ENDPOINT, { method: 'GET', params: buildQuery({ ...params }) });
      return normalizePage(data);
    });

  const getPurchase = (id: number): Promise<Purchase> =>
    run('Failed to retrieve purchase.', async () => {
      return await apiClient.request<Purchase>(`${PURCHASES_ENDPOINT}${id}/`, { method: 'GET' });
    });

  const createPurchase = (payload: PurchasePayload): Promise<Purchase> =>
    run('Failed to create purchase.', async () => {
      return await apiClient.request<Purchase>(PURCHASES_ENDPOINT, { method: 'POST', body: payload });
    });

  const updatePurchase = (id: number, payload: UpdatePurchasePayload): Promise<Purchase> =>
    run('Failed to update purchase.', async () => {
      return await apiClient.request<Purchase>(`${PURCHASES_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
    });

  const deletePurchase = (id: number): Promise<void> =>
    run('Failed to delete purchase.', async () => {
      await apiClient.request<void>(`${PURCHASES_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  const confirmPurchase = (id: number, payload: PurchaseConfirmPayload = {}): Promise<Purchase> =>
    run('Failed to confirm purchase.', async () => {
      return await apiClient.request<Purchase>(`${PURCHASES_ENDPOINT}${id}/confirm/`, { method: 'POST', body: payload });
    });

  const cancelPurchase = (id: number): Promise<Purchase> =>
    run('Failed to cancel purchase.', async () => {
      return await apiClient.request<Purchase>(`${PURCHASES_ENDPOINT}${id}/cancel/`, { method: 'POST' });
    });

  return {
    isLoading,
    errorMsg,
    getPurchasesPage,
    getPurchase,
    createPurchase,
    updatePurchase,
    deletePurchase,
    confirmPurchase,
    cancelPurchase
  };
};
