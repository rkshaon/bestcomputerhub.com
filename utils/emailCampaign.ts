// File: /utils/emailCampaign.ts

/**
 * Email campaigns reuse `utils/smsCampaign.ts` directly (status labels, variants,
 * audience label, Dhaka-time formatting, progress counts, summary periods and
 * failure rate) since `EmailCampaignStatus`/`EmailCampaignProgress`/`EmailSummaryPeriod`
 * are structurally identical to their SMS counterparts. The only thing email-specific
 * is the skip-reason set, which differs from SMS's (`email_api/constants.py`'s `SkipReason`).
 */
export const EMAIL_SKIP_REASON_LABELS: Record<string, string> = {
  OPTED_OUT: 'Opted out of promotional email',
  INACTIVE: 'Inactive customer',
  NO_EMAIL: 'No email address',
  INVALID_EMAIL: 'Invalid email address',
  DUPLICATE: 'Same address as another recipient',
  DO_NOT_MESSAGE: 'On the do-not-message list'
};
