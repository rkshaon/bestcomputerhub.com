// File: /composables/useTransactionService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  Transaction,
  TransactionListItem,
  TransactionQueryParams,
  TransactionPayload,
  UpdateTransactionPayload,
  PaginatedTransactionsResponse
} from '@/types/transaction';

const TRANSACTIONS_ENDPOINT = '/api/v1/transactions/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

const normalizePage = (data: { count?: number; next?: string | null; previous?: string | null; results?: TransactionListItem[] } | null | undefined): PaginatedTransactionsResponse => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

export const useTransactionService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  const run = async <T>(fallback: string, task: () => Promise<T>): Promise<T> => {
    isLoading.value = true;
    errorMsg.value = null;
    try {
      return await task();
    } catch (err: unknown) {
      errorMsg.value = extractErrorMessage(err, fallback);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const getTransactionsPage = (params: TransactionQueryParams = {}): Promise<PaginatedTransactionsResponse> =>
    run('Failed to retrieve transactions.', async () => {
      const data = await apiClient.request<any>(TRANSACTIONS_ENDPOINT, { method: 'GET', params: buildQuery({ ...params }) });
      return normalizePage(data);
    });

  const getTransaction = (id: number): Promise<Transaction> =>
    run('Failed to retrieve transaction.', async () => {
      return await apiClient.request<Transaction>(`${TRANSACTIONS_ENDPOINT}${id}/`, { method: 'GET' });
    });

  const createTransaction = (payload: TransactionPayload): Promise<Transaction> =>
    run('Failed to create transaction.', async () => {
      return await apiClient.request<Transaction>(TRANSACTIONS_ENDPOINT, { method: 'POST', body: payload });
    });

  const updateTransaction = (id: number, payload: UpdateTransactionPayload): Promise<Transaction> =>
    run('Failed to update transaction.', async () => {
      return await apiClient.request<Transaction>(`${TRANSACTIONS_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
    });

  const deleteTransaction = (id: number): Promise<void> =>
    run('Failed to delete transaction.', async () => {
      await apiClient.request<void>(`${TRANSACTIONS_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  const postTransaction = (id: number): Promise<Transaction> =>
    run('Failed to post transaction.', async () => {
      return await apiClient.request<Transaction>(`${TRANSACTIONS_ENDPOINT}${id}/post/`, { method: 'POST' });
    });

  return {
    isLoading,
    errorMsg,
    getTransactionsPage,
    getTransaction,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    postTransaction
  };
};
