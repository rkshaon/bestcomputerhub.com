// File: /composables/useSmsService.ts
import { useApiClient } from './useApiClient';
import type {
  PaginatedSmsCampaigns,
  PaginatedSmsContactLists,
  PaginatedSmsContacts,
  PaginatedSmsDoNotMessage,
  PaginatedSmsLogs,
  PaginatedSmsTemplates,
  SendTestSmsPayload,
  SmsCampaign,
  SmsCampaignPayload,
  SmsCampaignPreview,
  SmsContactList,
  SmsContactListCreatePayload,
  SmsDoNotMessageEntry,
  SmsImportReport,
  SmsImportSource,
  SmsLog,
  SmsLogQueryParams,
  SmsType,
  SmsLogSummary,
  SmsCampaignSummary,
  SmsContactListSummary,
  SmsDoNotMessageSummary,
  SmsSummaryPeriod,
  SmsTemplate,
  SmsTemplatePayload
} from '@/types';

const SMS_LOGS_ENDPOINT = '/api/v1/sms-logs/';
const SMS_TEMPLATES_ENDPOINT = '/api/v1/sms-templates/';
const SMS_CAMPAIGNS_ENDPOINT = '/api/v1/sms-campaigns/';
const SMS_CONTACT_LISTS_ENDPOINT = '/api/v1/sms-contact-lists/';
const SMS_DO_NOT_MESSAGE_ENDPOINT = '/api/v1/sms-do-not-message/';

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
    const statuses = Array.isArray(params.status) ? params.status : params.status ? [params.status] : [];
    if (statuses.length) query.status = statuses.join(',');
    if (params.campaign) query.campaign = params.campaign;
    if (params.sms_type) query.sms_type = params.sms_type;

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

  /** Counts for the summary cards; follows the list's search, campaign and type filters, not its status. */
  const getSmsLogsSummary = (params: { period: SmsSummaryPeriod; search?: string; campaign?: number; sms_type?: SmsType }): Promise<SmsLogSummary> => {
    const query: Record<string, string | number> = { period: params.period };
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.campaign) query.campaign = params.campaign;
    if (params.sms_type) query.sms_type = params.sms_type;
    return apiClient.request<SmsLogSummary>(`${SMS_LOGS_ENDPOINT}summary/`, { method: 'GET', params: query });
  };

  const getSmsCampaignsSummary = (period: SmsSummaryPeriod): Promise<SmsCampaignSummary> =>
    apiClient.request<SmsCampaignSummary>(`${SMS_CAMPAIGNS_ENDPOINT}summary/`, { method: 'GET', params: { period } });

  const getSmsContactListsSummary = (): Promise<SmsContactListSummary> =>
    apiClient.request<SmsContactListSummary>(`${SMS_CONTACT_LISTS_ENDPOINT}summary/`, { method: 'GET' });

  const getSmsDoNotMessageSummary = (): Promise<SmsDoNotMessageSummary> =>
    apiClient.request<SmsDoNotMessageSummary>(`${SMS_DO_NOT_MESSAGE_ENDPOINT}summary/`, { method: 'GET' });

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
    const statuses = Array.isArray(params.status) ? params.status : params.status ? [params.status] : [];
    if (statuses.length) query.status = statuses.join(',');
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

  // --- Imported contact lists (sms_api.*_smscontactlist) ---
  type PageParams = { page?: number; page_size?: number; search?: string };
  const pageQuery = (params: PageParams) => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    return query;
  };
  /** A file goes as multipart; pasted text as a plain field. Never both. */
  const importBody = (source: SmsImportSource, extra: Record<string, string | boolean> = {}): FormData => {
    const form = new FormData();
    if (source.file) form.append('file', source.file);
    else form.append('text', source.text ?? '');
    if (source.add_leading_zero) form.append('add_leading_zero', 'true');
    for (const [key, value] of Object.entries(extra)) form.append(key, String(value));
    return form;
  };
  const getSmsContactLists = (params: PageParams = {}): Promise<PaginatedSmsContactLists> =>
    apiClient.request<PaginatedSmsContactLists>(SMS_CONTACT_LISTS_ENDPOINT, { method: 'GET', params: pageQuery(params) });
  const getSmsContactList = (id: number): Promise<SmsContactList> =>
    apiClient.request<SmsContactList>(`${SMS_CONTACT_LISTS_ENDPOINT}${id}/`, { method: 'GET' });
  const getSmsContacts = (id: number, params: PageParams = {}): Promise<PaginatedSmsContacts> =>
    apiClient.request<PaginatedSmsContacts>(`${SMS_CONTACT_LISTS_ENDPOINT}${id}/contacts/`, { method: 'GET', params: pageQuery(params) });
  /** What importing would do, for a new list (no `listId`) or when adding to one. Saves nothing. */
  const previewSmsImport = (source: SmsImportSource, listId?: number): Promise<SmsImportReport> =>
    apiClient.request<SmsImportReport>(
      listId ? `${SMS_CONTACT_LISTS_ENDPOINT}${listId}/import-preview/` : `${SMS_CONTACT_LISTS_ENDPOINT}import-preview/`,
      { method: 'POST', body: importBody(source) }
    );
  const createSmsContactList = (payload: SmsContactListCreatePayload): Promise<SmsContactList & { import: SmsImportReport }> =>
    apiClient.request<SmsContactList & { import: SmsImportReport }>(SMS_CONTACT_LISTS_ENDPOINT, {
      method: 'POST',
      body: importBody(payload, { name: payload.name, source: payload.source ?? '', consent_confirmed: payload.consent_confirmed })
    });
  const appendSmsContacts = (id: number, source: SmsImportSource, consentConfirmed: boolean): Promise<SmsImportReport> =>
    apiClient.request<SmsImportReport>(`${SMS_CONTACT_LISTS_ENDPOINT}${id}/import/`, {
      method: 'POST',
      body: importBody(source, { consent_confirmed: consentConfirmed })
    });
  const deleteSmsContactList = (id: number): Promise<void> =>
    apiClient.request<void>(`${SMS_CONTACT_LISTS_ENDPOINT}${id}/`, { method: 'DELETE' });

  // --- Do-not-message list (sms_api.*_smsdonotmessage) ---
  const getSmsDoNotMessage = (params: PageParams = {}): Promise<PaginatedSmsDoNotMessage> =>
    apiClient.request<PaginatedSmsDoNotMessage>(SMS_DO_NOT_MESSAGE_ENDPOINT, { method: 'GET', params: pageQuery(params) });
  const addSmsDoNotMessage = (payload: { phone: string; note?: string }): Promise<SmsDoNotMessageEntry> =>
    apiClient.request<SmsDoNotMessageEntry>(SMS_DO_NOT_MESSAGE_ENDPOINT, { method: 'POST', body: payload });
  const removeSmsDoNotMessage = (id: number): Promise<void> =>
    apiClient.request<void>(`${SMS_DO_NOT_MESSAGE_ENDPOINT}${id}/`, { method: 'DELETE' });

  return {
    getSmsLogs,
    getSmsLogsSummary,
    getSmsCampaignsSummary,
    getSmsContactListsSummary,
    getSmsDoNotMessageSummary,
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
    testSendSmsCampaign,
    getSmsContactLists,
    getSmsContactList,
    getSmsContacts,
    previewSmsImport,
    createSmsContactList,
    appendSmsContacts,
    deleteSmsContactList,
    getSmsDoNotMessage,
    addSmsDoNotMessage,
    removeSmsDoNotMessage
  };
};
