// File: /composables/useProductVariantService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type { ProductVariantQueryParams, PaginatedProductVariantsResponse } from '@/types/productVariant';

const VARIANTS_ENDPOINT = '/api/v1/product-variants/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

const normalizePage = (data: { count?: number; next?: string | null; previous?: string | null; results?: any[] } | null | undefined): PaginatedProductVariantsResponse => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

/** Read-only variant lookup for the Purchases item picker; variants are managed elsewhere. */
export const useProductVariantService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  const getVariantsPage = (params: ProductVariantQueryParams = {}): Promise<PaginatedProductVariantsResponse> => {
    isLoading.value = true;
    errorMsg.value = null;
    return apiClient
      .request<any>(VARIANTS_ENDPOINT, { method: 'GET', params: buildQuery({ ...params }) })
      .then(normalizePage)
      .catch((err: unknown) => {
        errorMsg.value = extractErrorMessage(err, 'Failed to retrieve product variants.');
        throw err;
      })
      .finally(() => {
        isLoading.value = false;
      });
  };

  return {
    isLoading,
    errorMsg,
    getVariantsPage
  };
};
