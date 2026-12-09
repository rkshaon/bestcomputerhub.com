// File: /composables/useProductQuestionService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  ProductQuestion,
  PaginatedProductQuestionsResponse,
  AskProductQuestionPayload,
  AdminProductQuestion,
  AdminProductQuestionQueryParams,
  PaginatedAdminProductQuestionsResponse,
  CreateStaffProductQuestionPayload,
  UpdateProductQuestionPayload
} from '@/types';

const ADMIN_ENDPOINT = '/api/v1/product-questions/';
const productQuestionsEndpoint = (productId: number | string) => `/api/v1/products/${productId}/questions/`;

type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

const normalizePage = <T>(data: Partial<Paginated<T>> | null | undefined): Paginated<T> => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

/**
 * Product questions and answers.
 *
 * Storefront: anyone reads published questions; the list is sent with credentials
 * when a session exists so the signed-in asker also gets their own pending ones.
 * Anyone may ask — a guest sends a name and an email or a phone, and the backend
 * links or creates their account. Asking is rate-limited (HTTP 429).
 *
 * Admin: `product_question_api.view_productquestion` to read, `add_…` to create a
 * published FAQ, `change_…` to edit, answer, publish or hide, `delete_…` to delete.
 */
export const useProductQuestionService = () => {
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

  // ── Storefront ────────────────────────────────────────────────────────

  const getProductQuestions = (
    productId: number | string,
    params: { page?: number; page_size?: number } = {}
  ): Promise<PaginatedProductQuestionsResponse> =>
    run('Failed to load questions.', async () =>
      normalizePage<ProductQuestion>(
        await apiClient.request<Partial<PaginatedProductQuestionsResponse>>(productQuestionsEndpoint(productId), {
          method: 'GET',
          params: { ...params }
        })
      )
    );

  const askProductQuestion = (
    productId: number | string,
    payload: AskProductQuestionPayload
  ): Promise<ProductQuestion> =>
    run('Failed to send your question.', () =>
      apiClient.request<ProductQuestion>(productQuestionsEndpoint(productId), {
        method: 'POST',
        body: payload
      })
    );

  // ── Admin ─────────────────────────────────────────────────────────────

  const getAdminQuestionsPage = (
    params: AdminProductQuestionQueryParams = {}
  ): Promise<PaginatedAdminProductQuestionsResponse> =>
    run('Failed to load questions.', async () => {
      const query: Record<string, string | number> = {};
      for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '') continue;
        query[key] = typeof value === 'string' ? value.trim() : value;
      }
      return normalizePage<AdminProductQuestion>(
        await apiClient.request<Partial<PaginatedAdminProductQuestionsResponse>>(ADMIN_ENDPOINT, {
          method: 'GET',
          params: query
        })
      );
    });

  const getAdminQuestion = (id: number): Promise<AdminProductQuestion> =>
    run('Failed to load question.', () =>
      apiClient.request<AdminProductQuestion>(`${ADMIN_ENDPOINT}${id}/`, { method: 'GET' })
    );

  const createStaffQuestion = (payload: CreateStaffProductQuestionPayload): Promise<AdminProductQuestion> =>
    run('Failed to create FAQ.', () =>
      apiClient.request<AdminProductQuestion>(ADMIN_ENDPOINT, { method: 'POST', body: payload })
    );

  const updateQuestion = (id: number, payload: UpdateProductQuestionPayload): Promise<AdminProductQuestion> =>
    run('Failed to update question.', () =>
      apiClient.request<AdminProductQuestion>(`${ADMIN_ENDPOINT}${id}/`, { method: 'PATCH', body: payload })
    );

  const answerQuestion = (id: number, answer: string): Promise<AdminProductQuestion> =>
    run('Failed to save the answer.', () =>
      apiClient.request<AdminProductQuestion>(`${ADMIN_ENDPOINT}${id}/answer/`, {
        method: 'POST',
        body: { answer }
      })
    );

  const publishQuestion = (id: number): Promise<AdminProductQuestion> =>
    run('Failed to publish question.', () =>
      apiClient.request<AdminProductQuestion>(`${ADMIN_ENDPOINT}${id}/publish/`, { method: 'POST' })
    );

  const hideQuestion = (id: number): Promise<AdminProductQuestion> =>
    run('Failed to hide question.', () =>
      apiClient.request<AdminProductQuestion>(`${ADMIN_ENDPOINT}${id}/hide/`, { method: 'POST' })
    );

  const deleteQuestion = (id: number): Promise<void> =>
    run('Failed to delete question.', async () => {
      await apiClient.request(`${ADMIN_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  return {
    isLoading,
    errorMsg,
    getProductQuestions,
    askProductQuestion,
    getAdminQuestionsPage,
    getAdminQuestion,
    createStaffQuestion,
    updateQuestion,
    answerQuestion,
    publishQuestion,
    hideQuestion,
    deleteQuestion
  };
};
