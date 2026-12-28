// File: /utils/listingLocation.ts
// Builds the location for `router.replace` on a listing page so the path keeps its trailing slash.
// Pure functions: no Vue state, no router access.

/** The path with exactly one trailing slash (the storefront serves every page at `/…/`). */
export const withTrailingSlash = (path: string): string => {
  const trimmed = path.replace(/\/+$/, '');
  return `${trimmed}/`;
};

export interface ListingLocation<Query> {
  path: string;
  query: Query;
  hash: string;
}

/**
 * Location for replacing only the query of the current page.
 * A query-only location is rebuilt from the route's params, which drops the trailing slash
 * on a single-param route like `/brand/:slug`; naming the path keeps it.
 */
export const buildListingLocation = <Query>(path: string, query: Query, hash = ''): ListingLocation<Query> => ({
  path: withTrailingSlash(path),
  query,
  hash
});
