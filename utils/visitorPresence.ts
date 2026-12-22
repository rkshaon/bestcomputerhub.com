// File: /utils/visitorPresence.ts

/**
 * Whether a tab should send a visitor-presence heartbeat: only a tab the
 * person can actually see counts as a live visitor. `visibilityState` is
 * `document.visibilityState`; anything other than "hidden" (including an
 * unknown value) counts as visible.
 */
export function shouldSendHeartbeat(visibilityState: string | undefined | null): boolean {
  return visibilityState !== 'hidden';
}
