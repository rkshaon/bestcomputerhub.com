// File: /utils/listingQuery.ts
// Reads the shared product-listing state (`ordering`, `page`) from a route query.
// Pure functions: no Vue state, no API calls.
import { PRODUCT_SORT_OPTIONS, DEFAULT_PRODUCT_SORT } from './productSort.ts';

type QueryValue = unknown;

const firstValue = (raw: QueryValue): string => {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value : '';
};

/** A valid `ordering` (or legacy `sort`) value from the query, else the default sort. */
export const parseListingOrdering = (query: Record<string, QueryValue>): string => {
  const requested = firstValue(query.ordering) || firstValue(query.sort);
  return PRODUCT_SORT_OPTIONS.some((option) => option.value === requested) ? requested : DEFAULT_PRODUCT_SORT;
};

/** The `page` query as a positive integer, else 1. */
export const parseListingPage = (query: Record<string, QueryValue>): number => {
  const page = parseInt(firstValue(query.page), 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};
