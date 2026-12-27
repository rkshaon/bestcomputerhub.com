// File: /types/campaign.ts
import type { PaginatedResponse } from './api';

/** Computed by the backend from the clock; never stored. */
export type CampaignPhase = 'DRAFT' | 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED';
export type CampaignState = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
export type CampaignDiscountType = 'FLAT' | 'PERCENTAGE';
export type CampaignSelectionKind = 'PRODUCT' | 'CATEGORY' | 'BRAND' | 'EXCLUDE_PRODUCT';
export type CampaignSkipReason =
  | 'UPCOMING'
  | 'OUT_OF_STOCK'
  | 'AMOUNT_NOT_BELOW_PRICE'
  | 'IN_OTHER_CAMPAIGN';

/** One pick on a campaign, as the staff API returns it. */
export interface CampaignSelection {
  id: number;
  kind: CampaignSelectionKind;
  product: number | null;
  product_name: string | null;
  category: number | null;
  category_name: string | null;
  brand: number | null;
  brand_name: string | null;
  include_descendants: boolean;
  override_type: CampaignDiscountType | '';
  override_value: string | null;
}

export interface CampaignListItem {
  id: number;
  name: string;
  slug: string;
  state: CampaignState;
  phase: CampaignPhase;
  start_at: string | null;
  end_at: string | null;
  discount_type: CampaignDiscountType;
  discount_value: string;
  /** Every product the selection matched and stored. */
  product_count: number;
  /** How many of them the campaign actually discounts. */
  discounted_count: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignDetail extends CampaignListItem {
  description: string;
  note: string;
  banners: Array<{ id: number; title: string; placement: number }>;
  cms_page: { id: number; title: string; slug: string } | null;
  selections: CampaignSelection[];
  published_at: string | null;
  published_by: number | null;
  cancelled_at: string | null;
  cancelled_by: number | null;
}

/** A product that is left out or skipped, with why. */
export interface CampaignSkippedProduct {
  product_id: number;
  product_name: string;
  reason: CampaignSkipReason;
  campaign_id: number | null;
  campaign_name: string;
}

export interface CampaignPreview {
  matched_count: number;
  discounted_count: number;
  skipped_count: number;
  skipped: CampaignSkippedProduct[];
  /** False when the campaign has no dates yet, so overlaps could not be checked. */
  dates_checked: boolean;
}

export interface CampaignPublishResult {
  campaign: CampaignDetail;
  product_count: number;
  discounted_count: number;
  left_out: CampaignSkippedProduct[];
}

export interface CampaignUpdateResult extends CampaignDetail {
  left_out: CampaignSkippedProduct[];
}

/** One pick sent to the API. */
export interface CampaignSelectionPayload {
  kind: CampaignSelectionKind;
  product?: number | null;
  category?: number | null;
  brand?: number | null;
  include_descendants?: boolean;
  override_type?: CampaignDiscountType | '';
  override_value?: string | null;
}

export interface CampaignPayload {
  name?: string;
  slug?: string;
  description?: string;
  note?: string;
  discount_type?: CampaignDiscountType;
  discount_value?: string;
  start_at?: string | null;
  end_at?: string | null;
  banners?: number[];
  cms_page?: number | null;
  selections?: CampaignSelectionPayload[];
}

export interface CampaignFilters {
  page?: number;
  page_size?: number;
  phase?: CampaignPhase | '';
  search?: string;
  ordering?: string;
}

export type CampaignListResponse = PaginatedResponse<CampaignListItem>;

/** What the public "live campaigns" list returns (footer, homepage). */
export interface LiveCampaign {
  id: number;
  name: string;
  slug: string;
  start_at: string;
  ends_at: string;
}

/** The public landing page data of a live campaign. */
export interface PublicCampaign extends LiveCampaign {
  description: string;
  discount_type: CampaignDiscountType;
  discount_value: string;
  cms_page: { id: number; title: string; slug: string; path: string } | null;
  banner_ids: number[];
  server_time: string;
}

/** The campaign a product is in, on product responses. */
export interface ProductCampaign {
  id: number;
  name: string;
  slug: string;
  start_at: string;
  ends_at: string;
}
