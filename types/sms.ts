// File: /types/sms.ts

/** Backend `SmsStatus`: 1 Pending, 2 Processing, 3 Sent (accepted by the gateway), 4 Failed. */
export type SmsStatus = 1 | 2 | 3 | 4;

/** Backend `SmsType`: what a message is for. */
export type SmsType = 'WELCOME' | 'PHONE_VERIFICATION' | 'CAMPAIGN' | 'TEST';

/** One row of `GET /api/v1/sms-logs/`. Gateway payloads are stored raw. */
/** `MASKED` sends with the sender ID, `NON_MASKED` without it (the gateway's own number). */
export type SmsSenderType = 'MASKED' | 'NON_MASKED';

export interface SmsLog {
  id: number;
  sms_type: string;
  status: SmsStatus;
  status_label: string;
  recipient: string;
  message: string;
  sender_type: SmsSenderType;
  provider: string;
  provider_message_id: string;
  provider_status: string;
  provider_response: Record<string, unknown>;
  delivery_report: Record<string, unknown>;
  delivery_checked_at: string | null;
  error_message: string;
  sent_at: string | null;
  related_user: number | null;
  created_by: number | null;
  created_by_name: string | null;
  /** The campaign this message belongs to, if any. */
  campaign?: number | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedSmsLogs {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsLog[];
}

export interface SmsLogQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** One or several statuses; sent comma-separated. */
  status?: SmsStatus | SmsStatus[];
  /** Only the messages of one campaign. */
  campaign?: number;
  /** Only one kind of message (welcome, verification, campaign, test). */
  sms_type?: SmsType;
}

export interface SendTestSmsPayload {
  phone: string;
  message: string;
  /** Defaults to `MASKED` on the server. */
  sender_type?: SmsSenderType;
}

/** SMS size as the backend counts it: GSM-7 or Unicode, and SMS parts. */
export interface SmsSize {
  characters: number;
  encoding: 'GSM-7' | 'Unicode';
  parts: number;
}

/** `/api/v1/sms-templates/` */
export interface SmsTemplate {
  id: number;
  name: string;
  body: string;
  size: SmsSize;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface SmsTemplatePayload {
  name: string;
  body: string;
}

export type SmsCampaignStatus = 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'COMPLETED' | 'CANCELLED';
/** `NONE` = no customers, only the imported lists. */
export type SmsAudienceType = 'ALL' | 'SELECTED' | 'NONE';

export interface SmsCampaignProgress {
  pending: number;
  in_progress: number;
  sent: number;
  failed: number;
  skipped: number;
  cancelled: number;
}

/** `/api/v1/sms-campaigns/` */
export interface SmsCampaign {
  id: number;
  name: string;
  template: number | null;
  message: string;
  sender_type: SmsSenderType;
  audience_type: SmsAudienceType;
  /** Customer profile ids when `audience_type` is `SELECTED`. */
  customers: number[];
  /** Imported contact list ids added to the audience. */
  contact_lists: number[];
  status: SmsCampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  total_recipients: number;
  /** Customers left out of the audience, by reason. */
  skipped: Record<string, number>;
  progress: SmsCampaignProgress;
  size: SmsSize;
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

export interface SmsCampaignPayload {
  name: string;
  template?: number | null;
  message: string;
  sender_type?: SmsSenderType;
  audience_type: SmsAudienceType;
  customers?: number[];
  contact_lists?: number[];
}

export interface SmsCampaignPreview {
  recipients: number;
  from_customers: number;
  from_lists: number;
  skipped: Record<string, number>;
  skipped_total: number;
  total_parts: number;
  samples: Array<{ phone: string; message: string } & SmsSize>;
  warnings: string[];
}

export interface PaginatedSmsTemplates {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsTemplate[];
}

export interface PaginatedSmsCampaigns {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsCampaign[];
}

/** `/api/v1/sms-contact-lists/` */
export interface SmsContactList {
  id: number;
  name: string;
  source: string;
  consent_confirmed: boolean;
  contact_count: number;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface SmsContact {
  id: number;
  phone: string;
  name: string;
}

/** What an import would do (preview) or did (create / append). */
export interface SmsImportReport {
  total_rows: number;
  valid: number;
  to_add: number;
  duplicates_in_file: number;
  /** Numbers saved by "add the missing leading 0". */
  leading_zero_added: number;
  already_in_list: number;
  do_not_message: number;
  already_customers: number;
  invalid: number;
  invalid_rows: Array<{ row: number; value: string; reason: string }>;
  samples: Array<{ phone: string; name: string }>;
}

/** The numbers to import: a CSV file, or pasted text. */
export interface SmsImportSource {
  file?: File | null;
  text?: string;
  /** Retry a number that is invalid as written with the leading 0 a spreadsheet may have removed. */
  add_leading_zero?: boolean;
}

export interface SmsContactListCreatePayload extends SmsImportSource {
  name: string;
  source?: string;
  consent_confirmed: boolean;
}

export interface SmsDoNotMessageEntry {
  id: number;
  phone: string;
  note: string;
  created_by: number | null;
  created_at: string;
}

export interface PaginatedSmsContactLists {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsContactList[];
}

export interface PaginatedSmsContacts {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsContact[];
}

export interface PaginatedSmsDoNotMessage {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsDoNotMessageEntry[];
}

/** Window of the summary cards; `today` starts at local midnight, `7d`/`30d` roll back from now. */
export type SmsSummaryPeriod = 'today' | '7d' | '30d' | 'all';

/** GET /api/v1/sms-logs/summary/ */
export interface SmsLogSummary {
  period: SmsSummaryPeriod;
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

/** GET /api/v1/sms-campaigns/summary/ */
export interface SmsCampaignSummary {
  period: SmsSummaryPeriod;
  total: number;
  by_status: Record<SmsCampaignStatus, number>;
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

/** GET /api/v1/sms-contact-lists/summary/ */
export interface SmsContactListSummary {
  lists: number;
  /** Imported numbers in the active lists. */
  contacts: number;
}

/** GET /api/v1/sms-do-not-message/summary/ */
export interface SmsDoNotMessageSummary {
  /** Numbers on the do-not-message list. */
  blocked: number;
  /** Active customers who opted out of promotional SMS. */
  customers_opted_out: number;
}
