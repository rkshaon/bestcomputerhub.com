// File: /types/review.ts
// Product reviews (DRF `review_api`). New reviews are moderated before they are public.

/** Backend moderation status: 1 Pending, 2 Approved, 3 Rejected. */
export type ReviewStatus = 1 | 2 | 3;

export const REVIEW_STATUS = {
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3
} as const;

/** Public review author: display name only, never contact details. */
export interface ReviewAuthor {
  id: number;
  full_name: string;
}

/** One review from `GET /api/v1/products/{id}/reviews/`. */
export interface ProductReview {
  id: number;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  status_label: string;
  is_verified_purchase: boolean;
  created_at: string;
  created_by: ReviewAuthor | null;
}

export interface PaginatedProductReviewsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ProductReview[];
}

/** `GET /api/v1/products/{id}/review-summary/` — approved, active reviews only. */
export interface ProductReviewSummary {
  average_rating: number | null;
  total_reviews: number;
}

export interface ProductReviewQueryParams {
  page?: number;
  page_size?: number;
}

export interface CreateProductReviewPayload {
  product: number;
  rating: number;
  title: string;
  body: string;
}

/** `POST /api/v1/reviews/` response fields the storefront relies on. */
export interface CreatedProductReview {
  id: number;
  status: ReviewStatus;
}

/** Why a signed-in user cannot review a product. */
export type ReviewIneligibleReason = 'NOT_PURCHASED' | 'ALREADY_REVIEWED';

/**
 * `GET /api/v1/products/{id}/review-eligibility/` (authenticated).
 * Only a customer with an order of the product (not cancelled or returned) may review it.
 */
export interface ReviewEligibility {
  can_review: boolean;
  reason: ReviewIneligibleReason | null;
}

// ── Admin moderation (`review_api.view_review`, `approve_review`, `reject_review`) ──

export interface AdminReviewProduct {
  id: number;
  name: string;
  slug: string;
}

/** Reviewer on the admin list: includes contact details (admin-only endpoint). */
export interface AdminReviewAuthor {
  id: number;
  full_name: string;
  email: string;
  username: string | null;
}

/** One row of `GET /api/v1/reviews/` (and `GET /api/v1/reviews/{id}/`). */
export interface AdminReview extends Omit<ProductReview, 'created_by'> {
  product: AdminReviewProduct;
  created_by: AdminReviewAuthor | null;
  approved_at: string | null;
  approved_by: ReviewAuthor | null;
  updated_at: string;
}

export interface AdminReviewQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: ReviewStatus;
  rating?: number;
  product?: number;
}

export interface PaginatedAdminReviewsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminReview[];
}
