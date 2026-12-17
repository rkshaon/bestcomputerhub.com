// File: /types/email.ts

/** Backend `EmailStatus`: 1 Pending, 2 Processing, 3 Sent, 4 Failed (the same values SMS uses). */
export type EmailStatus = 1 | 2 | 3 | 4;

/** Backend `EmailType`: what a message is for. */
export type EmailType =
  | 'WELCOME'
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGED'
  | 'ORDER_CONFIRMATION'
  | 'ORDER_CANCELLED'
  | 'ORDER_SHIPPED'
  | 'ORDER_PLACED_NOTIFICATION'
  | 'ORDER_CANCELLED_NOTIFICATION'
  | 'CAMPAIGN'
  | 'TEST';

/**
 * One row of `GET /api/v1/email-logs/`. Unlike the SMS gateway, direct SMTP
 * has no delivery-report endpoint to poll, so there is no `provider_response`,
 * `delivery_report` or `delivery_checked_at` here.
 */
export interface EmailLog {
  id: number;
  email_type: EmailType;
  email_type_label: string;
  status: EmailStatus;
  status_label: string;
  recipient: string;
  sender: string;
  subject: string;
  provider: string;
  provider_message_id: string;
  error_message: string;
  sent_at: string | null;
  related_user: number | null;
  /** The campaign this message belongs to, if any. */
  campaign: number | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedEmailLogs {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailLog[];
}

export interface EmailLogQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** One or several statuses; sent comma-separated. */
  status?: EmailStatus | EmailStatus[];
  /** Only the messages of one campaign. */
  campaign?: number;
  /** Only one kind of message. */
  email_type?: EmailType;
  provider?: string;
}

export interface SendTestEmailPayload {
  recipient: string;
  /** Defaults to a short test subject/message on the server. */
  subject?: string;
  body?: string;
}

/** `/api/v1/email-templates/` */
export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  body: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplatePayload {
  name: string;
  subject: string;
  body: string;
}

export interface EmailTemplatePreviewPayload {
  subject: string;
  body: string;
  first_name?: string;
  full_name?: string;
}

/** A subject/body rendered with a sample name. Sends and saves nothing. */
export interface EmailTemplatePreview {
  subject: string;
  body: string;
}

export interface PaginatedEmailTemplates {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailTemplate[];
}

export type EmailCampaignStatus = 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'COMPLETED' | 'CANCELLED';
/** `NONE` = no customers, only the imported lists. */
export type EmailAudienceType = 'ALL' | 'SELECTED' | 'NONE';

export interface EmailCampaignProgress {
  pending: number;
  in_progress: number;
  sent: number;
  failed: number;
  skipped: number;
  cancelled: number;
}

/** `/api/v1/email-campaigns/`. There is no delete: a campaign is cancelled and stays as a record. */
export interface EmailCampaign {
  id: number;
  name: string;
  template: number | null;
  subject: string;
  body: string;
  audience_type: EmailAudienceType;
  /** Customer profile ids when `audience_type` is `SELECTED`. */
  customers: number[];
  /** Imported contact list ids added to the audience. */
  contact_lists: number[];
  status: EmailCampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  total_recipients: number;
  /** Customers left out of the audience, by reason. */
  skipped: Record<string, number>;
  progress: EmailCampaignProgress;
  /** The sender (Celery Beat / worker) looks stopped: the next batch, or the scheduled start, is long overdue. */
  stalled?: boolean;
  /** Seconds the dispatcher is overdue; null when not stalled. */
  overdue_seconds?: number | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  /** Only on the response of `send`. */
  warnings?: string[];
}

export interface EmailCampaignPayload {
  name: string;
  template?: number | null;
  /** Required unless `template` is given (the template's own subject/body is copied). */
  subject?: string;
  body?: string;
  audience_type: EmailAudienceType;
  customers?: number[];
  contact_lists?: number[];
}

export interface EmailCampaignPreview {
  recipients: number;
  from_customers: number;
  from_lists: number;
  skipped: Record<string, number>;
  skipped_total: number;
  samples: Array<{ email: string; subject: string; body: string }>;
  warnings: string[];
}

export interface PaginatedEmailCampaigns {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailCampaign[];
}

/** `/api/v1/email-contact-lists/` */
export interface EmailContactList {
  id: number;
  name: string;
  source: string;
  consent_confirmed: boolean;
  contact_count: number;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface EmailContact {
  id: number;
  email: string;
  name: string;
}

/** What an import would do (preview) or did (create / append). No leading-zero concept: that is SMS-only. */
export interface EmailImportReport {
  total_rows: number;
  valid: number;
  to_add: number;
  duplicates_in_file: number;
  already_in_list: number;
  do_not_message: number;
  already_customers: number;
  invalid: number;
  invalid_rows: Array<{ row: number; value: string; reason: string }>;
  samples: Array<{ email: string; name: string }>;
}

/** The addresses to import: a CSV/.xlsx file, or pasted text. */
export interface EmailImportSource {
  file?: File | null;
  text?: string;
}

export interface EmailContactListCreatePayload extends EmailImportSource {
  name: string;
  source?: string;
  consent_confirmed: boolean;
}

export interface EmailDoNotMessageEntry {
  id: number;
  email: string;
  note: string;
  created_by: number | null;
  created_at: string;
}

export interface PaginatedEmailContactLists {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailContactList[];
}

export interface PaginatedEmailContacts {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailContact[];
}

export interface PaginatedEmailDoNotMessage {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmailDoNotMessageEntry[];
}

/** Window of the summary cards; the same values as `SmsSummaryPeriod`. */
export type EmailSummaryPeriod = 'today' | '7d' | '30d' | 'all';

/** GET /api/v1/email-logs/summary/ */
export interface EmailLogSummary {
  period: EmailSummaryPeriod;
  total: number;
  pending: number;
  processing: number;
  /** Pending plus processing. */
  in_progress: number;
  sent: number;
  failed: number;
  /** Failed / (sent + failed) in percent; null until something finished. */
  failure_rate: number | null;
}

/** GET /api/v1/email-campaigns/summary/ */
export interface EmailCampaignSummary {
  period: EmailSummaryPeriod;
  total: number;
  by_status: Record<EmailCampaignStatus, number>;
  next_scheduled_at: string | null;
  /** Campaigns whose dispatcher is overdue (Beat or the worker is probably stopped). */
  stalled?: number;
  /** Messages sent by campaigns in the period. */
  messages: {
    total: number;
    in_progress: number;
    sent: number;
    failed: number;
    failure_rate: number | null;
  };
}

/** GET /api/v1/email-contact-lists/summary/ */
export interface EmailContactListSummary {
  lists: number;
  /** Imported addresses in the active lists. */
  contacts: number;
}

/** GET /api/v1/email-do-not-message/summary/ */
export interface EmailDoNotMessageSummary {
  /** Addresses on the do-not-email list. */
  blocked: number;
  /** Active customers who opted out of promotional email (the shared SMS/email flag). */
  customers_opted_out: number;
}

/** GET/POST /api/v1/email/unsubscribe/ */
export interface EmailUnsubscribeResponse {
  email: string;
  unsubscribed?: boolean;
}
