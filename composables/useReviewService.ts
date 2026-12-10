// File: /composables/useReviewService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  CreatedProductReview,
  ProductReviewSummary,
  ProductReviewQueryParams,
  CreateProductReviewPayload,
  PaginatedProductReviewsResponse,
  ReviewEligibility,
  AdminReview,
  AdminReviewQueryParams,
  PaginatedAdminReviewsResponse
} from '@/types';

const REVIEWS_ENDPOINT = '/api/v1/reviews/';
const productEndpoint = (productId: number | string) => `/api/v1/products/${productId}/`;

/**
 * Storefront product reviews.
 * Reading is public; the review list also returns the signed-in customer's own
 * pending review, so it is sent with credentials when a session exists.
 * Creating requires authentication and an order of the product (not cancelled or
 * returned); every new review starts as Pending. `getReviewEligibility` tells the
 * UI beforehand whether the signed-in customer may review.
 *
 * Admin moderation: `getAdminReviewsPage` / `getAdminReview` need
 * `review_api.view_review`; `approveReview` / `rejectReview` need
 * `review_api.approve_review` / `review_api.reject_review`.
 */
export const useReviewService = () => {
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

  const getProductReviews = (
    productId: number | string,
    params: ProductReviewQueryParams = {}
  ): Promise<PaginatedProductReviewsResponse> =>
    run('Failed to load reviews.', async () => {
      const data = await apiClient.request<Partial<PaginatedProductReviewsResponse>>(
        `${productEndpoint(productId)}reviews/`,
        { method: 'GET', params: { ...params } }
      );
      return {
        count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    });

  const getReviewSummary = (productId: number | string): Promise<ProductReviewSummary> =>
    run('Failed to load review summary.', async () => {
      const data = await apiClient.request<Partial<ProductReviewSummary>>(
        `${productEndpoint(productId)}review-summary/`,
        { method: 'GET', isPublic: true }
      );
      return {
        average_rating: data?.average_rating ?? null,
        total_reviews: Number(data?.total_reviews ?? 0)
      };
    });

  const getReviewEligibility = (productId: number | string): Promise<ReviewEligibility> =>
    run('Failed to check review eligibility.', async () => {
      const data = await apiClient.request<Partial<ReviewEligibility>>(
        `${productEndpoint(productId)}review-eligibility/`,
        { method: 'GET' }
      );
      return {
        can_review: data?.can_review === true,
        reason: data?.reason ?? null
      };
    });

  const createReview = (payload: CreateProductReviewPayload): Promise<CreatedProductReview> =>
    run('Failed to submit review.', () =>
      apiClient.request<CreatedProductReview>(REVIEWS_ENDPOINT, {
        method: 'POST',
        body: payload
      })
    );

  // ── Admin moderation ──────────────────────────────────────────────────

  const getAdminReviewsPage = (params: AdminReviewQueryParams = {}): Promise<PaginatedAdminReviewsResponse> =>
    run('Failed to load reviews.', async () => {
      const query: Record<string, string | number> = {};
      for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '') continue;
        query[key] = typeof value === 'string' ? value.trim() : value;
      }
      const data = await apiClient.request<Partial<PaginatedAdminReviewsResponse>>(REVIEWS_ENDPOINT, {
        method: 'GET',
        params: query
      });
      return {
        count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
        next: data?.next ?? null,
        previous: data?.previous ?? null,
        results: Array.isArray(data?.results) ? data.results : []
      };
    });

  const getAdminReview = (id: number): Promise<AdminReview> =>
    run('Failed to load review.', () =>
      apiClient.request<AdminReview>(`${REVIEWS_ENDPOINT}${id}/`, { method: 'GET' })
    );

  const approveReview = (id: number): Promise<void> =>
    run('Failed to approve review.', async () => {
      await apiClient.request(`${REVIEWS_ENDPOINT}${id}/approve/`, { method: 'POST' });
    });

  const rejectReview = (id: number): Promise<void> =>
    run('Failed to reject review.', async () => {
      await apiClient.request(`${REVIEWS_ENDPOINT}${id}/reject/`, { method: 'POST' });
    });

  return {
    isLoading,
    errorMsg,
    getProductReviews,
    getReviewSummary,
    getReviewEligibility,
    createReview,
    getAdminReviewsPage,
    getAdminReview,
    approveReview,
    rejectReview
  };
};
