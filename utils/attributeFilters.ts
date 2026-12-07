// File: /utils/attributeFilters.ts
// Conversion between storefront URL query (`attr_<attribute-slug>=<value-slug>,<value-slug>`)
// and AttributeSelections. Pure functions: no API calls, no Vue state.
import type { AttributeSelections } from '../types/attribute';

export const ATTRIBUTE_QUERY_PREFIX = 'attr_';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const splitSlugs = (raw: unknown): string[] => {
  const parts: string[] = [];
  const values = Array.isArray(raw) ? raw : [raw];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    for (const part of value.split(',')) {
      const slug = part.trim().toLowerCase();
      if (slug && SLUG_PATTERN.test(slug) && !parts.includes(slug)) parts.push(slug);
    }
  }
  return parts;
};

/** Read `attr_*` keys from a route/URL query. Invalid slugs and empty groups are dropped. */
export const parseAttributeSelections = (query: Record<string, unknown>): AttributeSelections => {
  const selections: AttributeSelections = {};
  for (const [key, raw] of Object.entries(query)) {
    if (!key.startsWith(ATTRIBUTE_QUERY_PREFIX)) continue;
    const attributeSlug = key.slice(ATTRIBUTE_QUERY_PREFIX.length).trim().toLowerCase();
    if (!attributeSlug || !SLUG_PATTERN.test(attributeSlug)) continue;
    const slugs = splitSlugs(raw);
    if (slugs.length > 0) selections[attributeSlug] = slugs;
  }
  return selections;
};

/** Selections as query entries (`{ 'attr_ram-type': 'ddr4,ddr5' }`), keys and values sorted for stable URLs. */
export const attributeSelectionsToQuery = (selections: AttributeSelections): Record<string, string> => {
  const query: Record<string, string> = {};
  for (const attributeSlug of Object.keys(selections).sort()) {
    const slugs = [...new Set(selections[attributeSlug] ?? [])].sort();
    if (slugs.length > 0) query[`${ATTRIBUTE_QUERY_PREFIX}${attributeSlug}`] = slugs.join(',');
  }
  return query;
};

/** Replace the `attr_*` entries of a query with the given selections, keeping every other key. */
export const mergeAttributeSelectionsIntoQuery = <T extends Record<string, unknown>>(
  query: T,
  selections: AttributeSelections
): Record<string, unknown> => {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!key.startsWith(ATTRIBUTE_QUERY_PREFIX)) next[key] = value;
  }
  return { ...next, ...attributeSelectionsToQuery(selections) };
};

/** Return new selections with one value added or removed. */
export const toggleAttributeSelection = (
  selections: AttributeSelections,
  attributeSlug: string,
  valueSlug: string
): AttributeSelections => {
  const current = selections[attributeSlug] ?? [];
  const nextValues = current.includes(valueSlug)
    ? current.filter((slug) => slug !== valueSlug)
    : [...current, valueSlug];
  const next: AttributeSelections = { ...selections };
  if (nextValues.length > 0) next[attributeSlug] = nextValues;
  else delete next[attributeSlug];
  return next;
};

/** Total number of selected values across all attributes. */
export const countAttributeSelections = (selections: AttributeSelections): number =>
  Object.values(selections).reduce((total, slugs) => total + slugs.length, 0);

/** Stable string key for change detection and request de-duplication. */
export const attributeSelectionsKey = (selections: AttributeSelections): string =>
  new URLSearchParams(attributeSelectionsToQuery(selections)).toString();

/** Append `attr_*` params to an outgoing request. */
export const appendAttributeParams = (params: URLSearchParams, selections?: AttributeSelections | null): void => {
  if (!selections) return;
  for (const [key, value] of Object.entries(attributeSelectionsToQuery(selections))) {
    params.append(key, value);
  }
};
