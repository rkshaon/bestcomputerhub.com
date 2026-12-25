// File: /utils/companySettings.ts
import type { CompanySettingsFields, UpdateCompanySettingsPayload } from '../types/company-settings.ts';

export const COMPANY_SETTINGS_FIELDS: ReadonlyArray<keyof CompanySettingsFields> = [
  'name',
  'address',
  'phone',
  'email',
  'website',
  'tax_id_label',
  'tax_id',
  'invoice_footer_note'
];

/** Mirrors the backend limit; the backend remains the authority. */
export const COMPANY_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const COMPANY_LOGO_ACCEPT = 'image/png,image/jpeg';

/**
 * Minimal PATCH body: only fields that differ from the stored values,
 * trimmed. Returns an empty object when nothing changed.
 */
export const buildCompanySettingsPatch = (
  stored: CompanySettingsFields,
  form: CompanySettingsFields
): UpdateCompanySettingsPayload => {
  const patch: UpdateCompanySettingsPayload = {};
  for (const key of COMPANY_SETTINGS_FIELDS) {
    const next = (form[key] ?? '').trim();
    if (next !== (stored[key] ?? '').trim()) {
      patch[key] = next;
    }
  }
  return patch;
};

/** Client-side logo pre-check. Returns an error message or null. */
export const validateCompanyLogoFile = (file: { name: string; size: number }): string | null => {
  const extension = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
  if (!['png', 'jpg', 'jpeg'].includes(extension)) {
    return 'Logo must be a PNG or JPEG image.';
  }
  if (file.size > COMPANY_LOGO_MAX_BYTES) {
    return 'Logo is too large. Maximum size is 2 MB.';
  }
  return null;
};
