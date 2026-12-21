// File: /types/customer.ts
import type { User } from './auth';

export type CustomerType = 'WEBSITE' | 'POS' | 'FACEBOOK';

export interface CustomerItem {
  id: number;
  full_name: string | null;
  email: string;
  phone: string | null;
  facebook_profile_url: string | null;
  customer_type: CustomerType;
  /** When the profile row was written. Not the registration date: use `date_joined`. */
  created_at: string;
  /** When the account registered (`User.date_joined`): "Registration Date" / "Member since". */
  date_joined?: string | null;
  is_active?: boolean;
}

export interface PaginatedCustomers {
  count: number;
  next: string | null;
  previous: string | null;
  results: CustomerItem[];
}

export interface CustomerQueryParams {
  page?: number;
  page_size?: number;
  customer_type?: CustomerType | '';
  is_active?: boolean | string;
  search?: string;
  duplicate_phone?: boolean;
  duplicate_email?: boolean;
  has_phone?: boolean;
  has_email?: boolean;
  phone_valid?: boolean;
  /** true: the account's current phone / its email is verified. */
  phone_verified?: boolean;
  email_verified?: boolean;
  has_ordered?: boolean;
  repeat_customer?: boolean;
  reachable?: boolean;
  has_shipping_address?: boolean;
}

export interface Customer extends User {
  totalOrders: number;
  totalSpent: number;
  lastOrderDate?: string;
  status: 'active' | 'inactive' | 'blocked';
}

export interface CustomerProfileEntity {
  id: string;
  user_id: string;
  totalOrders: number;
  totalSpent: number;
  status: 'active' | 'inactive' | 'blocked';
}

export type AddressType = 'BILLING' | 'SHIPPING' | string;

export interface CustomerAddress {
  id: number;
  address_type: AddressType;
  first_name: string;
  last_name: string;
  phone?: string | null;
  city: string;
  state?: string | null;
  country: string;
  created_at?: string;
  company?: string | null;
  address_1?: string | null;
  address_2?: string | null;
  postcode?: string | null;
  /** Delivery area (ShippingZone id) chosen for this address; null for legacy rows. */
  shipping_zone?: number | null;
  shipping_zone_name?: string | null;
  shipping_zone_code?: string | null;
}

export interface PaginatedCustomerAddresses {
  count: number;
  next: string | null;
  previous: string | null;
  results: CustomerAddress[];
}

export interface CustomerAddressQueryParams {
  page?: number;
  page_size?: number;
}

export interface CreateCustomerAddressPayload {
  address_type: string;
  first_name: string;
  last_name: string;
  company?: string;
  address_1: string;
  address_2?: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone: string;
  /** Active ShippingZone id; only accepted when the zone is active. */
  shipping_zone?: number | null;
}

/** PATCH /api/v1/customer-addresses/{id}/ accepts any subset of the create payload. */
export type UpdateCustomerAddressPayload = Partial<CreateCustomerAddressPayload>;

export interface NewCustomersReportPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

export interface NewCustomersDailyPoint {
  date: string;
  count: number;
}

export interface NewCustomersReport {
  period?: NewCustomersReportPeriod;
  daily_trend: NewCustomersDailyPoint[];
}


/** GET /api/v1/customers/{id}/ (staff detail). */
export interface CustomerDetail extends CustomerItem {
  /** The account's role: only a `CUSTOMER` can be converted to staff. */
  role?: 'CUSTOMER' | 'STAFF' | 'OWNER';
  /** True when the account's own phone (`User.phone`) is verified. */
  phone_verified?: boolean;
  /** Promotional SMS: true when the customer opted out (transactional SMS are always sent). */
  sms_marketing_opt_out?: boolean;
  sms_marketing_changed_at?: string | null;
  sms_marketing_changed_by?: 'CUSTOMER' | 'STAFF' | '';
  /** The account behind the profile (for its phone verification history). */
  user_id?: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  notes: string;
  is_active: boolean;
  updated_at: string;
}

/** GET /api/v1/customers/{id}/verification/ (read-only, one query). */
export interface CustomerVerification {
  customer_id: number;
  /** The account has an email and a verified email record. */
  email_verified: boolean;
  /** A verified record exists for the account's current phone. */
  phone_verified: boolean;
}

/**
 * GET /api/v1/customers/{id}/summary/: the customer's active orders on
 * every channel. Money and the rate are decimal strings.
 */
export interface CustomerSummary {
  customer_id: number;
  /** Sum of DELIVERED orders. */
  net_ltv: string;
  /** net_ltv ÷ delivered orders; null when none were delivered. */
  average_order_value: string | null;
  /** Every order, any status. */
  total_orders: number;
  cancelled_orders: number;
  delivered_orders: number;
  returned_orders: number;
  /** Returned out of delivered + returned, in %; null when both are 0. */
  return_rate: string | null;
  /** Most recent order of any status. */
  last_order: {
    id: number;
    invoice_number: string | null;
    sale_date: string;
    status: string;
  } | null;
}

/** Slim product in the staff cart and wishlist views. */
export interface CustomerActivityProduct {
  id: number;
  name: string;
  slug: string;
  current_selling_price: string;
  default_image: { id: number; image: string | null; alt_text: string } | null;
}

/** GET /api/v1/customers/{id}/cart/: the customer's current cart only. */
export interface CustomerCart {
  /** null when the customer has no active cart. */
  id: number | null;
  updated_at: string | null;
  items: Array<{
    id: number;
    product: CustomerActivityProduct;
    quantity: number;
    line_total: string;
    added_at: string;
  }>;
  total_quantity: number;
  subtotal: string;
}

/** One item of GET /api/v1/customers/{id}/wishlist/ (paginated). */
export interface CustomerWishlistItem {
  id: number;
  product: CustomerActivityProduct;
  added_at: string;
}

export interface PaginatedCustomerWishlist {
  count: number;
  next: string | null;
  previous: string | null;
  results: CustomerWishlistItem[];
}

/** GET/PATCH /api/v1/customers/me/sms-preferences/ (the signed-in customer's own preference). */
export interface SmsPreferences {
  sms_marketing_opt_out: boolean;
  sms_marketing_changed_at: string | null;
  sms_marketing_changed_by: 'CUSTOMER' | 'STAFF' | '';
}

/**
 * GET /api/v1/customers/reports/overview/: figures over the active customers.
 * Rates are percentage strings with one decimal, null when there is nothing
 * to divide by. "Ordering" counts orders that are not cancelled or returned.
 */
export interface CustomerOverview {
  total_customers: number;
  new_last_7_days: number;
  new_last_30_days: number;
  /** Orders that are not cancelled or returned, across these customers. */
  total_orders: number;
  ordering_customers: number;
  /** Ordering customers out of all customers. */
  conversion_rate: string | null;
  /** Customers with two or more orders. */
  repeat_customers: number;
  /** Repeat customers out of ordering customers. */
  repeat_rate: string | null;
  valid_phone_customers: number;
  valid_phone_rate: string | null;
  valid_email_customers: number;
  valid_email_rate: string | null;
  /** A valid phone or a valid email. */
  reachable_customers: number;
  reachable_rate: string | null;
}
