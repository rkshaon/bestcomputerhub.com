// File: /composables/usePhoneVerificationHistory.ts
import { useApiClient } from './useApiClient';
import type { PaginatedResponse } from '@/types';

/** One code that was sent. The code itself is never returned by the backend. */
export interface PhoneVerificationRecord {
  id: number;
  user: number;
  phone: string;
  attempts: number;
  expires_at: string;
  verified_at: string | null;
  created_at: string;
  status: 'VERIFIED' | 'PENDING' | 'EXPIRED' | 'LOCKED';
}

/** Staff-only, read-only: GET /api/v1/phone-verifications/?user=<id> (needs `sms_api.view_phoneverification`). */
export const usePhoneVerificationHistory = () => {
  const apiClient = useApiClient();

  const getHistory = (userId: number | string, page = 1, pageSize = 10) =>
    apiClient.request<PaginatedResponse<PhoneVerificationRecord>>('/api/v1/phone-verifications/', {
      query: { user: userId, page, page_size: pageSize }
    });

  return { getHistory };
};
