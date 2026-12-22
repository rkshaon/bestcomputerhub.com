// File: /composables/useLiveVisitors.ts
import { onMounted, onUnmounted, ref } from 'vue';
import { useAnalyticsService } from '@/composables/useAnalyticsService';
import { extractErrorMessage } from '@/composables/useToast';
import { isEndpointMissing } from '@/utils/apiErrors';

const POLL_INTERVAL_MS = 30_000;

/**
 * Polls the live-visitor count (GET /api/v1/analytics/live-visitors/)
 * every 30s while the calling component is mounted, matching the
 * backend's ~90s presence window (three heartbeats of margin). Not
 * period-driven, so it lives outside useDashboardReports.
 */
export function useLiveVisitors() {
  const analyticsService = useAnalyticsService();

  const count = ref<number | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  let timer: ReturnType<typeof setInterval> | null = null;
  let isMounted = false;

  const startPolling = () => {
    if (timer === null) timer = setInterval(fetchLiveVisitors, POLL_INTERVAL_MS);
  };

  const stopPolling = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  const fetchLiveVisitors = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const data = await analyticsService.getLiveVisitors();
      count.value = data.count;
      // A manual retry that works after polling stopped resumes it.
      if (isMounted) startPolling();
    } catch (err: any) {
      if (isEndpointMissing(err)) {
        // The server has no live-visitor endpoint yet: polling it again
        // can only 404, so stop until the admin retries by hand.
        stopPolling();
        error.value = 'Live visitors is not available on this server yet.';
      } else {
        error.value = extractErrorMessage(err, 'Failed to load the live visitor count.');
      }
    } finally {
      isLoading.value = false;
    }
  };

  onMounted(() => {
    isMounted = true;
    fetchLiveVisitors();
    startPolling();
  });

  onUnmounted(() => {
    isMounted = false;
    stopPolling();
  });

  return {
    count,
    isLoading,
    error,
    fetchLiveVisitors
  };
}
