// File: /features/admin/smart-builder/steps/stepForm.ts
// Pure parsing and error helpers for the Builder Steps create/edit form.

export const parsePositiveIntOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export interface StepFieldErrors {
  builder?: string;
  group?: string;
  name?: string;
  slug?: string;
  description?: string;
  display_order?: string;
  is_required?: string;
  minimum_quantity?: string;
  maximum_quantity?: string;
  is_active?: string;
}

const STEP_ERROR_FIELDS: Array<keyof StepFieldErrors> = [
  'builder',
  'group',
  'name',
  'slug',
  'description',
  'display_order',
  'is_required',
  'minimum_quantity',
  'maximum_quantity',
  'is_active'
];

export const extractStepFieldErrors = (err: unknown): StepFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload =
    anyErr?.data ||
    anyErr?.response?._data ||
    anyErr?.response?.data;

  if (!payload || typeof payload !== 'object') {
    return {};
  }

  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);

  const parsed: StepFieldErrors = {};
  for (const key of STEP_ERROR_FIELDS) {
    const val = source[key];
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string' && val[0].trim()) {
      parsed[key] = val[0].trim();
    } else if (typeof val === 'string' && val.trim()) {
      parsed[key] = val.trim();
    }
  }
  return parsed;
};

export const parseOptionalNonNegativeInt = (
  raw: string
): { valid: boolean; provided: boolean; value?: number } => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, provided: false };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, provided: true };
  }
  const num = parseInt(trimmed, 10);
  if (!Number.isSafeInteger(num) || num < 0) {
    return { valid: false, provided: true };
  }
  return { valid: true, provided: true, value: num };
};
