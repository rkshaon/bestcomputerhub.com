// File: /composables/useSystemBuilderService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { mapProductResponse } from './useProductService';
import { extractErrorMessage } from './useToast';
import type {
  SystemBuilder,
  SystemBuilderDetail,
  SystemBuilderQueryParams,
  CreateSystemBuilderPayload,
  UpdateSystemBuilderPayload,
  PaginatedSystemBuildersResponse,
  BuilderStepGroup,
  BuilderStepGroupQueryParams,
  CreateBuilderStepGroupPayload,
  UpdateBuilderStepGroupPayload,
  PaginatedBuilderStepGroupsResponse,
  BuilderStep,
  BuilderStepDetail,
  BuilderStepQueryParams,
  CreateBuilderStepPayload,
  UpdateBuilderStepPayload,
  PaginatedBuilderStepsResponse,
  BuilderStepCategory,
  BuilderStepCategoryDetail,
  BuilderStepCategoryQueryParams,
  CreateBuilderStepCategoriesPayload,
  UpdateBuilderStepCategoryPayload,
  PaginatedBuilderStepCategoriesResponse,
  SystemBuilderReorderPayload,
  BuilderStepProductsQueryParams,
  RawBuilderStepProductsResponse,
  Product,
  PaginatedResponse
} from '@/types';

const BUILDERS_ENDPOINT = '/api/v1/system-builder/builders/';
const BUILDER_STEP_GROUPS_ENDPOINT = '/api/v1/system-builder/builder-step-groups/';
const BUILDER_STEPS_ENDPOINT = '/api/v1/system-builder/builder-steps/';
const BUILDER_STEP_CATEGORIES_ENDPOINT = '/api/v1/system-builder/builder-step-categories/';

