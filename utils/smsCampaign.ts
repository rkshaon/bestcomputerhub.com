// File: /utils/smsCampaign.ts
import type { SmsCampaignStatus } from '@/types';

export const CAMPAIGN_STATUS_LABELS: Record<SmsCampaignStatus, string> = {
  DRAFT: 'Draft',
  SCHEDULED: 'Scheduled',
  SENDING: 'Sending',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled'
};

export const campaignStatusVariant = (status: SmsCampaignStatus): 'secondary' | 'info' | 'warning' | 'success' | 'error' =>
  ({ DRAFT: 'secondary', SCHEDULED: 'info', SENDING: 'warning', COMPLETED: 'success', CANCELLED: 'error' } as const)[status];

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
