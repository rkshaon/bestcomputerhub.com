// Helpers for deleting several categories at once. The backend decides what
// can be deleted (the same rule as deleting one category); this only builds
// the request and words the answer.

export const BULK_DELETE_MAX_IDS = 100;

export interface BulkDeleteItem {
  id: number;
  name: string;
}

export interface BulkDeleteSkippedItem extends BulkDeleteItem {
  reasons: Record<string, string>;
}

export interface BulkDeleteResult {
  dry_run: boolean;
  deleted: BulkDeleteItem[];
  skipped: BulkDeleteSkippedItem[];
  not_found: number[];
  deleted_count: number;
  skipped_count: number;
}

const REASON_LABELS: Record<string, string> = {
  featured: 'Featured category - remove it from featured first',
  subcategories: 'Has active subcategories',
  products: 'Has active products',
  blog_posts: 'Has active blog posts',
  suppliers: 'Has active suppliers',
  builder_steps: 'Used by a System Builder step',
};

// A short label for one blocking reason. A reason this app does not know yet
// falls back to the backend's own message so it is never hidden.
export function describeDeleteReason(key: string, backendMessage = ''): string {
  return REASON_LABELS[key] || backendMessage || key;
}

export function describeSkipped(item: BulkDeleteSkippedItem): string[] {
  return Object.entries(item.reasons || {}).map(([key, message]) => describeDeleteReason(key, message));
}

// Why a selection cannot be sent at all, or '' when it can.
export function describeBulkDeleteBlock(selectedCount: number): string {
  if (selectedCount > BULK_DELETE_MAX_IDS) {
    return `Select at most ${BULK_DELETE_MAX_IDS} categories to delete at once (you selected ${selectedCount}).`;
  }
  return '';
}

function plural(count: number): string {
  return count === 1 ? 'category' : 'categories';
}

// The message shown once the delete has run.
export function summarizeBulkDelete(result: Pick<BulkDeleteResult, 'deleted_count' | 'skipped_count' | 'not_found'>): string {
  const deleted = result.deleted_count || 0;
  const skipped = result.skipped_count || 0;
  const missing = (result.not_found || []).length;
  const parts: string[] = [];

  parts.push(deleted ? `Deleted ${deleted} ${plural(deleted)}.` : 'No categories were deleted.');
  if (skipped) parts.push(`${skipped} could not be deleted.`);
  if (missing) parts.push(`${missing} no longer ${missing === 1 ? 'exists' : 'exist'}.`);
  return parts.join(' ');
}
