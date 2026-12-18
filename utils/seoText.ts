// File: /utils/seoText.ts
import { decodeHtmlEntities } from '@/utils';

/** Plain text of a (possibly HTML) description: tags removed, entities decoded, whitespace collapsed, shortened with an ellipsis. */
export const toPlainText = (value: string | null | undefined, max = 500): string => {
  if (!value) return '';
  const text = decodeHtmlEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** A meta / social description: plain text of about 160 characters, or `fallback` when the source has no text. */
export const metaDescription = (value: string | null | undefined, fallback: string, max = 160): string => toPlainText(value, max) || fallback;
