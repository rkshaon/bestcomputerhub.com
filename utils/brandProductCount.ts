// File: /utils/brandProductCount.ts
// The product count of a brand row (#697). The brands list API sends `product_count`; mock mode
// stores `productCount`. A missing or invalid value counts as 0.

interface BrandWithCount {
  product_count?: number | null;
  productCount?: number | null;
}

export function getBrandProductCount(brand: BrandWithCount | null | undefined): number {
  const value = brand?.product_count ?? brand?.productCount ?? 0;
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}
