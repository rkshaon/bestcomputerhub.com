// File: /utils/productSort.ts
// Sort options shared by the product listing pages (category, brand).

export interface ProductSortOption {
  value: string;
  label: string;
}

export const PRODUCT_SORT_OPTIONS: readonly ProductSortOption[] = [
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'rating', label: 'Rating' },
  { value: 'latest', label: 'Latest' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' }
];

export const DEFAULT_PRODUCT_SORT = 'price_high';
