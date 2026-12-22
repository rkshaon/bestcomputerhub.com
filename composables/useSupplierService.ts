// File: /composables/useSupplierService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type { Supplier, SupplierQueryParams, SupplierPayload, UpdateSupplierPayload, PaginatedSuppliersResponse } from '@/types/supplier';

const SUPPLIERS_ENDPOINT = '/api/v1/suppliers/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

/** Lower-cases backend `payment_type`; `categories` already arrives as a string list. */
const mapSupplier = (raw: any): Supplier => ({
  ...raw,
  payment_type: String(raw?.payment_type || '').toLowerCase() as Supplier['payment_type'],
  categories: Array.isArray(raw?.categories) ? raw.categories : []
});

const mapSupplierPayload = (payload: SupplierPayload | UpdateSupplierPayload): Record<string, unknown> => {
  const body: Record<string, unknown> = { ...payload };
  if (payload.payment_type) body.payment_type = payload.payment_type.toUpperCase();
  return body;
};

/** The backend filter is an exact choice match on the uppercase value, like the write path. */
const mapSupplierQuery = (params: SupplierQueryParams): SupplierQueryParams => ({
  ...params,
  payment_type: params.payment_type ? (String(params.payment_type).toUpperCase() as SupplierQueryParams['payment_type']) : params.payment_type
});

const normalizePage = (data: { count?: number; next?: string | null; previous?: string | null; results?: any[] } | null | undefined): PaginatedSuppliersResponse => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results.map(mapSupplier) : []
});

/** Vendors purchases are made from. Admin endpoints are guarded by `supplier_api.*_supplier` permissions. */
export const useSupplierService = () => {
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

  const getSuppliersPage = (params: SupplierQueryParams = {}): Promise<PaginatedSuppliersResponse> =>
    run('Failed to retrieve suppliers.', async () => {
      const data = await apiClient.request<any>(SUPPLIERS_ENDPOINT, {
        method: 'GET',
        params: buildQuery(mapSupplierQuery(params))
      });
      return normalizePage(data);
    });

  const getSupplier = (id: number): Promise<Supplier> =>
    run('Failed to retrieve supplier.', async () => {
      const data = await apiClient.request<any>(`${SUPPLIERS_ENDPOINT}${id}/`, { method: 'GET' });
      return mapSupplier(data);
    });

  const createSupplier = (payload: SupplierPayload): Promise<Supplier> =>
    run('Failed to create supplier.', async () => {
      const data = await apiClient.request<any>(SUPPLIERS_ENDPOINT, { method: 'POST', body: mapSupplierPayload(payload) });
      return mapSupplier(data);
    });

  const updateSupplier = (id: number, payload: UpdateSupplierPayload): Promise<Supplier> =>
    run('Failed to update supplier.', async () => {
      const data = await apiClient.request<any>(`${SUPPLIERS_ENDPOINT}${id}/`, { method: 'PATCH', body: mapSupplierPayload(payload) });
      return mapSupplier(data);
    });

  const deleteSupplier = (id: number): Promise<void> =>
    run('Failed to delete supplier.', async () => {
      await apiClient.request<void>(`${SUPPLIERS_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  return {
    isLoading,
    errorMsg,
    getSuppliersPage,
    getSupplier,
    createSupplier,
    updateSupplier,
    deleteSupplier
  };
};