export const useSystemBuilderService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  // ==========================================
  // 1. BUILDERS (/api/v1/system-builder/builders/)
  // ==========================================

  /**
   * GET /api/v1/system-builder/builders/
   */
  const getBuilders = async (
    params: SystemBuilderQueryParams = {}
  ): Promise<PaginatedSystemBuildersResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const query: Record<string, number> = {};
      if (params.page !== undefined && params.page > 0) {
        query.page = params.page;
      }
      if (params.page_size !== undefined && params.page_size > 0) {
        query.page_size = params.page_size;
      }

      const data = await apiClient.request<PaginatedSystemBuildersResponse>(BUILDERS_ENDPOINT, {
        method: 'GET',
        params: Object.keys(query).length > 0 ? query : undefined
      });

      return {
        count: data?.count ?? 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve builders.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builders/{slug}/
   */
  const getBuilder = async (slug: string): Promise<SystemBuilderDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedSlug = encodeURIComponent(slug.trim());
      return await apiClient.request<SystemBuilderDetail>(`${BUILDERS_ENDPOINT}${encodedSlug}/`, {
        method: 'GET'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to retrieve builder "${slug}".`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builders/
   */
  const createBuilder = async (
    payload: CreateSystemBuilderPayload
  ): Promise<SystemBuilderDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<SystemBuilderDetail>(BUILDERS_ENDPOINT, {
        method: 'POST',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to create builder.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * PUT / PATCH /api/v1/system-builder/builders/{slug}/
   */
  const updateBuilder = async (
    slug: string,
    payload: UpdateSystemBuilderPayload,
    partial = true
  ): Promise<SystemBuilderDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedSlug = encodeURIComponent(slug.trim());
      return await apiClient.request<SystemBuilderDetail>(`${BUILDERS_ENDPOINT}${encodedSlug}/`, {
        method: partial ? 'PATCH' : 'PUT',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to update builder "${slug}".`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * DELETE /api/v1/system-builder/builders/{slug}/
   */
  const deleteBuilder = async (slug: string): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedSlug = encodeURIComponent(slug.trim());
      await apiClient.request<void>(`${BUILDERS_ENDPOINT}${encodedSlug}/`, {
        method: 'DELETE'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to delete builder "${slug}".`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // ==========================================
  // 1a. PUBLIC STOREFRONT READS (nested under a builder)
  // ==========================================

  /**
   * GET /api/v1/system-builder/builders/{slug}/steps/
   * Public: active, ordered steps of a builder. Not paginated.
   */
  const getPublicBuilderSteps = async (builderSlug: string): Promise<BuilderStep[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedSlug = encodeURIComponent(builderSlug.trim());
      const data = await apiClient.request<BuilderStep[]>(
        `${BUILDERS_ENDPOINT}${encodedSlug}/steps/`,
        { method: 'GET' }
      );
      return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to retrieve steps for builder "${builderSlug}".`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builders/{slug}/step-groups/
   * Public: the builder's active step groups in display order. Steps reference their group by id.
   */
  const getPublicBuilderStepGroups = async (builderSlug: string): Promise<BuilderStepGroup[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedSlug = encodeURIComponent(builderSlug.trim());
      const data = await apiClient.request<BuilderStepGroup[]>(`${BUILDERS_ENDPOINT}${encodedSlug}/step-groups/`, {
        method: 'GET'
      });
      return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to retrieve step groups for builder "${builderSlug}".`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builders/{builder_slug}/steps/{step_slug}/products/
   * Public: storefront-visible, purchasable products eligible for a
   * builder step, resolved by the backend from the step's mapped
   * categories. Reuses useProductService's mapProductResponse since the
   * backend returns the same ProductListSerializer rows as /products/.
   */
  const getStepProducts = async (
    builderSlug: string,
    stepSlug: string,
    params: BuilderStepProductsQueryParams = {}
  ): Promise<PaginatedResponse<Product>> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const query: Record<string, string | number> = {};
      if (params.page !== undefined && params.page > 0) {
        query.page = params.page;
      }
      if (params.page_size !== undefined && params.page_size > 0) {
        query.page_size = params.page_size;
      }
      if (params.search !== undefined && params.search.trim() !== '') {
        query.search = params.search.trim();
      }
      if (params.ordering) {
        query.ordering = params.ordering;
      }

      const encodedBuilderSlug = encodeURIComponent(builderSlug.trim());
      const encodedStepSlug = encodeURIComponent(stepSlug.trim());
      const data = await apiClient.request<RawBuilderStepProductsResponse>(
        `${BUILDERS_ENDPOINT}${encodedBuilderSlug}/steps/${encodedStepSlug}/products/`,
        {
          method: 'GET',
          params: Object.keys(query).length > 0 ? query : undefined
        }
      );

      const results: Product[] = Array.isArray(data?.results)
        ? data.results.map(mapProductResponse)
        : [];
      const count = data?.count ?? 0;
      const pageSize = params.page_size && params.page_size > 0 ? params.page_size : 10;

      return {
        results,
        count,
        page: params.page && params.page > 0 ? params.page : 1,
        pages: data?.total_pages ?? Math.ceil(count / pageSize) ?? 1,
        next: data?.next ?? null,
        previous: data?.previous ?? null
      };
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to retrieve eligible products for step "${stepSlug}".`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // ==========================================
  // 2a. BUILDER STEP GROUPS (/api/v1/system-builder/builder-step-groups/)
  // ==========================================

  /**
   * GET /api/v1/system-builder/builder-step-groups/[?builder={id}]
   * Groups are few, so they are fetched in one page, in display order; omit builderId for every builder's groups.
   */
  const getBuilderStepGroups = async (builderId?: number): Promise<BuilderStepGroup[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<PaginatedBuilderStepGroupsResponse>(BUILDER_STEP_GROUPS_ENDPOINT, {
        method: 'GET',
        params: builderId !== undefined ? { builder: builderId, page_size: 1000 } : { page_size: 1000 }
      });
      return Array.isArray(data?.results) ? data.results : [];
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve step groups.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builder-step-groups/?page=&page_size=&builder=&is_active=
   * One page of groups, for the Step Groups admin list.
   */
  const getBuilderStepGroupsPage = async (
    params: BuilderStepGroupQueryParams = {}
  ): Promise<PaginatedBuilderStepGroupsResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const query: Record<string, number | boolean> = {};
      if (params.page !== undefined && params.page > 0) query.page = params.page;
      if (params.page_size !== undefined && params.page_size > 0) query.page_size = params.page_size;
      if (params.builder !== undefined && params.builder !== null) query.builder = params.builder;
      if (params.is_active !== undefined) query.is_active = params.is_active;

      const data = await apiClient.request<PaginatedBuilderStepGroupsResponse>(BUILDER_STEP_GROUPS_ENDPOINT, {
        method: 'GET',
        params: Object.keys(query).length > 0 ? query : undefined
      });
      return {
        count: data?.count ?? 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve step groups.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builder-step-groups/{id}/
   */
  const getBuilderStepGroup = async (id: number | string): Promise<BuilderStepGroup> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepGroup>(`${BUILDER_STEP_GROUPS_ENDPOINT}${encodeURIComponent(String(id))}/`, {
        method: 'GET'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to retrieve step group #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builder-step-groups/
   */
  const createBuilderStepGroup = async (payload: CreateBuilderStepGroupPayload): Promise<BuilderStepGroup> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepGroup>(BUILDER_STEP_GROUPS_ENDPOINT, {
        method: 'POST',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to create step group.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * PATCH /api/v1/system-builder/builder-step-groups/{id}/
   */
  const updateBuilderStepGroup = async (
    id: number,
    payload: UpdateBuilderStepGroupPayload
  ): Promise<BuilderStepGroup> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepGroup>(`${BUILDER_STEP_GROUPS_ENDPOINT}${encodeURIComponent(String(id))}/`, {
        method: 'PATCH',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to update step group #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * DELETE /api/v1/system-builder/builder-step-groups/{id}/
   * The backend moves the group's steps to "no group"; it never deletes them.
   */
  const deleteBuilderStepGroup = async (id: number): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      await apiClient.request<void>(`${BUILDER_STEP_GROUPS_ENDPOINT}${encodeURIComponent(String(id))}/`, {
        method: 'DELETE'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to delete step group #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // ==========================================
  // 2. BUILDER STEPS (/api/v1/system-builder/builder-steps/)
  // ==========================================

  /**
   * GET /api/v1/system-builder/builder-steps/
   */
  const getBuilderSteps = async (
    params: BuilderStepQueryParams = {}
  ): Promise<PaginatedBuilderStepsResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const query: Record<string, number | boolean> = {};
      if (params.page !== undefined && params.page > 0) {
        query.page = params.page;
      }
      if (params.page_size !== undefined && params.page_size > 0) {
        query.page_size = params.page_size;
      }
      if (params.builder !== undefined && params.builder !== null) {
        query.builder = params.builder;
      }
      if (params.is_active !== undefined) {
        query.is_active = params.is_active;
      }

      const data = await apiClient.request<PaginatedBuilderStepsResponse>(
        BUILDER_STEPS_ENDPOINT,
        {
          method: 'GET',
          params: Object.keys(query).length > 0 ? query : undefined
        }
      );

      return {
        count: data?.count ?? 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve builder steps.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builder-steps/{id}/
   */
  const getBuilderStep = async (id: number | string): Promise<BuilderStepDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      return await apiClient.request<BuilderStepDetail>(`${BUILDER_STEPS_ENDPOINT}${encodedId}/`, {
        method: 'GET'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to retrieve builder step #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builder-steps/
   */
  const createBuilderStep = async (
    payload: CreateBuilderStepPayload
  ): Promise<BuilderStepDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepDetail>(BUILDER_STEPS_ENDPOINT, {
        method: 'POST',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to create builder step.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * PUT / PATCH /api/v1/system-builder/builder-steps/{id}/
   */
  const updateBuilderStep = async (
    id: number | string,
    payload: UpdateBuilderStepPayload,
    partial = true
  ): Promise<BuilderStepDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      return await apiClient.request<BuilderStepDetail>(`${BUILDER_STEPS_ENDPOINT}${encodedId}/`, {
        method: partial ? 'PATCH' : 'PUT',
        body: payload
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to update builder step #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * DELETE /api/v1/system-builder/builder-steps/{id}/
   */
  const deleteBuilderStep = async (id: number | string): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      await apiClient.request<void>(`${BUILDER_STEPS_ENDPOINT}${encodedId}/`, {
        method: 'DELETE'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to delete builder step #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builder-steps/{id}/reorder/
   */
  const reorderBuilderStep = async (
    id: number | string,
    payload: SystemBuilderReorderPayload
  ): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      await apiClient.request<void>(
        `${BUILDER_STEPS_ENDPOINT}${encodedId}/reorder/`,
        {
          method: 'POST',
          body: payload
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, `Failed to reorder builder step #${id}.`);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // ==========================================
  // 3. BUILDER STEP CATEGORIES (/api/v1/system-builder/builder-step-categories/)
  // ==========================================

  /**
   * GET /api/v1/system-builder/builder-step-categories/
   */
  const getBuilderStepCategories = async (
    params: BuilderStepCategoryQueryParams = {}
  ): Promise<PaginatedBuilderStepCategoriesResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const query: Record<string, number | boolean> = {};
      if (params.page !== undefined && params.page > 0) {
        query.page = params.page;
      }
      if (params.page_size !== undefined && params.page_size > 0) {
        query.page_size = params.page_size;
      }
      if (params.builder_step !== undefined && params.builder_step !== null) {
        query.builder_step = params.builder_step;
      }
      if (params.is_active !== undefined) {
        query.is_active = params.is_active;
      }

      const data = await apiClient.request<PaginatedBuilderStepCategoriesResponse>(
        BUILDER_STEP_CATEGORIES_ENDPOINT,
        {
          method: 'GET',
          params: Object.keys(query).length > 0 ? query : undefined
        }
      );

      return {
        count: data?.count ?? 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve builder step categories.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * GET /api/v1/system-builder/builder-step-categories/{id}/
   */
  const getBuilderStepCategory = async (
    id: number | string
  ): Promise<BuilderStepCategoryDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      return await apiClient.request<BuilderStepCategoryDetail>(
        `${BUILDER_STEP_CATEGORIES_ENDPOINT}${encodedId}/`,
        {
          method: 'GET'
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to retrieve builder step category #${id}.`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builder-step-categories/
   * Maps one or more product categories to a builder step in a single
   * request (shared `builder_step`/`include_descendants`). The backend
   * creates the mappings atomically and returns the created rows in the
   * order given.
   */
  const createBuilderStepCategories = async (
    payload: CreateBuilderStepCategoriesPayload
  ): Promise<BuilderStepCategoryDetail[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepCategoryDetail[]>(
        BUILDER_STEP_CATEGORIES_ENDPOINT,
        {
          method: 'POST',
          body: payload
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to create builder step categories.');
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * PUT / PATCH /api/v1/system-builder/builder-step-categories/{id}/
   */
  const updateBuilderStepCategory = async (
    id: number | string,
    payload: UpdateBuilderStepCategoryPayload,
    partial = true
  ): Promise<BuilderStepCategoryDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      return await apiClient.request<BuilderStepCategoryDetail>(
        `${BUILDER_STEP_CATEGORIES_ENDPOINT}${encodedId}/`,
        {
          method: partial ? 'PATCH' : 'PUT',
          body: payload
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to update builder step category #${id}.`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * DELETE /api/v1/system-builder/builder-step-categories/{id}/
   */
  const deleteBuilderStepCategory = async (id: number | string): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      await apiClient.request<void>(`${BUILDER_STEP_CATEGORIES_ENDPOINT}${encodedId}/`, {
        method: 'DELETE'
      });
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to delete builder step category #${id}.`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * POST /api/v1/system-builder/builder-step-categories/{id}/reorder/
   */
  const reorderBuilderStepCategory = async (
    id: number | string,
    payload: SystemBuilderReorderPayload
  ): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      await apiClient.request<void>(
        `${BUILDER_STEP_CATEGORIES_ENDPOINT}${encodedId}/reorder/`,
        {
          method: 'POST',
          body: payload
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(
        err,
        `Failed to reorder builder step category #${id}.`
      );
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading,
    errorMsg,
    // Builders
    getBuilders,
    getBuilder,
    createBuilder,
    updateBuilder,
    deleteBuilder,
    // Public storefront reads
    getPublicBuilderSteps,
    getPublicBuilderStepGroups,
    getStepProducts,
    // Builder Step Groups
    getBuilderStepGroups,
    getBuilderStepGroupsPage,
    getBuilderStepGroup,
    createBuilderStepGroup,
    updateBuilderStepGroup,
    deleteBuilderStepGroup,
    // Builder Steps
    getBuilderSteps,
    getBuilderStep,
    createBuilderStep,
    updateBuilderStep,
    deleteBuilderStep,
    reorderBuilderStep,
    // Builder Step Categories
    getBuilderStepCategories,
    getBuilderStepCategory,
    createBuilderStepCategories,
    updateBuilderStepCategory,
    deleteBuilderStepCategory,
    reorderBuilderStepCategory
  };
};
