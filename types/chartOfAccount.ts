// File: /types/chartOfAccount.ts
// The ledger's account hierarchy (DRF `account_api`). Feeds Transactions and Purchases.

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';

export const ACCOUNT_TYPES: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];

export interface ChartOfAccount {
  id: number;
  code: string;
  name: string;
  account_type: AccountType;
  description: string | null;
  /** The backend returns this as a display string ("CODE - Name"), never the parent's id. */
  parent: string | null;
  opening_balance: string;
  opening_date: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ChartOfAccountQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  account_type?: AccountType;
  parent?: number;
  is_active?: boolean;
  ordering?: string;
}

export interface ChartOfAccountPayload {
  name: string;
  account_type: AccountType;
  description?: string;
  parent?: number | null;
  is_active?: boolean;
  /** Create-only: the backend refuses these on update, see `set-opening-balance`. */
  opening_balance?: number;
  opening_date?: string;
  opening_contra_account_id?: number | null;
}

export type UpdateChartOfAccountPayload = Partial<Pick<ChartOfAccountPayload, 'name' | 'description' | 'is_active'>>;

export interface PaginatedChartOfAccountsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ChartOfAccount[];
}
