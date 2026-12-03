// File: /composables/useSystemBuilderService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  SystemBuilder,
  SystemBuilderDetail,
  SystemBuilderQueryParams,
  CreateSystemBuilderPayload,
  UpdateSystemBuilderPayload,
  PaginatedSystemBuildersResponse,
  BuilderStep,
  BuilderStepDetail,
  BuilderStepQueryParams,
  CreateBuilderStepPayload,
  UpdateBuilderStepPayload,
  PaginatedBuilderStepsResponse,
  BuilderStepCategory,
  BuilderStepCategoryDetail,
  BuilderStepCategoryQueryParams,
  CreateBuilderStepCategoryPayload,
  UpdateBuilderStepCategoryPayload,
  PaginatedBuilderStepCategoriesResponse,
  SystemBuilderReorderPayload,
  SystemBuilderReorderResponse
} from '@/types';

const BUILDERS_ENDPOINT = '/api/v1/system-builder/builders/';
const BUILDER_STEPS_ENDPOINT = '/api/v1/system-builder/builder-steps/';
const BUILDER_STEP_CATEGORIES_ENDPOINT = '/api/v1/system-builder/builder-step-categories/';

interface DrfPaginatedPayload<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results?: T[];
  page?: number;
  pages?: number;
}

export const useSystemBuilderService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  const normalizePaginatedResponse = <T>(
    response: DrfPaginatedPayload<T> | null | undefined,
    requestedPage = 1,
    requestedPageSize?: number
  ) => {
    const results = Array.isArray(response?.results) ? response.results : [];
    const count = typeof response?.count === 'number' ? response.count : results.length;
    const page = typeof response?.page === 'number' ? response.page : requestedPage;
    const effectivePageSize =
      requestedPageSize && requestedPageSize > 0
        ? requestedPageSize
        : results.length > 0
          ? results.length
          : 10;
    const pages =
      typeof response?.pages === 'number'
        ? response.pages
        : Math.max(1, Math.ceil(count / effectivePageSize));

    return {
      results,
      count,
      page,
      pages,
      next: response?.next ?? null,
      previous: response?.previous ?? null
    };
  };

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

      const data = await apiClient.request<DrfPaginatedPayload<SystemBuilder>>(BUILDERS_ENDPOINT, {
        method: 'GET',
        params: Object.keys(query).length > 0 ? query : undefined
      });

      return normalizePaginatedResponse<SystemBuilder>(
        data,
        params.page && params.page > 0 ? params.page : 1,
        params.page_size
      );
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

      const data = await apiClient.request<DrfPaginatedPayload<BuilderStep>>(
        BUILDER_STEPS_ENDPOINT,
        {
          method: 'GET',
          params: Object.keys(query).length > 0 ? query : undefined
        }
      );

      return normalizePaginatedResponse<BuilderStep>(
        data,
        params.page && params.page > 0 ? params.page : 1,
        params.page_size
      );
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
  ): Promise<SystemBuilderReorderResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      const response = await apiClient.request<SystemBuilderReorderResponse | null | undefined>(
        `${BUILDER_STEPS_ENDPOINT}${encodedId}/reorder/`,
        {
          method: 'POST',
          body: payload
        }
      );
      return response || { id: Number(id), display_order: payload.display_order };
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

      const data = await apiClient.request<DrfPaginatedPayload<BuilderStepCategory>>(
        BUILDER_STEP_CATEGORIES_ENDPOINT,
        {
          method: 'GET',
          params: Object.keys(query).length > 0 ? query : undefined
        }
      );

      return normalizePaginatedResponse<BuilderStepCategory>(
        data,
        params.page && params.page > 0 ? params.page : 1,
        params.page_size
      );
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
   */
  const createBuilderStepCategory = async (
    payload: CreateBuilderStepCategoryPayload
  ): Promise<BuilderStepCategoryDetail> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      return await apiClient.request<BuilderStepCategoryDetail>(
        BUILDER_STEP_CATEGORIES_ENDPOINT,
        {
          method: 'POST',
          body: payload
        }
      );
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, 'Failed to create builder step category.');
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
  ): Promise<SystemBuilderReorderResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const encodedId = encodeURIComponent(String(id));
      const response = await apiClient.request<SystemBuilderReorderResponse | null | undefined>(
        `${BUILDER_STEP_CATEGORIES_ENDPOINT}${encodedId}/reorder/`,
        {
          method: 'POST',
          body: payload
        }
      );
      return response || { id: Number(id), display_order: payload.display_order };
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
    createBuilderStepCategory,
    updateBuilderStepCategory,
    deleteBuilderStepCategory,
    reorderBuilderStepCategory
  };
};
