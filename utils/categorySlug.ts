// File: /utils/categorySlug.ts

/**
 * Preview of the slug the backend generates for a category name. Mirrors
 * Django's `slugify()`: accents dropped (NFKD + ASCII only), lowercase,
 * characters other than letters, digits, underscores, spaces and hyphens
 * removed, runs of spaces/hyphens turned into one hyphen, leading and
 * trailing hyphens/underscores trimmed. If the slug is taken the backend adds
 * a number, so the saved slug may differ.
 */
export function previewCategorySlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[-\s]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
}
