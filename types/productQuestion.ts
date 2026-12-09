// File: /types/productQuestion.ts

/** Backend `ProductQuestionStatus`. Only `PUBLISHED` questions are public. */
export type ProductQuestionStatus = 'PENDING' | 'PUBLISHED' | 'HIDDEN';

export const PRODUCT_QUESTION_STATUS = {
  PENDING: 'PENDING',
  PUBLISHED: 'PUBLISHED',
  HIDDEN: 'HIDDEN'
} as const satisfies Record<ProductQuestionStatus, ProductQuestionStatus>;

/** `CUSTOMER`: asked on the storefront. `STAFF`: an FAQ written by staff. */
export type ProductQuestionSource = 'CUSTOMER' | 'STAFF';

/**
 * One item of `GET /api/v1/products/{id}/questions/`: published questions, plus the
 * signed-in asker's own `PENDING` ones. Never carries account or contact details.
 */
export interface ProductQuestion {
  id: number;
  question: string;
  answer: string;
  asker_name: string;
  source: ProductQuestionSource;
  status: ProductQuestionStatus;
  created_at: string;
  answered_at: string | null;
}

export interface PaginatedProductQuestionsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ProductQuestion[];
}

/**
 * `POST /api/v1/products/{id}/questions/`. A signed-in user sends `question` only;
 * a guest also sends `name` and an `email` or a `phone` (at least one).
 */
export interface AskProductQuestionPayload {
  question: string;
  name?: string;
  email?: string;
  phone?: string;
}

// ── Admin (`product_question_api.view/add/change/delete_productquestion`) ──

export interface AdminProductQuestionProduct {
  id: number;
  name: string;
  slug: string;
}

export interface AdminProductQuestionUser {
  id: number;
  full_name: string;
  email: string | null;
  username: string | null;
}

/** One row of `GET /api/v1/product-questions/`, including the asker's contact details. */
export interface AdminProductQuestion {
  id: number;
  product: AdminProductQuestionProduct;
  question: string;
  answer: string;
  status: ProductQuestionStatus;
  source: ProductQuestionSource;
  display_order: number;
  asker_name: string;
  asked_by: AdminProductQuestionUser | null;
  contact_email: string;
  contact_phone: string;
  answered_by: { id: number; full_name: string } | null;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProductQuestionQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: ProductQuestionStatus;
  source?: ProductQuestionSource;
  product?: number;
}

export interface PaginatedAdminProductQuestionsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminProductQuestion[];
}

/** `POST /api/v1/product-questions/`: a staff FAQ, published at once. */
export interface CreateStaffProductQuestionPayload {
  product: number;
  question: string;
  answer: string;
  display_order?: number;
}

/** `PATCH /api/v1/product-questions/{id}/`. A published question's answer cannot be cleared. */
export interface UpdateProductQuestionPayload {
  question?: string;
  answer?: string;
  display_order?: number;
}
