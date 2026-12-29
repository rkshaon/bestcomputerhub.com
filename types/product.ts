// File: /types/product.ts
import type { AttributeSelections, ProductAttribute } from './attribute';
import type { ProductCampaign } from './campaign';

export interface ProductImageProductRef {
  id: string | number;
  name: string;
  slug?: string;
}

export interface ProductImage {
  id?: string | number;
  product?: ProductImageProductRef | string | number | null;
  image?: string;
  /** 400px / 800px WebP copies (only when the original is larger). */
  image_small?: string | null;
  image_medium?: string | null;
  alt_text?: string;
  is_default?: boolean;
  display_order?: number;
  width?: number;
  height?: number;
  created_at?: string;
}

export interface CategoryOrigin {
  id?: string | number;
  slug?: string;
  name?: string;
  parent?: any;
}

export interface ProductCategoryRef {
  id: number | string;
  name: string;
  slug: string;
}

export interface ProductBrandRef {
  id: number | string;
  name: string;
  slug: string;
}

export interface ProductOriginRef {
  id: number | string;
  slug: string;
  name: string;
  parent?: string | null;
}

export interface ProductPriceHistoryItem {
  id?: number;
  price: string | number;
  changed_at: string;
  changed_by?: string | number | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  legacy_id?: number | string | null;
  description: string;
  short_description?: string;
  /** The price a customer pays: the effective price (the regular price unless a discount applies now). */
  price: number;
  /** The regular price. Admin editors read and write this one. */
  current_selling_price?: number;
  /** The regular price while a discount applies (struck through next to `price`); otherwise unset. */
  originalPrice?: number;
  /** Price after any discount that applies now, from the API. */
  effective_price?: number;
  /** Saving as a whole percent, rounded down; null when no discount applies. */
  discount_percent?: number | null;
  /** When the applying discount ends; null for a permanent one or none. */
  discount_ends_at?: string | null;
  is_on_sale?: boolean;
  /** The live sales campaign whose price applies now; null otherwise. */
  campaign?: ProductCampaign | null;
  /** A scheduled campaign the product is in; staff with view_campaign only. */
  scheduled_campaign?: ProductCampaign | null;
  /** Raw discount settings, returned only to users who can set discounts. */
  discount_type?: ProductDiscountType | null;
  discount_value?: string | null;
  discount_starts_at?: string | null;
  category: string;
  subCategory?: string;
  brand: string | ProductBrandRef;
  brandObj?: ProductBrandRef | null;
  images: string[];
  default_image?: ProductImage | string | null;
  origin?: ProductOriginRef | CategoryOrigin | null;
  categories?: (ProductCategoryRef | number | any)[];
  average_rating?: number;
  rating: number;
  total_reviews?: number;
  reviewCount: number;
  in_cart?: boolean;
  is_active?: boolean;
  is_out_of_stock: boolean;
  is_upcoming: boolean;
  /** Short free text such as "1 Year"; empty when the product has none. */
  warranty?: string;
  specifications: string | Record<string, any>;
  /** Structured attributes grouped per attribute (product detail only). */
  attributes?: ProductAttribute[];
  features: string[];
  isNew?: boolean;
  isFeatured?: boolean;
  onSale?: boolean;
  sku: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  created_by?: number | string | null;
  updated_by?: number | string | null;
}

export type ProductDiscountType = 'FLAT' | 'PERCENTAGE';

