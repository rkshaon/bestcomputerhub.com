// File: /composables/useSmsService.ts
import { useApiClient } from './useApiClient';
import type {
  PaginatedSmsCampaigns,
  PaginatedSmsLogs,
  PaginatedSmsTemplates,
  SendTestSmsPayload,
  SmsCampaign,
  SmsCampaignPayload,
  SmsCampaignPreview,
  SmsLog,
  SmsLogQueryParams,
  SmsTemplate,
  SmsTemplatePayload
} from '@/types';

const SMS_LOGS_ENDPOINT = '/api/v1/sms-logs/';
const SMS_TEMPLATES_ENDPOINT = '/api/v1/sms-templates/';
const SMS_CAMPAIGNS_ENDPOINT = '/api/v1/sms-campaigns/';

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
    if (params.campaign) query.campaign = params.campaign;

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

  // --- Templates (sms_api.*_smstemplate) ---
  const getSmsTemplates = (params: { page?: number; page_size?: number; search?: string } = {}): Promise<PaginatedSmsTemplates> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    return apiClient.request<PaginatedSmsTemplates>(SMS_TEMPLATES_ENDPOINT, { method: 'GET', params: query });
  };
  const createSmsTemplate = (payload: SmsTemplatePayload): Promise<SmsTemplate> =>
    apiClient.request<SmsTemplate>(SMS_TEMPLATES_ENDPOINT, { method: 'POST', body: payload });
  const updateSmsTemplate = (id: number, payload: Partial<SmsTemplatePayload>): Promise<SmsTemplate> =>
    apiClient.request<SmsTemplate>(`${SMS_TEMPLATES_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
  const deleteSmsTemplate = (id: number): Promise<void> =>
    apiClient.request<void>(`${SMS_TEMPLATES_ENDPOINT}${id}/`, { method: 'DELETE' });

  // --- Campaigns (sms_api.*_smscampaign; send/cancel/test-send need sms_api.send_sms_campaign) ---
  const getSmsCampaigns = (params: { page?: number; page_size?: number; search?: string; status?: string } = {}): Promise<PaginatedSmsCampaigns> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.status) query.status = params.status;
    return apiClient.request<PaginatedSmsCampaigns>(SMS_CAMPAIGNS_ENDPOINT, { method: 'GET', params: query });
  };
  const getSmsCampaign = (id: number | string): Promise<SmsCampaign> =>
    apiClient.request<SmsCampaign>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/`, { method: 'GET' });
  const createSmsCampaign = (payload: SmsCampaignPayload): Promise<SmsCampaign> =>
    apiClient.request<SmsCampaign>(SMS_CAMPAIGNS_ENDPOINT, { method: 'POST', body: payload });
  const updateSmsCampaign = (id: number, payload: Partial<SmsCampaignPayload>): Promise<SmsCampaign> =>
    apiClient.request<SmsCampaign>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
  /** Who would get the message right now (draft or scheduled campaigns). Sends nothing. */
  const previewSmsCampaign = (id: number): Promise<SmsCampaignPreview> =>
    apiClient.request<SmsCampaignPreview>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/preview/`, { method: 'GET' });
  /** Send now, or schedule with `scheduledAt` (`YYYY-MM-DDTHH:mm`, read in the campaign timezone, Dhaka by default). */
  const sendSmsCampaign = (id: number, scheduledAt?: string | null): Promise<SmsCampaign> =>
    apiClient.request<SmsCampaign>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/send/`, {
      method: 'POST',
      body: scheduledAt ? { scheduled_at: scheduledAt } : {}
    });
  const cancelSmsCampaign = (id: number): Promise<SmsCampaign> =>
    apiClient.request<SmsCampaign>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/cancel/`, { method: 'POST' });
  const testSendSmsCampaign = (id: number, phone: string): Promise<SmsLog> =>
    apiClient.request<SmsLog>(`${SMS_CAMPAIGNS_ENDPOINT}${id}/test-send/`, { method: 'POST', body: { phone } });

  return {
    getSmsLogs,
    sendTestSms,
    checkSmsDelivery,
    getSmsTemplates,
    createSmsTemplate,
    updateSmsTemplate,
    deleteSmsTemplate,
    getSmsCampaigns,
    getSmsCampaign,
    createSmsCampaign,
    updateSmsCampaign,
    previewSmsCampaign,
    sendSmsCampaign,
    cancelSmsCampaign,
    testSendSmsCampaign
  };
};
