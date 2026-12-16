// File: /features/admin/smart-builder/stepCategoryHelpers.ts
export const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;
export type StatusFilter = 'all' | 'active' | 'inactive';

export const parsePositiveIntOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const parsePositiveInt = (value: unknown, fallback: number): number => {
  return parsePositiveIntOrNull(value) ?? fallback;
};

export const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

export const parseStatusFilter = (query: Record<string, unknown>): StatusFilter => {
  const raw = query.is_active ?? query.status;
  if (raw === 'true' || raw === 'active') return 'active';
  if (raw === 'false' || raw === 'inactive') return 'inactive';
  return 'all';
};

export interface StepCategoryFieldErrors {
  builder_step?: string;
  category?: string;
  categories?: string;
  include_descendants?: string;
  display_order?: string;
}

export const STEP_CATEGORY_ERROR_FIELDS: Array<keyof StepCategoryFieldErrors> = [
  'builder_step',
  'category',
  'categories',
  'include_descendants',
  'display_order'
];

export const extractStepCategoryFieldErrors = (err: unknown): StepCategoryFieldErrors => {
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

  const parsed: StepCategoryFieldErrors = {};
  for (const key of STEP_CATEGORY_ERROR_FIELDS) {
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
