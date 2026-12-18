// File: /utils/seoDescription.ts
import { decodeHtmlEntities } from '@/utils';

/**
 * Plain text of a (possibly HTML) description: tags removed, entities decoded,
 * whitespace collapsed, and shortened to `max` characters.
 */
export const toPlainText = (value: string | null | undefined, max = 500): string => {
  if (!value) return '';
  const text = decodeHtmlEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** Length a meta description is shortened to, in characters. */
export const SEO_DESCRIPTION_MAX = 160;

/**
 * `description` / `og:description` text for a description that may be HTML.
 * Search results and link previews show the tags otherwise.
 */
export const toSeoDescription = (value: string | null | undefined): string => toPlainText(value, SEO_DESCRIPTION_MAX);
