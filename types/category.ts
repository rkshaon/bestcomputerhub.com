// File: /types/category.ts
import type { PaginatedResponse } from './api';

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  short_description?: string;
  short_description_title?: string | null;
  description?: string;
  parentCategoryId?: string;
  /** Parent category id on flat lists such as GET /api/v1/brands/{id}/categories/. */
  parent?: number | string | null;
  subCategories?: string[];
  order?: number;
  display_order?: number;
  children?: Category[];
  has_children?: boolean;
  show_in_menu?: boolean;
  is_menu?: boolean;
  is_featured?: boolean;
  featured_display_order?: number;
  featured_icon?: string | null;
}

export interface RootCategory {
  id: string | number;
  slug: string;
  name: string;
  has_children: boolean;
}

export interface CategoryFilters {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
  parent?: string;
  is_parent?: boolean;
  is_menu?: boolean;
  menu?: string;
  no_subcategory?: boolean;
  no_product?: boolean;
  no_blog_post?: boolean;
  no_supplier?: boolean;
}

export interface CategorySummaryResponse {
  total_categories: number;
  root_categories: number;
  sub_categories: number;
  menu_categories?: number;
  sub_menu_categories?: number;
}

export type PaginatedCategoriesResponse = PaginatedResponse<Category>;

export interface CategoryImportResponse {
  success: boolean;
  created: number;
  errors: string[];
}

export interface BulkMenuUpdateRequest {
  ids: (string | number)[];
  show_in_menu: boolean;
}

export interface BulkMenuUpdateResponse {
  updated_count: number;
  show_in_menu: boolean;
}

export interface CategoryPathItem {
  id: number | string;
  slug: string;
  name: string;
}

export interface CategoryPathResponse {
  path: CategoryPathItem[];
}

export interface CategoryPriceRange {
  category_id: number | string;
  min_price: number | null;
  max_price: number | null;
}

export interface CategoryCounts {
  id: string;
  product_count: number;
  subcategory_count: number;
}

export interface FeaturedCategory {
  id: number | string;
  name: string;
  slug: string;
  featured_icon?: string | null;
  icon?: string;
  image?: string;
  route?: string;
  description?: string;
  short_description?: string;
  short_description_title?: string | null;
  is_featured?: boolean;
  featured_display_order?: number;
  display_order?: number;
  itemCount?: number;
}

export interface FeaturedCategoriesReorderRequest {
  category_ids: (number | string)[];
}

export interface FeaturedCategoriesReorderResponse {
  success?: boolean;
  message?: string;
  category_ids?: (number | string)[];
}
