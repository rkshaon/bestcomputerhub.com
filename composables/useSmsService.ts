// File: /composables/useSmsService.ts
import { useApiClient } from './useApiClient';
import type { PaginatedSmsLogs, SendTestSmsPayload, SmsLog, SmsLogQueryParams } from '@/types';

const SMS_LOGS_ENDPOINT = '/api/v1/sms-logs/';

/** Maximum test message length accepted by `POST /api/v1/sms-logs/send-test/`. */
export const MAX_TEST_SMS_LENGTH = 480;

/**
 * Admin SMS gateway: the SMS log, a staff test send and the per-SMS delivery
 * check. Sending happens in the backend (Celery); a new log starts Pending.
 */
export const useSmsService = () => {
  const apiClient = useApiClient();

  const getSmsLogs = async (params: SmsLogQueryParams = {}): Promise<PaginatedSmsLogs> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.status) query.status = params.status;

    const data = await apiClient.request<PaginatedSmsLogs>(SMS_LOGS_ENDPOINT, { method: 'GET', params: query });
    return {
      count: data?.count ?? 0,
      next: data?.next ?? null,
      previous: data?.previous ?? null,
      results: data?.results ?? []
    };
  };

  const sendTestSms = (payload: SendTestSmsPayload): Promise<SmsLog> =>
    apiClient.request<SmsLog>(`${SMS_LOGS_ENDPOINT}send-test/`, { method: 'POST', body: payload });

  const checkSmsDelivery = (id: number): Promise<SmsLog> =>
    apiClient.request<SmsLog>(`${SMS_LOGS_ENDPOINT}${id}/check-status/`, { method: 'POST' });

  return { getSmsLogs, sendTestSms, checkSmsDelivery };
};
