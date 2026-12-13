// File: /types/sms.ts

/** Backend `SmsStatus`: 1 Pending, 2 Processing, 3 Sent (accepted by the gateway), 4 Failed. */
export type SmsStatus = 1 | 2 | 3 | 4;

/** One row of `GET /api/v1/sms-logs/`. Gateway payloads are stored raw. */
export interface SmsLog {
  id: number;
  sms_type: string;
  status: SmsStatus;
  status_label: string;
  recipient: string;
  message: string;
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
  status?: SmsStatus;
  /** Only the messages of one campaign. */
  campaign?: number;
}

export interface SendTestSmsPayload {
  phone: string;
  message: string;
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
export type SmsAudienceType = 'ALL' | 'SELECTED';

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
  audience_type: SmsAudienceType;
  /** Customer profile ids when `audience_type` is `SELECTED`. */
  customers: number[];
  status: SmsCampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  total_recipients: number;
  /** Customers left out of the audience, by reason. */
  skipped: Record<string, number>;
  progress: SmsCampaignProgress;
  size: SmsSize;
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
  audience_type: SmsAudienceType;
  customers?: number[];
}

export interface SmsCampaignPreview {
  recipients: number;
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
