// File: /types/system-builder.ts

// ==========================================
// 1. Builders (/api/v1/system-builder/builders/)
// ==========================================

export interface SystemBuilder {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SystemBuilderDetail extends SystemBuilder {
  created_at: string;
  updated_at: string;
}

export interface SystemBuilderQueryParams {
  page?: number;
  page_size?: number;
}

export interface CreateSystemBuilderPayload {
  name: string;
  slug?: string;
  description?: string | null;
}

export interface UpdateSystemBuilderPayload extends Partial<CreateSystemBuilderPayload> {
  is_active?: boolean;
}

export interface PaginatedSystemBuildersResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: SystemBuilder[];
}

// ==========================================
// 2a. Builder Step Groups (/api/v1/system-builder/builder-step-groups/)
// ==========================================

/** An ordered heading a builder's steps are shown under (e.g. "Core Components"). */
export interface BuilderStepGroup {
  id: number;
  builder: number;
  name: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BuilderStepGroupQueryParams {
  page?: number;
  page_size?: number;
  builder?: number;
  is_active?: boolean;
}

export interface CreateBuilderStepGroupPayload {
  builder: number;
  name: string;
  display_order?: number;
}

export interface UpdateBuilderStepGroupPayload {
  name?: string;
  display_order?: number;
  is_active?: boolean;
}

export interface PaginatedBuilderStepGroupsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: BuilderStepGroup[];
}

// ==========================================
// 2. Builder Steps (/api/v1/system-builder/builder-steps/)
// ==========================================

export interface BuilderStep {
  id: number;
  builder: number;
  /** Step group id of the same builder; null when the step is ungrouped. */
  group: number | null;
  name: string;
  slug: string;
  description?: string | null;
  display_order: number;
  is_required: boolean;
  minimum_quantity: number;
  maximum_quantity: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BuilderStepDetail extends BuilderStep {
  created_at: string;
  updated_at: string;
}

export interface BuilderStepQueryParams {
  page?: number;
  page_size?: number;
  builder?: number;
  is_active?: boolean;
}

export interface CreateBuilderStepPayload {
  builder: number;
  group?: number | null;
  name: string;
  slug?: string;
  description?: string | null;
  display_order?: number;
  is_required?: boolean;
  minimum_quantity?: number;
  maximum_quantity?: number;
}

export interface UpdateBuilderStepPayload
  extends Partial<Omit<CreateBuilderStepPayload, 'builder'>> {
  is_active?: boolean;
}

export interface PaginatedBuilderStepsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: BuilderStep[];
}

// ==========================================
// 3. Builder Step Categories (/api/v1/system-builder/builder-step-categories/)
// ==========================================

export interface BuilderStepCategorySummary {
  id: number;
  name: string;
  slug: string;
}

export interface BuilderStepCategory {
  id: number;
  builder_step: number;
  category: BuilderStepCategorySummary;
  include_descendants: boolean;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BuilderStepCategoryDetail extends BuilderStepCategory {
  created_at: string;
  updated_at: string;
}

export interface BuilderStepCategoryQueryParams {
  page?: number;
  page_size?: number;
  builder_step?: number;
  is_active?: boolean;
}

export interface CreateBuilderStepCategoriesPayload {
  builder_step: number;
  categories: number[];
  include_descendants?: boolean;
}

export interface UpdateBuilderStepCategoryPayload {
  category?: number;
  include_descendants?: boolean;
  display_order?: number;
  is_active?: boolean;
}

export interface PaginatedBuilderStepCategoriesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: BuilderStepCategory[];
}

// ==========================================
// 4. Reorder Contracts
// ==========================================

export interface SystemBuilderReorderPayload {
  display_order: number;
}

// ==========================================
// 5. Public Storefront Contracts
// ==========================================

export type BuilderStepProductsOrdering =
  | 'price_low'
  | 'price_high'
  | 'popularity'
  | 'rating'
  | 'latest'
  | 'name_asc'
  | 'name_desc';

/**
 * GET /api/v1/system-builder/builders/{builder_slug}/steps/{step_slug}/products/
 * query params. The backend resolves the step's mapped categories itself;
 * only generic listing controls are exposed here.
 */
export interface BuilderStepProductsQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: BuilderStepProductsOrdering;
}

/**
 * Raw DRF envelope for GET .../steps/{step_slug}/products/, before each
 * result row is mapped through useProductService's mapProductResponse
 * (the backend returns plain ProductListSerializer rows, not Product).
 */
export interface RawBuilderStepProductsResponse {
  count: number;
  total_pages?: number;
  current_page?: number;
  next: string | null;
  previous: string | null;
  results: unknown[];
}
