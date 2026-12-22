// File: /composables/useEmailService.ts
import { useApiClient } from './useApiClient';
import type {
  EmailCampaign,
  EmailCampaignPayload,
  EmailCampaignPreview,
  EmailCampaignSummary,
  EmailContactList,
  EmailContactListCreatePayload,
  EmailContactListSummary,
  EmailDoNotMessageEntry,
  EmailDoNotMessageSummary,
  EmailImportReport,
  EmailImportSource,
  EmailLog,
  EmailLogQueryParams,
  EmailLogSummary,
  EmailSummaryPeriod,
  EmailTemplate,
  EmailTemplatePayload,
  EmailTemplatePreview,
  EmailTemplatePreviewPayload,
  EmailType,
  EmailUnsubscribeResponse,
  PaginatedEmailCampaigns,
  PaginatedEmailContactLists,
  PaginatedEmailContacts,
  PaginatedEmailDoNotMessage,
  PaginatedEmailLogs,
  PaginatedEmailTemplates,
  SendTestEmailPayload
} from '@/types';

const EMAIL_LOGS_ENDPOINT = '/api/v1/email-logs/';
const EMAIL_TEMPLATES_ENDPOINT = '/api/v1/email-templates/';
const EMAIL_CAMPAIGNS_ENDPOINT = '/api/v1/email-campaigns/';
const EMAIL_CONTACT_LISTS_ENDPOINT = '/api/v1/email-contact-lists/';
const EMAIL_DO_NOT_MESSAGE_ENDPOINT = '/api/v1/email-do-not-message/';
const EMAIL_UNSUBSCRIBE_ENDPOINT = '/api/v1/email/unsubscribe/';

/**
 * Admin email gateway: the email log, a staff test send, templates, bulk
 * campaigns, imported contact lists and the do-not-email list (mirrors
 * `useSmsService`). Sending happens in the backend (Celery); a new log
 * starts Pending. The public unsubscribe endpoint lives here too, since it
 * is part of the same backend app.
 */
