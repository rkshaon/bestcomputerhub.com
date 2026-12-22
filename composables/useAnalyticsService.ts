// File: /composables/useAnalyticsService.ts
import { useApiClient } from './useApiClient';
import type { LiveVisitorsReport, TrafficReport } from '@/types';

export const useAnalyticsService = () => {
  const apiClient = useApiClient();

  /**
   * Records a storefront visitor's presence: POST /api/v1/analytics/heartbeat/
   * Public endpoint; `sessionId` is anonymous and non-persistent (see
   * useVisitorPresence). Failures are swallowed by the caller, never
   * surfaced to a visitor.
   */
  const recordHeartbeat = (sessionId: string): Promise<void> =>
    apiClient.request<void>('/api/v1/analytics/heartbeat/', {
      method: 'POST',
      body: { session_id: sessionId }
    });

  /**
   * Live visitor count: GET /api/v1/analytics/live-visitors/ (staff only).
   */
  const getLiveVisitors = async (): Promise<LiveVisitorsReport> => {
    const response = await apiClient.request<
      { success?: boolean; data?: LiveVisitorsReport } & LiveVisitorsReport
    >('/api/v1/analytics/live-visitors/', { method: 'GET' });
    const payload = response?.data ?? response;
    return {
      count: Number(payload?.count ?? 0),
      as_of: payload?.as_of ?? new Date().toISOString()
    };
  };

  const normalizeTrafficPayload = (payload: any): TrafficReport => ({
    configured: Boolean(payload?.configured),
    error: payload?.error ?? null,
    period: payload?.period,
    total_sessions: Number(payload?.total_sessions ?? 0),
    conversion_rate: Number(payload?.conversion_rate ?? 0),
    channels: Array.isArray(payload?.channels) ? payload.channels : [],
    countries: Array.isArray(payload?.countries) ? payload.countries : []
  });

  /**
   * GA4 traffic/conversion/geography report: GET /api/v1/analytics/traffic/
   * The backend answers "not connected yet" as a 503 with a `configured:
   * false` body, not an empty error -- that body is real data, so a 503
   * here is read normally rather than rethrown. Any other failure still
   * throws for the caller's usual error handling.
   */
  const getTrafficReport = async (days: number = 30): Promise<TrafficReport> => {
    try {
      const response = await apiClient.request<
        { success?: boolean; data?: TrafficReport } & TrafficReport
      >('/api/v1/analytics/traffic/', {
        method: 'GET',
        query: { days }
      });
      return normalizeTrafficPayload(response?.data ?? response);
    } catch (err: any) {
      const status = err?.status || err?.statusCode || err?.response?.status;
      const body = err?.data;
      if (status === 503 && body && typeof body === 'object') {
        return normalizeTrafficPayload(body?.data ?? body);
      }
      throw err;
    }
  };

  return {
    recordHeartbeat,
    getLiveVisitors,
    getTrafficReport
  };
};
