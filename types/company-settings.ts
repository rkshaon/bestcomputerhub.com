// File: /types/company-settings.ts

/**
 * Values the backend actually prints on invoices and emails: the stored
 * value when set, else the server's own fallback.
 * Backend: /api/v1/company-settings/
 */
export interface CompanySettingsEffective {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  tax_id_label: string;
  tax_id: string;
  invoice_footer_note: string;
  has_logo: boolean;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  tax_id_label: string;
  tax_id: string;
  invoice_footer_note: string;
  logo_url: string | null;
  effective: CompanySettingsEffective;
  updated_at: string;
}

/** The text fields an admin can edit. */
export type CompanySettingsFields = Pick<
  CompanySettings,
  | 'name'
  | 'address'
  | 'phone'
  | 'email'
  | 'website'
  | 'tax_id_label'
  | 'tax_id'
  | 'invoice_footer_note'
>;

export type UpdateCompanySettingsPayload = Partial<CompanySettingsFields>;
