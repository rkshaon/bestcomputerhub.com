// File: /features/admin/smart-builder/builders/builderForm.ts

export interface BuilderFieldErrors {
  name?: string;
  slug?: string;
  description?: string;
  is_active?: string;
}

/** Pull the first message per builder field out of a DRF-style error payload. */
export const extractFieldErrors = (err: unknown): BuilderFieldErrors => {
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

  const parsed: BuilderFieldErrors = {};
  const keys: Array<keyof BuilderFieldErrors> = ['name', 'slug', 'description', 'is_active'];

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