/** Body of `PUT /api/v1/products/{id}/discount/`; give both dates (scheduled) or neither (permanent). */
export interface ProductDiscountPayload {
  discount_type: ProductDiscountType;
  discount_value: number | string;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface ProductBulkDiscountItem {
  id: number;
  name: string;
}

export interface ProductBulkDiscountBlockedItem extends ProductBulkDiscountItem {
  reason: 'UPCOMING' | 'OUT_OF_STOCK' | 'AMOUNT_NOT_BELOW_PRICE' | 'NO_EFFECT' | string;
  message: string;
}

export interface ProductBulkDiscountResult {
  dry_run: boolean;
  to_change: ProductBulkDiscountItem[];
  blocked: ProductBulkDiscountBlockedItem[];
  updated: number;
}

export interface ProductBulkDiscountRemoveResult {
  dry_run: boolean;
  to_change: ProductBulkDiscountItem[];
  unchanged: ProductBulkDiscountItem[];
  updated: number;
}

export interface CreateProductPayload {
  name: string;
  categories: number[];
  current_selling_price: number;
  description?: string;
  short_description?: string;
  specifications?: string | Record<string, any>;
  /** Replaces the product's attribute values. */
  attribute_value_ids?: number[];
  is_out_of_stock?: boolean;
  is_upcoming?: boolean;
  brand?: number | null;
  /** Max 100 characters; an empty string clears it. */
  warranty?: string;
}

export interface UpdateProductPayload {
  name?: string;
  categories?: number[];
  current_selling_price?: number;
  description?: string;
  short_description?: string;
  specifications?: string | Record<string, any>;
  /** Replaces the product's attribute values; omit to leave them unchanged. */
  attribute_value_ids?: number[];
  is_out_of_stock?: boolean;
  is_upcoming?: boolean;
  brand?: number | null;
  /** Max 100 characters; an empty string clears it. */
  warranty?: string;
}

export interface ProductFilters {
  page?: number;
  page_size?: number;
  category?: string | number;
  categories?: string | number | (string | number)[];
  query?: string;
  search?: string;
  brand?: string | number;
  brands?: string | number;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  ordering?: string;
  isFeatured?: boolean;
  isNew?: boolean;
  onSale?: boolean;
  is_zero?: boolean;
  is_out_of_stock?: boolean;
  is_upcoming?: boolean;
  /** `false` lists products with no active image / no category. */
  has_image?: boolean;
  has_category?: boolean;
  has_warranty?: boolean;
  /** `true` lists products with a discount applying now, `false` those without. */
  on_sale?: boolean;
  /** A live campaign's slug: lists only the products it discounts right now. */
  campaign?: string;
  /** Attribute filters, sent as `attr_<attribute-slug>=<value-slug>,…`. */
  attributes?: AttributeSelections;
}

export interface BulkUploadProductImageItem {
  image: File;
  alt_text?: string;
  display_order?: number;
  is_default?: boolean;
}

export interface BulkUploadProductImagesPayload {
  product: string | number;
  images: BulkUploadProductImageItem[];
}

export interface ProductImageSummaryResponse {
  total_products: number;
  total_product_images: number;
  high_resolution_images: number;
  ratio_mismatch_images: number;
}

export interface TopSellingProductsPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

export interface TopSellingProduct {
  product_name: string;
  slug: string;
  default_image: string | null;
  sold_units: number;
  order_count: number;
}

export interface TopSellingProductsReport {
  period?: TopSellingProductsPeriod;
  products: TopSellingProduct[];
}

export interface RestockInsightPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

/** A rule-based (velocity vs. stock-on-hand) flag, not an AI prediction. */
export interface RestockInsightProduct {
  product_name: string;
  slug: string;
  sold_units: number;
  current_stock: number;
  days_of_cover: number;
}

export interface RestockInsightReport {
  period?: RestockInsightPeriod;
  cover_days: number;
  products: RestockInsightProduct[];
}

export interface ProductBulkCategoriesItem {
  product_id: number;
  product_slug: string;
  categories: ProductCategoryRef[];
}

export interface ProductBulkCategoriesResponse {
  success: boolean;
  data: ProductBulkCategoriesItem[];
}

export interface ProductBulkCategoriesQuery {
  product_ids?: (number | string)[];
  slugs?: string[];
}


/**
 * GET /api/v1/products/reports/overview/ — catalog figures over every active
 * product (no stock-based figure). `pending_reviews`, `unanswered_questions`
 * and `best_seller_30d` are null when the caller lacks the matching view
 * permission (or, for the best seller, when nothing sold).
 */
export interface ProductOverviewBestSeller {
  product_name: string;
  slug: string;
  sold_units: number;
}

export interface ProductOverview {
  total: number;
  new_last_30_days: number;
  /** Not manually out of stock and not upcoming. */
  available: number;
  /** The manual is_out_of_stock flag only. */
  out_of_stock: number;
  upcoming: number;
  /** Price 0, upcoming products excluded. */
  zero_price: number;
  /** Missing an active image, a category or a brand. */
  needs_attention: number;
  no_image: number;
  no_category: number;
  no_brand: number;
  /** Empty warranty; reported on its own, not part of needs_attention. */
  no_warranty: number;
  pending_reviews: number | null;
  unanswered_questions: number | null;
  best_seller_30d: ProductOverviewBestSeller | null;
}

/**
 * POST /api/v1/products/bulk-update-brand/ — set (or clear, `brand: null`) the
 * brand of 1-100 products, all-or-nothing. With `dry_run` nothing is written
 * and `updated` is 0.
 */
export interface ProductBulkBrandRef {
  id: number;
  name: string;
}

export interface ProductBulkBrandResult {
  brand: ProductBulkBrandRef | null;
  dry_run: boolean;
  to_change: Array<{ id: number; name: string; current_brand: ProductBulkBrandRef | null }>;
  unchanged: Array<{ id: number; name: string }>;
  updated: number;
}

/** Result of `POST /api/v1/products/bulk-update-warranty/` (dry run or applied). */
export interface ProductBulkWarrantyResult {
  /** The target text; an empty string means the warranty is cleared. */
  warranty: string;
  dry_run: boolean;
  to_change: Array<{ id: number; name: string; current_warranty: string }>;
  unchanged: Array<{ id: number; name: string }>;
  updated: number;
}
