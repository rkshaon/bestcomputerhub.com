// File: /composables/useOngoingEmailCampaigns.ts
import { ref, computed } from 'vue';
import type { EmailCampaign } from '@/types';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';

/** Campaigns that are going out right now (status `SENDING`), shared by the sidebar and the email pages. Twin of `useOngoingSmsCampaigns`. */
export const ongoingEmailCampaigns = ref<EmailCampaign[]>([]);

const POLL_MS = 20000;
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;

export const useOngoingEmailCampaigns = () => {
  const emailService = useEmailService();
  const { hasPermission } = useAdminPermissions();

  const canView = computed(() => hasPermission('email_api.view_emailcampaign'));
  const count = computed(() => ongoingEmailCampaigns.value.length);

  const stopPolling = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  /** Read the sending campaigns now; keep refreshing every 20 s only while something is sending. */
  const refresh = async (): Promise<void> => {
    if (!import.meta.client || inFlight) return;
    if (!canView.value) {
      ongoingEmailCampaigns.value = [];
      stopPolling();
      return;
    }
    inFlight = true;
    try {
      const res = await emailService.getEmailCampaigns({ status: 'SENDING', page_size: 20 });
      ongoingEmailCampaigns.value = res.results;
    } catch {
      // A failed read must never break the admin layout; keep the last known state.
    } finally {
      inFlight = false;
    }
    stopPolling();
    if (ongoingEmailCampaigns.value.length > 0) schedule();
  };

  // A hidden tab skips the request and checks again later.
  function schedule() {
    timer = setTimeout(() => (document.hidden ? schedule() : refresh()), POLL_MS);
  }

  return { ongoing: ongoingEmailCampaigns, count, canView, refresh, stopPolling };
};
