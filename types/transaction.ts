// File: /types/transaction.ts
// Manual double-entry journal entries (DRF `transaction_api`). Posts against Chart of Accounts.

export type TransactionStatus = 'DRAFT' | 'POSTED';

export type TransactionType =
  | 'JOURNAL'
  | 'PAYMENT'
  | 'RECEIPT'
  | 'INVESTMENT'
  | 'OWNER_WITHDRAWAL'
  | 'PURCHASE'
  | 'SALE'
  | 'ADJUSTMENT'
  | 'OPENING_BALANCE'
  | 'TRANSFER';

export const TRANSACTION_TYPES: TransactionType[] = [
  'JOURNAL',
  'PAYMENT',
  'RECEIPT',
  'INVESTMENT',
  'OWNER_WITHDRAWAL',
  'PURCHASE',
  'SALE',
  'ADJUSTMENT',
  'OPENING_BALANCE',
  'TRANSFER'
];

export interface TransactionLineAccount {
  id: number;
  code: string;
  name: string;
  account_type?: string;
}

export interface TransactionLine {
  id?: number;
  account: TransactionLineAccount;
  description: string | null;
  debit_amount: string;
  credit_amount: string;
}

export interface Transaction {
  id: number;
  transaction_no: string | null;
  transaction_date: string;
  transaction_datetime: string | null;
  transaction_type: TransactionType;
  reference: string | null;
  description: string | null;
  status: TransactionStatus;
  total_debit: string;
  total_credit: string;
  lines: TransactionLine[];
  created_at?: string;
  updated_at?: string;
}

export interface TransactionListItem {
  id: number;
  transaction_no: string | null;
  transaction_date: string;
  transaction_datetime: string | null;
  transaction_type: TransactionType;
  reference: string | null;
  description: string | null;
  status: TransactionStatus;
  total_debit: string;
  total_credit: string;
  primary_debit_account: TransactionLineAccount | null;
  primary_credit_account: TransactionLineAccount | null;
  debit_line_count: number;
  credit_line_count: number;
}

export interface TransactionQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  transaction_type?: TransactionType;
  status?: TransactionStatus;
  account?: number;
  transaction_date_min?: string;
  transaction_date_max?: string;
  ordering?: string;
}

export interface TransactionLinePayload {
  account_id: number;
  description?: string;
  debit_amount: number;
  credit_amount: number;
}

export interface TransactionPayload {
  transaction_date: string;
  transaction_type: TransactionType;
  reference?: string;
  description?: string;
  lines: TransactionLinePayload[];
}

export type UpdateTransactionPayload = Partial<TransactionPayload>;

export interface PaginatedTransactionsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: TransactionListItem[];
}
