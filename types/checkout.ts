// File: /types/checkout.ts
// Backend contracts for the storefront checkout flow.
// Authoritative source: ZayrahLife-Backend/docs/checkout-api.md

/** Money values arrive as JSON numbers from dict responses and as
 *  strings from DRF DecimalField serializers; always `Number()` them. */
export type ApiMoney = number | string;

export type BackendOrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKAGED'
  | 'SHIPPED'
  | 'OUT_OF_DELIVERY'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED';

export type BackendPaymentStatus = 'UNPAID' | 'COLLECTED';

// ── POST /api/v1/checkout/validate/ ──────────────────────────────

export interface CheckoutValidatePayload {
  shipping_address_id: number;
  shipping_method_id: number;
  /** A saved BILLING address; `null`/omitted means "same as shipping". */
  billing_address_id?: number | null;
}

export interface CheckoutCartItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: ApiMoney;
  line_total: ApiMoney;
}

export interface CheckoutCart {
  id: number;
  items: CheckoutCartItem[];
}

export interface CheckoutPricing {
  subtotal: ApiMoney;
  shipping_charge: ApiMoney;
  discount_total: ApiMoney;
  tax_total: ApiMoney;
  grand_total: ApiMoney;
}

export interface CheckoutShipping {
  address_id: number;
  method_id: number;
  method_name: string;
  method_code: string;
  zone_name: string;
  zone_code: string;
  base_charge: ApiMoney;
  is_free_shipping: boolean;
  free_shipping_threshold: ApiMoney | null;
}

export interface CheckoutValidateResponse {
  is_valid: boolean;
  cart: CheckoutCart | null;
  pricing: CheckoutPricing | null;
  shipping: CheckoutShipping | null;
  errors: string[];
}

// ── POST /api/v1/checkout/confirm/ ───────────────────────────────

export interface CheckoutConfirmPayload {
  shipping_address_id: number;
  shipping_method_id: number;
  /** A saved BILLING address; `null`/omitted means "same as shipping". */
  billing_address_id?: number | null;
  /** One key per checkout attempt; reuse it for retries of that attempt. */
  idempotency_key: string;
  notes?: string;
}

// ── GET /api/v1/orders/ and /api/v1/orders/{id}/ ─────────────────

export interface BackendOrderSummary {
  id: number;
  invoice_number: string | null;
  status: BackendOrderStatus;
  payment_status: BackendPaymentStatus;
  total_amount: ApiMoney;
  item_count: number;
  created_at: string;
  sale_date: string;
  channel?: string;
  customer: { full_name?: string; user: { username: string } } | null;
}

export interface BackendOrderItemProductRef {
  id?: number | string;
  name?: string | null;
  slug?: string | null;
}

export interface BackendOrderItemVariant {
  id: number;
  sku: string;
  name: string | null;
  product: string | BackendOrderItemProductRef | null;
  slug?: string | null;
  product_slug?: string | null;
}

export interface BackendOrderItem {
  id: number;
  product_variant: BackendOrderItemVariant;
  product_name: string;
  product_slug?: string | null;
  /** Absolute URL of the product's default image; `null` without one (older backends omit it). */
  product_image?: string | null;
  slug?: string | null;
  product?: BackendOrderItemProductRef | string | null;
  quantity: number;
  unit_price: ApiMoney;
  /** The regular price when the order was placed; null for orders without a product discount (and older ones). */
  original_unit_price?: ApiMoney | null;
  /** The sales campaign whose price this line was sold at; empty or absent otherwise. */
  campaign_name?: string | null;
  line_total: ApiMoney;
}

export interface BackendOrderShippingAddress {
  first_name: string;
  last_name: string;
  company: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone: string;
}

export interface BackendOrderShippingMethod {
  id: number;
  name: string;
  code: string;
}

export interface BackendOrderStatusOption {
  value: BackendOrderStatus;
  label: string;
}

export interface BackendOrderDetail {
  id: number;
  invoice_number: string | null;
  status: BackendOrderStatus;
  payment_status: BackendPaymentStatus;
  channel: string;
  customer: {
    id: number;
    user: { id: number; username: string } | null;
    full_name?: string;
    first_name?: string;
    middle_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    /** Customer order API. */
    type?: string;
    status?: string;
    /** Admin sale API (`GET /api/v1/sales/{id}/`). */
    customer_type?: string;
    is_active?: boolean;
    notes?: string;
  } | null;
  items: BackendOrderItem[];
  /** Customer order API: the totals arrive grouped here instead of as `*_amount` fields. */
  pricing?: {
    subtotal?: ApiMoney;
    shipping_charge?: ApiMoney;
    discount_total?: ApiMoney;
    tax_total?: ApiMoney;
    grand_total?: ApiMoney;
  } | null;
  /** Customer order API. */
  shipping_address?: BackendOrderShippingAddress | null;
  /** Admin sale API; `{}` on staff-created orders. */
  shipping_address_snapshot?: Partial<BackendOrderShippingAddress> | null;
  /** Customer order API; `null` on orders placed before billing addresses were stored. */
  billing_address?: BackendOrderShippingAddress | null;
  /** Admin sale API; `{}` on older and staff-created orders. */
  billing_address_snapshot?: Partial<BackendOrderShippingAddress> | null;
  subtotal_amount?: ApiMoney;
  discount_amount?: ApiMoney;
  tax_amount?: ApiMoney;
  shipping_amount?: ApiMoney;
  total_amount?: ApiMoney;
  /** Customer order API. */
  shipping_method?: BackendOrderShippingMethod | null;
  /** Admin sale API; `{}` on staff-created orders. */
  shipping_method_snapshot?: Partial<BackendOrderShippingMethod> | null;
  /** Admin sale API. */
  payment_method?: { id: number; code: string; name: string } | null;
  notes: string;
  created_at: string;
  updated_at: string;
  allowed_next_statuses: BackendOrderStatusOption[];
  account: { id: number; code: string; name: string; account_type: string } | null;
  accounting_transaction: { id: number; transaction_no: string; transaction_type: string; status: string; reference: string } | null;
  return_transaction: any | null;
  collection_transaction: any | null;
}

// ── POST /api/v1/orders/{id}/cancel/ ─────────────────────────────

export interface BackendOrderCancelResponse {
  id: number;
  status: BackendOrderStatus;
  message: string;
}
