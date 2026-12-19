// File: /types/priceWatch.ts

/**
 * Competitor price tracking (admin-only).
 *
 * The backend fetches competitor prices in the background and returns
 * computed deltas; this layer displays those values and never
 * recalculates anything. Money arrives as decimal strings or numbers
 * and is never fabricated when missing — a blocked, stale or
 * never-fetched competitor reads as exactly that (null price + status).
 */

export type CompetitorFetcherType = 'DIRECT_HTTP' | 'BROWSER';

export type CompetitorFetchStatus =
  | 'OK'
  | 'NO_PRICE'
  | 'BLOCKED'
  | 'NOT_FOUND'
  | 'PARSE_ERROR'
  | 'NETWORK_ERROR';

export interface Competitor {
  id: number | string;
  name: string;
  website: string;
  fetcher_type: CompetitorFetcherType;
  price_selector?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCompetitorPayload {
  name: string;
  website: string;
  fetcher_type?: CompetitorFetcherType;
  price_selector?: string;
  is_active?: boolean;
}

export type UpdateCompetitorPayload = Partial<CreateCompetitorPayload>;

export interface CompetitorPriceSnapshot {
  id: number | string;
  link: number | string;
  price: string | number | null;
  regular_price: string | number | null;
  currency: string;
  status: CompetitorFetchStatus;
  http_status: number | null;
  error_message: string;
  fetched_at: string;
}

export interface LinkProductSummary {
  id: number | string;
  name: string;
  slug: string;
}

export interface CompetitorProductLink {
  id: number | string;
  product: LinkProductSummary;
  competitor: Competitor;
  url: string;
  is_active: boolean;
  latest_snapshot: CompetitorPriceSnapshot | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCompetitorProductLinkPayload {
  product: number | string;
  competitor: number | string;
  url: string;
  is_active?: boolean;
}

export interface UpdateCompetitorProductLinkPayload {
  competitor?: number | string;
  url?: string;
  is_active?: boolean;
}

export interface RefreshQueued {
  link: number | string;
  status: string;
}

/** One competitor's row in the per-product comparison. */
export interface CompetitorPriceRow {
  competitor_id: number | string;
  competitor: string;
  link_id: number | string;
  url: string;
  status: CompetitorFetchStatus | null;
  price: string | number | null;
  regular_price: string | number | null;
  currency: string;
  http_status: number | null;
  fetched_at: string | null;
  is_stale: boolean;
  is_paused: boolean;
  /** competitor price - our price (backend-computed). */
  delta: string | number | null;
  /** delta as % of our price (backend-computed). */
  delta_percent: string | number | null;
}

export interface ProductPriceComparison {
  product_id: number | string;
  product_name: string;
  product_slug: string;
  our_price: string | number | null;
  competitors: CompetitorPriceRow[];
}

export interface PriceWatchQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  product?: number | string;
  competitor?: number | string;
  is_active?: boolean;
}
