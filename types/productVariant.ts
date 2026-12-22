// File: /types/productVariant.ts
// Read-only product-variant lookup (DRF `product_api`), used by the Purchases item picker.

export interface ProductVariant {
  id: number;
  /** Product name, as a plain string (`StringRelatedField`). */
  product: string;
  name: string | null;
  sku: string;
  color: string | null;
  size: string | null;
  current_stock: number;
}

export interface ProductVariantQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  product?: number;
}

export interface PaginatedProductVariantsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ProductVariant[];
}
