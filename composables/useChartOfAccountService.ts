// File: /composables/useChartOfAccountService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  ChartOfAccount,
  ChartOfAccountQueryParams,
  ChartOfAccountPayload,
  UpdateChartOfAccountPayload,
  PaginatedChartOfAccountsResponse
} from '@/types/chartOfAccount';

const ACCOUNTS_ENDPOINT = '/api/v1/chart-of-accounts/';

type QueryValue = string | number | boolean;

const buildQuery = (params: Record<string, QueryValue | null | undefined>): Record<string, QueryValue> | undefined => {
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query[key] = typeof value === 'string' ? value.trim() : value;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

const normalizePage = (data: { count?: number; next?: string | null; previous?: string | null; results?: ChartOfAccount[] } | null | undefined): PaginatedChartOfAccountsResponse => ({
  count: Number.isFinite(data?.count) ? Number(data?.count) : 0,
  next: data?.next ?? null,
  previous: data?.previous ?? null,
  results: Array.isArray(data?.results) ? data.results : []
});

export const useChartOfAccountService = () => {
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

  const getAccountsPage = (params: ChartOfAccountQueryParams = {}): Promise<PaginatedChartOfAccountsResponse> =>
    run('Failed to retrieve chart of accounts.', async () => {
      const data = await apiClient.request<any>(ACCOUNTS_ENDPOINT, { method: 'GET', params: buildQuery({ ...params }) });
      return normalizePage(data);
    });

  const getAccount = (id: number): Promise<ChartOfAccount> =>
    run('Failed to retrieve account.', async () => {
      return await apiClient.request<ChartOfAccount>(`${ACCOUNTS_ENDPOINT}${id}/`, { method: 'GET' });
    });

  const createAccount = (payload: ChartOfAccountPayload): Promise<ChartOfAccount> =>
    run('Failed to create account.', async () => {
      return await apiClient.request<ChartOfAccount>(ACCOUNTS_ENDPOINT, { method: 'POST', body: payload });
    });

  const updateAccount = (id: number, payload: UpdateChartOfAccountPayload): Promise<ChartOfAccount> =>
    run('Failed to update account.', async () => {
      return await apiClient.request<ChartOfAccount>(`${ACCOUNTS_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
    });

  const deleteAccount = (id: number): Promise<void> =>
    run('Failed to delete account.', async () => {
      await apiClient.request<void>(`${ACCOUNTS_ENDPOINT}${id}/`, { method: 'DELETE' });
    });

  return { isLoading, errorMsg, getAccountsPage, getAccount, createAccount, updateAccount, deleteAccount };
};
