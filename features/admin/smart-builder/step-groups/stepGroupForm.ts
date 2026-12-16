// File: /features/admin/smart-builder/step-groups/stepGroupForm.ts
// Pure helpers for the Step Groups page: query parsing and form error extraction.

export const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

export type StepGroupStatusFilter = 'all' | 'active' | 'inactive';

export const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const parsePositiveIntOrNull = (value: unknown): number | null => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

export const parseStatusFilter = (value: unknown): StepGroupStatusFilter =>
  value === 'active' || value === 'inactive' ? value : 'all';

export interface GroupFieldErrors {
  builder?: string;
  name?: string;
  display_order?: string;
  is_active?: string;
}

export const extractFieldErrors = (err: unknown): GroupFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};

  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);

  const parsed: GroupFieldErrors = {};
  const keys: Array<keyof GroupFieldErrors> = ['builder', 'name', 'display_order', 'is_active'];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string' && val[0].trim()) {
      parsed[key] = val[0].trim();
    } else if (typeof val === 'string' && val.trim()) {
      parsed[key] = val.trim();
    }
  }
  return parsed;
};
