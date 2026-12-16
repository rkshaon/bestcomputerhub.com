// File: /composables/useOngoingSmsCampaigns.ts
import { ref, computed } from 'vue';
import type { SmsCampaign } from '@/types';
import { useSmsService } from '@/composables/useSmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';

/** Campaigns that are going out right now (status `SENDING`), shared by the sidebar and the SMS pages. */
export const ongoingSmsCampaigns = ref<SmsCampaign[]>([]);

const POLL_MS = 20000;
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;

export const useOngoingSmsCampaigns = () => {
  const smsService = useSmsService();
  const { hasPermission } = useAdminPermissions();

  const canView = computed(() => hasPermission('sms_api.view_smscampaign'));
  const count = computed(() => ongoingSmsCampaigns.value.length);

  const stopPolling = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  /** Read the sending campaigns now; keep refreshing every 20 s only while something is sending. */
  const refresh = async (): Promise<void> => {
    if (!import.meta.client || inFlight) return;
    if (!canView.value) {
      ongoingSmsCampaigns.value = [];
      stopPolling();
      return;
    }
    inFlight = true;
    try {
      const res = await smsService.getSmsCampaigns({ status: 'SENDING', page_size: 20 });
      ongoingSmsCampaigns.value = res.results;
    } catch {
      // A failed read must never break the admin layout; keep the last known state.
    } finally {
      inFlight = false;
    }
    stopPolling();
    if (ongoingSmsCampaigns.value.length > 0) schedule();
  };

  // A hidden tab skips the request and checks again later.
  function schedule() {
    timer = setTimeout(() => (document.hidden ? schedule() : refresh()), POLL_MS);
  }

  return { ongoing: ongoingSmsCampaigns, count, canView, refresh, stopPolling };
};
