// File: /composables/useAttributeService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import { appendAttributeParams } from '@/utils/attributeFilters';
import type {
  Attribute,
  AttributeValue,
  AttributeFacet,
  AttributeQueryParams,
  AttributeValueQueryParams,
  AttributeFacetQueryParams,
  CreateAttributePayload,
  UpdateAttributePayload,
  CreateAttributeValuePayload,
  UpdateAttributeValuePayload,
  PaginatedAttributesResponse,
  PaginatedAttributeValuesResponse
} from '@/types';

const ATTRIBUTES_ENDPOINT = '/api/v1/attributes/';
const ATTRIBUTE_VALUES_ENDPOINT = '/api/v1/attribute-values/';
const ATTRIBUTE_FACETS_ENDPOINT = '/api/v1/products/attribute-facets/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

const normalizePage = <T>(data: { count?: number; next?: string | null; previous?: string | null; results?: T[] } | null | undefined) => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

/**
 * Product attributes, attribute values and storefront attribute facets.
 * Admin endpoints are guarded by `product_api.*_attribute` / `*_attributevalue` permissions.
 */
export const useAttributeService = () => {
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

  // ── Attributes ──────────────────────────────────────────────────────────

  const getAttributesPage = (params: AttributeQueryParams = {}): Promise<PaginatedAttributesResponse> =>
    run('Failed to retrieve attributes.', async () => {
      const data = await apiClient.request<PaginatedAttributesResponse>(ATTRIBUTES_ENDPOINT, {
        method: 'GET',
        params: buildQuery({ ...params })
      });
      return normalizePage(data);
    });

  const getAttribute = (id: number): Promise<Attribute> =>
    run('Failed to retrieve attribute.', () =>
      apiClient.request<Attribute>(`${ATTRIBUTES_ENDPOINT}${id}/`, { method: 'GET' })
    );

  const createAttribute = (payload: CreateAttributePayload): Promise<Attribute> =>
    run('Failed to create attribute.', () =>
      apiClient.request<Attribute>(ATTRIBUTES_ENDPOINT, { method: 'POST', body: payload })
    );

  const updateAttribute = (id: number, payload: UpdateAttributePayload): Promise<Attribute> =>
    run('Failed to update attribute.', () =>
      apiClient.request<Attribute>(`${ATTRIBUTES_ENDPOINT}${id}/`, { method: 'PATCH', body: payload })
    );

  const deleteAttribute = (id: number): Promise<void> =>
    run('Failed to delete attribute.', async () => {
      await apiClient.request<void>(`${ATTRIBUTES_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  // ── Attribute values ────────────────────────────────────────────────────

  const getAttributeValuesPage = (params: AttributeValueQueryParams = {}): Promise<PaginatedAttributeValuesResponse> =>
    run('Failed to retrieve attribute values.', async () => {
      const data = await apiClient.request<PaginatedAttributeValuesResponse>(ATTRIBUTE_VALUES_ENDPOINT, {
        method: 'GET',
        params: buildQuery({ ...params })
      });
      return normalizePage(data);
    });

  /**
   * Get-or-create: the backend returns the existing value when one matches
   * (ignoring case, spaces, hyphens and underscores) instead of a duplicate.
   */
  const getOrCreateAttributeValue = (payload: CreateAttributeValuePayload): Promise<AttributeValue> =>
    run('Failed to add attribute value.', () =>
      apiClient.request<AttributeValue>(ATTRIBUTE_VALUES_ENDPOINT, { method: 'POST', body: payload })
    );

  const updateAttributeValue = (id: number, payload: UpdateAttributeValuePayload): Promise<AttributeValue> =>
    run('Failed to update attribute value.', () =>
      apiClient.request<AttributeValue>(`${ATTRIBUTE_VALUES_ENDPOINT}${id}/`, { method: 'PATCH', body: payload })
    );

  const deleteAttributeValue = (id: number): Promise<void> =>
    run('Failed to delete attribute value.', async () => {
      await apiClient.request<void>(`${ATTRIBUTE_VALUES_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  // ── Storefront facets ───────────────────────────────────────────────────

  /**
   * Filter groups with counts for the same scope as the product list
   * (`categories`, `brands`, `search`, `attr_*`). Public endpoint.
   */
  const getAttributeFacets = (params: AttributeFacetQueryParams = {}): Promise<AttributeFacet[]> =>
    run('Failed to load filters.', async () => {
      const query = new URLSearchParams();
      if (params.categories !== undefined && params.categories !== '') query.append('categories', String(params.categories));
      if (params.brands !== undefined && params.brands !== '') query.append('brands', String(params.brands));
      if (params.search) query.append('search', params.search);
      appendAttributeParams(query, params.attributes);
      const suffix = query.toString() ? `?${query.toString()}` : '';
      const data = await apiClient.request<AttributeFacet[]>(`${ATTRIBUTE_FACETS_ENDPOINT}${suffix}`, {
        method: 'GET',
        isPublic: true
      });
      return Array.isArray(data) ? data : [];
    });

  return {
    isLoading,
    errorMsg,
    getAttributesPage,
    getAttribute,
    createAttribute,
    updateAttribute,
    deleteAttribute,
    getAttributeValuesPage,
    getOrCreateAttributeValue,
    updateAttributeValue,
    deleteAttributeValue,
    getAttributeFacets
  };
};
