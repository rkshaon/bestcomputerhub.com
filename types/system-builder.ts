// File: /types/system-builder.ts
import type { PaginatedResponse } from './api';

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
  slug: string;
  description?: string | null;
  is_active: boolean;
}

export type UpdateSystemBuilderPayload = Partial<CreateSystemBuilderPayload>;

export type PaginatedSystemBuildersResponse = PaginatedResponse<SystemBuilder>;

// ==========================================
// 2. Builder Steps (/api/v1/system-builder/builder-steps/)
// ==========================================

export interface BuilderStep {
  id: number;
  builder: number;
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
  name: string;
  slug: string;
  description?: string | null;
  display_order: number;
  is_required: boolean;
  minimum_quantity: number;
  maximum_quantity: number;
  is_active: boolean;
}

export type UpdateBuilderStepPayload = Partial<Omit<CreateBuilderStepPayload, 'builder'>>;

export type PaginatedBuilderStepsResponse = PaginatedResponse<BuilderStep>;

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

export interface CreateBuilderStepCategoryPayload {
  builder_step: number;
  category: number;
  include_descendants: boolean;
  display_order: number;
}

export type UpdateBuilderStepCategoryPayload = Partial<Omit<CreateBuilderStepCategoryPayload, 'builder_step'>>;

export type PaginatedBuilderStepCategoriesResponse = PaginatedResponse<BuilderStepCategory>;

// ==========================================
// 4. Reorder Contracts
// ==========================================

export interface SystemBuilderReorderPayload {
  display_order: number;
}

export interface SystemBuilderReorderResponse {
  detail?: string;
  message?: string;
  id?: number;
  display_order?: number;
}
