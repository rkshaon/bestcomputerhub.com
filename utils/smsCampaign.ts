// File: /utils/smsCampaign.ts
import type { SmsCampaign, SmsCampaignStatus, SmsSenderType, SmsSummaryPeriod } from '@/types';

export const CAMPAIGN_STATUS_LABELS: Record<SmsCampaignStatus, string> = {
  DRAFT: 'Draft',
  SCHEDULED: 'Scheduled',
  SENDING: 'Sending',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled'
};

export const SENDER_TYPE_LABELS: Record<SmsSenderType, string> = {
  MASKED: 'Masked',
  NON_MASKED: 'Non-masked'
};

export const SENDER_TYPE_HINTS: Record<SmsSenderType, string> = {
  MASKED: 'Sent with the store\'s sender name.',
  NON_MASKED: 'Sent without a sender name, so it arrives from the gateway\'s own number.'
};

export const campaignStatusVariant = (status: SmsCampaignStatus): 'secondary' | 'info' | 'warning' | 'success' | 'error' =>
  ({ DRAFT: 'secondary', SCHEDULED: 'info', SENDING: 'warning', COMPLETED: 'success', CANCELLED: 'error' } as const)[status];

/** The audience of a campaign in a few words, for the list and the detail page. */
export const audienceLabel = (campaign: { audience_type: string; customers: number[]; contact_lists?: number[] }): string => {
  const parts: string[] = [];
  if (campaign.audience_type === 'ALL') parts.push('All customers');
  else if (campaign.audience_type === 'SELECTED') parts.push(`${campaign.customers.length} selected customers`);
  const lists = campaign.contact_lists?.length ?? 0;
  if (lists) parts.push(`${lists} imported ${lists === 1 ? 'list' : 'lists'}`);
  return parts.join(' + ') || '—';
};

/** Campaign times are shown in Dhaka time, which is also how a schedule time is read. */
export const formatCampaignTime = (value?: string | null): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return (
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d) + ' (Dhaka)'
  );
};

/** Messages already handled (sent, failed or being sent) out of `total_recipients`. */
export const campaignDoneCount = (campaign: Pick<SmsCampaign, 'progress'>): number =>
  campaign.progress.sent + campaign.progress.failed + campaign.progress.in_progress;

/** 0-100 for a progress bar. */
export const campaignDonePercent = (campaign: Pick<SmsCampaign, 'progress' | 'total_recipients'>): number =>
  campaign.total_recipients > 0 ? Math.min(100, Math.round((campaignDoneCount(campaign) / campaign.total_recipients) * 100)) : 0;

export const SUMMARY_PERIODS: Array<{ value: SmsSummaryPeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'all', label: 'All time' }
];

export const DEFAULT_SUMMARY_PERIOD: SmsSummaryPeriod = '7d';

/** A `?period=` value from the URL, or the default when it is missing or unknown. */
export const parseSummaryPeriod = (value: unknown): SmsSummaryPeriod => {
  const raw = Array.isArray(value) ? value[0] : value;
  return SUMMARY_PERIODS.some((p) => p.value === raw) ? (raw as SmsSummaryPeriod) : DEFAULT_SUMMARY_PERIOD;
};

/** "12.5% failed", or an em dash while nothing has finished. */
export const formatFailureRate = (rate: number | null): string => (rate === null ? '—' : `${rate}% failed`);

/** "20 minutes", "3 hours", "2 days" for how long a campaign has been overdue. */
export const formatOverdue = (seconds: number | null | undefined): string => {
  const minutes = Math.max(1, Math.round((seconds ?? 0) / 60));
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'}`;
  const days = Math.round(hours / 24);
  return `${days} days`;
};
