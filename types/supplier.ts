// File: /types/supplier.ts
// Vendors purchases are made from (DRF `supplier_api`). Feeds Purchases (`types/purchase.ts`).

/** Lower-cased backend `Supplier.payment_type`. */
export type SupplierPaymentType = 'cod' | 'credit' | 'prepaid';

/** Only these values are accepted for `credit_days`, and only when `payment_type` is `credit`. */
export type SupplierCreditDays = 15 | 30 | 45;

export interface Supplier {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  payment_type: SupplierPaymentType;
  credit_days: SupplierCreditDays | null;
  /** Category names this supplier deals in. Not yet editable from the admin UI (see component-inventory.md). */
  categories: string[];
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  payment_type?: SupplierPaymentType;
  category?: number;
  ordering?: string;
}

export interface SupplierPayload {
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  payment_type: SupplierPaymentType;
  credit_days?: SupplierCreditDays | null;
}

export type UpdateSupplierPayload = Partial<SupplierPayload>;

export interface PaginatedSuppliersResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Supplier[];
}
