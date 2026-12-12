// File: /composables/usePhoneVerification.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';

/** Length of the SMS code the backend sends (`sms_api.services.phone_verification`). */
export const PHONE_CODE_LENGTH = 6;
/** The backend allows a new code this long after the previous one. */
export const PHONE_CODE_RESEND_SECONDS = 120;

/**
 * Verify the signed-in user's phone with an SMS code.
 *  POST /api/v1/auth/phone-verification/request/  sends the code
 *  POST /api/v1/auth/phone-verification/confirm/  { code }
 * Both throw on failure; `errorMessage` holds the backend's message (wrong
 * code and attempts left, wait before resending, too many codes).
 */
export const usePhoneVerification = () => {
  const apiClient = useApiClient();

  const isSending = ref(false);
  const isConfirming = ref(false);
  const errorMessage = ref('');

  const requestCode = async (): Promise<void> => {
    isSending.value = true;
    errorMessage.value = '';
    try {
      await apiClient.request('/api/v1/auth/phone-verification/request/', { method: 'POST' });
    } catch (err) {
      errorMessage.value = extractErrorMessage(err, 'The code could not be sent.');
      throw err;
    } finally {
      isSending.value = false;
    }
  };

  const confirmCode = async (code: string): Promise<void> => {
    isConfirming.value = true;
    errorMessage.value = '';
    try {
      await apiClient.request('/api/v1/auth/phone-verification/confirm/', { method: 'POST', body: { code } });
    } catch (err) {
      errorMessage.value = extractErrorMessage(err, 'The code could not be checked.');
      throw err;
    } finally {
      isConfirming.value = false;
    }
  };

  return { isSending, isConfirming, errorMessage, requestCode, confirmCode };
};
