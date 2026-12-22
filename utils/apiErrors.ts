// File: /utils/apiErrors.ts

/**
 * The HTTP status carried by an API client error, whichever shape it has
 * (ofetch `status`/`statusCode`, or a nested `response.status`).
 */
export function getErrorStatus(err: unknown): number | null {
  const e = err as any;
  const status = e?.status ?? e?.statusCode ?? e?.response?.status;
  const parsed = Number(status);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * True when the server answered "no such endpoint" (404). Used to stop
 * background polling of an endpoint the API in front of the site does not
 * have yet (for example the frontend deployed before its backend), instead
 * of retrying it every few seconds forever.
 */
export function isEndpointMissing(err: unknown): boolean {
  return getErrorStatus(err) === 404;
}