export const useEmailService = () => {
  const apiClient = useApiClient();

  const getEmailLogs = async (params: EmailLogQueryParams = {}): Promise<PaginatedEmailLogs> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    const statuses = Array.isArray(params.status) ? params.status : params.status ? [params.status] : [];
    if (statuses.length) query.status = statuses.join(',');
    if (params.campaign) query.campaign = params.campaign;
    if (params.email_type) query.email_type = params.email_type;
    if (params.provider?.trim()) query.provider = params.provider.trim();

    const data = await apiClient.request<PaginatedEmailLogs>(EMAIL_LOGS_ENDPOINT, { method: 'GET', params: query });
    return {
      count: data?.count ?? 0,
      next: data?.next ?? null,
      previous: data?.previous ?? null,
      results: data?.results ?? []
    };
  };

  const sendTestEmail = (payload: SendTestEmailPayload): Promise<EmailLog> =>
    apiClient.request<EmailLog>(`${EMAIL_LOGS_ENDPOINT}send-test/`, { method: 'POST', body: payload });

  /** Counts for the summary cards; follows the list's search, campaign, type and provider filters, not its status. */
  const getEmailLogsSummary = (params: { period: EmailSummaryPeriod; search?: string; campaign?: number; email_type?: EmailType; provider?: string }): Promise<EmailLogSummary> => {
    const query: Record<string, string | number> = { period: params.period };
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.campaign) query.campaign = params.campaign;
    if (params.email_type) query.email_type = params.email_type;
    if (params.provider?.trim()) query.provider = params.provider.trim();
    return apiClient.request<EmailLogSummary>(`${EMAIL_LOGS_ENDPOINT}summary/`, { method: 'GET', params: query });
  };

  const getEmailCampaignsSummary = (period: EmailSummaryPeriod): Promise<EmailCampaignSummary> =>
    apiClient.request<EmailCampaignSummary>(`${EMAIL_CAMPAIGNS_ENDPOINT}summary/`, { method: 'GET', params: { period } });

  const getEmailContactListsSummary = (): Promise<EmailContactListSummary> =>
    apiClient.request<EmailContactListSummary>(`${EMAIL_CONTACT_LISTS_ENDPOINT}summary/`, { method: 'GET' });

  const getEmailDoNotMessageSummary = (): Promise<EmailDoNotMessageSummary> =>
    apiClient.request<EmailDoNotMessageSummary>(`${EMAIL_DO_NOT_MESSAGE_ENDPOINT}summary/`, { method: 'GET' });

  // --- Templates (email_api.*_emailtemplate) ---
  const getEmailTemplates = (params: { page?: number; page_size?: number; search?: string } = {}): Promise<PaginatedEmailTemplates> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    return apiClient.request<PaginatedEmailTemplates>(EMAIL_TEMPLATES_ENDPOINT, { method: 'GET', params: query });
  };
  const getEmailTemplate = (id: number): Promise<EmailTemplate> =>
    apiClient.request<EmailTemplate>(`${EMAIL_TEMPLATES_ENDPOINT}${id}/`, { method: 'GET' });
  const createEmailTemplate = (payload: EmailTemplatePayload): Promise<EmailTemplate> =>
    apiClient.request<EmailTemplate>(EMAIL_TEMPLATES_ENDPOINT, { method: 'POST', body: payload });
  const updateEmailTemplate = (id: number, payload: Partial<EmailTemplatePayload>): Promise<EmailTemplate> =>
    apiClient.request<EmailTemplate>(`${EMAIL_TEMPLATES_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
  const deleteEmailTemplate = (id: number): Promise<void> =>
    apiClient.request<void>(`${EMAIL_TEMPLATES_ENDPOINT}${id}/`, { method: 'DELETE' });
  /** Render a subject/body with a sample name. Sends nothing and saves nothing. */
  const previewEmailTemplate = (payload: EmailTemplatePreviewPayload): Promise<EmailTemplatePreview> =>
    apiClient.request<EmailTemplatePreview>(`${EMAIL_TEMPLATES_ENDPOINT}preview/`, { method: 'POST', body: payload });

  // --- Campaigns (email_api.*_emailcampaign; send/cancel/test-send need email_api.send_email_campaign) ---
  const getEmailCampaigns = (params: { page?: number; page_size?: number; search?: string; status?: string } = {}): Promise<PaginatedEmailCampaigns> => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    // Exact-match filter on the backend: never send a comma-joined list here (unlike the SMS log's status filter).
    if (params.status && params.status !== 'all') query.status = params.status;
    return apiClient.request<PaginatedEmailCampaigns>(EMAIL_CAMPAIGNS_ENDPOINT, { method: 'GET', params: query });
  };
  const getEmailCampaign = (id: number | string): Promise<EmailCampaign> =>
    apiClient.request<EmailCampaign>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/`, { method: 'GET' });
  const createEmailCampaign = (payload: EmailCampaignPayload): Promise<EmailCampaign> =>
    apiClient.request<EmailCampaign>(EMAIL_CAMPAIGNS_ENDPOINT, { method: 'POST', body: payload });
  const updateEmailCampaign = (id: number, payload: Partial<EmailCampaignPayload>): Promise<EmailCampaign> =>
    apiClient.request<EmailCampaign>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/`, { method: 'PATCH', body: payload });
  /** Who would get the message right now (draft or scheduled campaigns). Sends nothing. */
  const previewEmailCampaign = (id: number): Promise<EmailCampaignPreview> =>
    apiClient.request<EmailCampaignPreview>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/preview/`, { method: 'GET' });
  /** Send now, or schedule with `scheduledAt` (`YYYY-MM-DDTHH:mm`, read in the campaign timezone, Dhaka by default). */
  const sendEmailCampaign = (id: number, scheduledAt?: string | null): Promise<EmailCampaign> =>
    apiClient.request<EmailCampaign>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/send/`, {
      method: 'POST',
      body: scheduledAt ? { scheduled_at: scheduledAt } : {}
    });
  const cancelEmailCampaign = (id: number): Promise<EmailCampaign> =>
    apiClient.request<EmailCampaign>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/cancel/`, { method: 'POST' });
  const testSendEmailCampaign = (id: number, email: string): Promise<EmailLog> =>
    apiClient.request<EmailLog>(`${EMAIL_CAMPAIGNS_ENDPOINT}${id}/test-send/`, { method: 'POST', body: { email } });

  // --- Imported contact lists (email_api.*_emailcontactlist) ---
  type PageParams = { page?: number; page_size?: number; search?: string };
  const pageQuery = (params: PageParams) => {
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.page_size) query.page_size = params.page_size;
    if (params.search?.trim()) query.search = params.search.trim();
    return query;
  };
  /** A file goes as multipart; pasted text as a plain field. Never both. */
  const importBody = (source: EmailImportSource, extra: Record<string, string | boolean> = {}): FormData => {
    const form = new FormData();
    if (source.file) form.append('file', source.file);
    else form.append('text', source.text ?? '');
    for (const [key, value] of Object.entries(extra)) form.append(key, String(value));
    return form;
  };
  const getEmailContactLists = (params: PageParams = {}): Promise<PaginatedEmailContactLists> =>
    apiClient.request<PaginatedEmailContactLists>(EMAIL_CONTACT_LISTS_ENDPOINT, { method: 'GET', params: pageQuery(params) });
  const getEmailContactList = (id: number): Promise<EmailContactList> =>
    apiClient.request<EmailContactList>(`${EMAIL_CONTACT_LISTS_ENDPOINT}${id}/`, { method: 'GET' });
  const getEmailContacts = (id: number, params: PageParams = {}): Promise<PaginatedEmailContacts> =>
    apiClient.request<PaginatedEmailContacts>(`${EMAIL_CONTACT_LISTS_ENDPOINT}${id}/contacts/`, { method: 'GET', params: pageQuery(params) });
  /** What importing would do, for a new list (no `listId`) or when adding to one. Saves nothing. */
  const previewEmailImport = (source: EmailImportSource, listId?: number): Promise<EmailImportReport> =>
    apiClient.request<EmailImportReport>(
      listId ? `${EMAIL_CONTACT_LISTS_ENDPOINT}${listId}/import-preview/` : `${EMAIL_CONTACT_LISTS_ENDPOINT}import-preview/`,
      { method: 'POST', body: importBody(source) }
    );
  const createEmailContactList = (payload: EmailContactListCreatePayload): Promise<EmailContactList & { import: EmailImportReport }> =>
    apiClient.request<EmailContactList & { import: EmailImportReport }>(EMAIL_CONTACT_LISTS_ENDPOINT, {
      method: 'POST',
      body: importBody(payload, { name: payload.name, source: payload.source ?? '', consent_confirmed: payload.consent_confirmed })
    });
  const appendEmailContacts = (id: number, source: EmailImportSource, consentConfirmed: boolean): Promise<EmailImportReport> =>
    apiClient.request<EmailImportReport>(`${EMAIL_CONTACT_LISTS_ENDPOINT}${id}/import/`, {
      method: 'POST',
      body: importBody(source, { consent_confirmed: consentConfirmed })
    });
  const deleteEmailContactList = (id: number): Promise<void> =>
    apiClient.request<void>(`${EMAIL_CONTACT_LISTS_ENDPOINT}${id}/`, { method: 'DELETE' });

  // --- Do-not-email list (email_api.*_emaildonotmessage) ---
  const getEmailDoNotMessage = (params: PageParams = {}): Promise<PaginatedEmailDoNotMessage> =>
    apiClient.request<PaginatedEmailDoNotMessage>(EMAIL_DO_NOT_MESSAGE_ENDPOINT, { method: 'GET', params: pageQuery(params) });
  const addEmailDoNotMessage = (payload: { email: string; note?: string }): Promise<EmailDoNotMessageEntry> =>
    apiClient.request<EmailDoNotMessageEntry>(EMAIL_DO_NOT_MESSAGE_ENDPOINT, { method: 'POST', body: payload });
  const removeEmailDoNotMessage = (id: number): Promise<void> =>
    apiClient.request<void>(`${EMAIL_DO_NOT_MESSAGE_ENDPOINT}${id}/`, { method: 'DELETE' });

  // --- Public one-click unsubscribe (no auth; AllowAny on the backend) ---
  // Both requests are `isPublic`: the link is opened by anyone, including a
  // signed-in visitor, and the token is the only credential. Without it the
  // visitor's own Authorization header is sent, so an invalid or expired link
  // (or an expired access token) comes back as a 401 and the client signs them
  // out and redirects to login instead of showing the error.
  /** The address a token names, for the storefront confirmation page to show before the user confirms. Changes nothing. */
  const getEmailUnsubscribeStatus = (token: string): Promise<EmailUnsubscribeResponse> =>
    apiClient.request<EmailUnsubscribeResponse>(EMAIL_UNSUBSCRIBE_ENDPOINT, { method: 'GET', params: { token }, isPublic: true });
  /** Unsubscribe the token's address: the shared opt-out flag for a matching customer, or a do-not-email entry otherwise. */
  const confirmEmailUnsubscribe = (token: string): Promise<EmailUnsubscribeResponse> =>
    apiClient.request<EmailUnsubscribeResponse>(EMAIL_UNSUBSCRIBE_ENDPOINT, { method: 'POST', body: { token }, isPublic: true });

  return {
    getEmailLogs,
    getEmailLogsSummary,
    getEmailCampaignsSummary,
    getEmailContactListsSummary,
    getEmailDoNotMessageSummary,
    sendTestEmail,
    getEmailTemplates,
    getEmailTemplate,
    createEmailTemplate,
    updateEmailTemplate,
    deleteEmailTemplate,
    previewEmailTemplate,
    getEmailCampaigns,
    getEmailCampaign,
    createEmailCampaign,
    updateEmailCampaign,
    previewEmailCampaign,
    sendEmailCampaign,
    cancelEmailCampaign,
    testSendEmailCampaign,
    getEmailContactLists,
    getEmailContactList,
    getEmailContacts,
    previewEmailImport,
    createEmailContactList,
    appendEmailContacts,
    deleteEmailContactList,
    getEmailDoNotMessage,
    addEmailDoNotMessage,
    removeEmailDoNotMessage,
    getEmailUnsubscribeStatus,
    confirmEmailUnsubscribe
  };
};
