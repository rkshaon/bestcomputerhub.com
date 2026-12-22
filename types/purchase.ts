// File: /types/purchase.ts
// Supplier purchases (DRF `purchase_api`). Confirming one auto-posts a Transaction
// (Dr Inventory Asset / Cr the chosen account); cancelling posts a reversing one.

export type PurchaseStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';

export interface PurchaseAccountSummary {
  id: number;
  code: string;
  name: string;
  account_type: string;
}

export interface PurchaseTransactionSummary {
  id: number;
  transaction_no: string;
  transaction_type: string;
  status: string;
  reference: string | null;
}

/** Subset of `Supplier` returned by `SupplierListSerializer` on a purchase. */
export interface PurchaseSupplierSummary {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  payment_type: string;
  credit_days: number | null;
  categories: string[];
}

export interface PurchaseVariantSummary {
  id: number;
  /** Product name, as a plain string (`StringRelatedField`). */
  product: string;
  name: string | null;
  sku: string;
  color: string | null;
  size: string | null;
  current_stock: number;
}

export interface PurchaseItem {
  id: number;
  product_variant: PurchaseVariantSummary;
  quantity: number;
  unit_cost: string;
  line_total: string;
}

export interface Purchase {
  id: number;
  supplier: PurchaseSupplierSummary;
  account: PurchaseAccountSummary | null;
  accounting_transaction: PurchaseTransactionSummary | null;
  cancellation_transaction: PurchaseTransactionSummary | null;
  purchase_date: string;
  invoice_number: string | null;
  status: PurchaseStatus;
  subtotal_amount: string;
  discount_amount: string;
  tax_amount: string;
  total_amount: string;
  notes: string | null;
  items: PurchaseItem[];
  created_at?: string;
  updated_at?: string;
}

export interface PurchaseListItem {
  id: number;
  supplier: PurchaseSupplierSummary;
  account: PurchaseAccountSummary | null;
  purchase_date: string;
  invoice_number: string | null;
  status: PurchaseStatus;
  total_amount: string;
  accounting_transaction: PurchaseTransactionSummary | null;
}

export interface PurchaseQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  supplier?: number;
  status?: PurchaseStatus;
  purchase_date_min?: string;
  purchase_date_max?: string;
  ordering?: string;
}

export interface PurchaseItemPayload {
  product_variant_id: number;
  quantity: number;
  unit_cost: number;
}

export interface PurchasePayload {
  supplier: number;
  account_id?: number | null;
  purchase_date: string;
  invoice_number?: string;
  discount_amount?: number;
  tax_amount?: number;
  notes?: string;
  items: PurchaseItemPayload[];
}

export type UpdatePurchasePayload = Partial<PurchasePayload>;

export interface PurchaseConfirmPayload {
  account_id?: number | null;
}

export interface PaginatedPurchasesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PurchaseListItem[];
}
