// File: /utils/productAvailabilityFilter.ts
// The admin products "Availability" filter: one choice that maps onto the page's
// three flags (is_out_of_stock, is_in_stock, is_upcoming) and so onto the list API.

export type ProductAvailabilityFilter = 'all' | 'in_stock' | 'out_of_stock' | 'upcoming';

export const PRODUCT_AVAILABILITY_OPTIONS: ReadonlyArray<{ value: ProductAvailabilityFilter; label: string }> = [
  { value: 'all', label: 'All availability' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'upcoming', label: 'Upcoming' }
];

export interface AvailabilityFlags {
  isOutOfStock: boolean;
  isInStock: boolean;
  isUpcoming: boolean;
}

/** The single option a set of flags stands for. Out of stock wins over In stock over Upcoming. */
export const availabilityFromFlags = (flags: AvailabilityFlags): ProductAvailabilityFilter => {
  if (flags.isOutOfStock) return 'out_of_stock';
  if (flags.isInStock) return 'in_stock';
  if (flags.isUpcoming) return 'upcoming';
  return 'all';
};

/** The flags for one option: at most one is on. */
export const flagsFromAvailability = (value: ProductAvailabilityFilter): AvailabilityFlags => ({
  isOutOfStock: value === 'out_of_stock',
  isInStock: value === 'in_stock',
  isUpcoming: value === 'upcoming'
});

/**
 * The product list API filters for one option. In stock sends both flags as false, so it also
 * leaves out upcoming products; All sends none.
 */
export const availabilityListParams = (
  value: ProductAvailabilityFilter
): { is_out_of_stock?: boolean; is_upcoming?: boolean } => {
  if (value === 'in_stock') return { is_out_of_stock: false, is_upcoming: false };
  if (value === 'out_of_stock') return { is_out_of_stock: true };
  if (value === 'upcoming') return { is_upcoming: true };
  return {};
};
