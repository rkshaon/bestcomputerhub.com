// File: /composables/useCompanySettingsService.ts
import { useApiClient } from './useApiClient';
import type { CompanySettings, UpdateCompanySettingsPayload } from '@/types';

const COMPANY_SETTINGS_ENDPOINT = '/api/v1/company-settings/';
const COMPANY_LOGO_ENDPOINT = '/api/v1/company-settings/logo/';

/**
 * Admin management of the company details the backend prints on invoices
 * and email footers. The backend resolves what is printed (`effective`);
 * this service only reads and writes the stored values and the logo.
 */
export const useCompanySettingsService = () => {
  const apiClient = useApiClient();

  const getSettings = (): Promise<CompanySettings> =>
    apiClient.request<CompanySettings>(COMPANY_SETTINGS_ENDPOINT, { method: 'GET' });

  const updateSettings = (payload: UpdateCompanySettingsPayload): Promise<CompanySettings> =>
    apiClient.request<CompanySettings>(COMPANY_SETTINGS_ENDPOINT, {
      method: 'PATCH',
      body: payload
    });

  const uploadLogo = (file: File): Promise<CompanySettings> => {
    const formData = new FormData();
    formData.append('logo', file);
    return apiClient.request<CompanySettings>(COMPANY_LOGO_ENDPOINT, {
      method: 'POST',
      body: formData
    });
  };

  const removeLogo = (): Promise<CompanySettings> =>
    apiClient.request<CompanySettings>(COMPANY_LOGO_ENDPOINT, { method: 'DELETE' });

  return { getSettings, updateSettings, uploadLogo, removeLogo };
};
