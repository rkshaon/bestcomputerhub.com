// File: /types/brand.ts

export interface Brand {
  id: string | number;
  name: string;
  slug: string;
  logo: string;
  description: string;
  productCount?: number;
  // Real API field (list action only); productCount above is mock-mode only.
  product_count?: number;
  is_active?: boolean;
  display_order?: number;
}

// GET /api/v1/brands/summary/ (needs view_brand): counts over all brands.
export interface BrandSummary {
  total: number;
  active: number;
  inactive: number;
  // Brands with / without an active product. Missing until the backend that adds them is deployed.
  with_products?: number;
  without_products?: number;
}

export interface BrandPriceRange {
  brand_id: number | string;
  // The API returns decimal strings ("500.00"); mock mode returns numbers.
  min_price: number | string | null;
  max_price: number | string | null;
}

export interface CreateBrandPayload {
  name: string;
  logo?: File | null;
  slug?: string;
  description?: string;
  display_order?: number;
}

export interface UpdateBrandPayload {
  name: string;
  slug?: string;
  description?: string;
  display_order?: number;
  logo?: File | null;
}


// One entry of the POST /api/v1/brands/reorder/ response: the brand's new position.
export interface BrandReorderResult {
  id: number;
  display_order: number;
}

export interface BrandFormPayload {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  display_order: number;
}
