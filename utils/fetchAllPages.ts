export interface PageOf<T> {
  results?: T[] | null;
  next?: string | null;
}

export const FETCH_ALL_PAGE_SIZE = 100;
// Safety stop so a backend that keeps answering with a `next` link cannot loop forever.
export const FETCH_ALL_MAX_PAGES = 50;

/**
 * Collects every row of a page-numbered list endpoint by following `next` until it is empty.
 * Used for pickers that must offer all options (the backend caps one page, so a single request misses the rest).
 * A failing page rejects, so the caller decides how to show the failure.
 */
export const fetchAllPages = async <T>(
  fetchPage: (page: number, pageSize: number) => Promise<PageOf<T>>,
  pageSize: number = FETCH_ALL_PAGE_SIZE,
  maxPages: number = FETCH_ALL_MAX_PAGES
): Promise<T[]> => {
  const rows: T[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const res = await fetchPage(page, pageSize);
    rows.push(...(res.results ?? []));
    if (!res.next) break;
  }
  return rows;
};
