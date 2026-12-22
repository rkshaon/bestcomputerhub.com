// File: /composables/useLiveVisitors.ts
import { onMounted, onUnmounted, ref } from 'vue';
import { useAnalyticsService } from '@/composables/useAnalyticsService';
import { extractErrorMessage } from '@/composables/useToast';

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

  const fetchLiveVisitors = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const data = await analyticsService.getLiveVisitors();
      count.value = data.count;
    } catch (err: any) {
      error.value = extractErrorMessage(err, 'Failed to load the live visitor count.');
    } finally {
      isLoading.value = false;
    }
  };

  onMounted(() => {
    fetchLiveVisitors();
    timer = setInterval(fetchLiveVisitors, POLL_INTERVAL_MS);
  });

  onUnmounted(() => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  });

  return {
    count,
    isLoading,
    error,
    fetchLiveVisitors
  };
}
