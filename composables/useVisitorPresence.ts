// File: /composables/useVisitorPresence.ts
import { useAnalyticsService } from '@/composables/useAnalyticsService';
import { isEndpointMissing } from '@/utils/apiErrors';
import { shouldSendHeartbeat } from '@/utils/visitorPresence';

const SESSION_STORAGE_KEY = 'analytics_visitor_session_id';
const HEARTBEAT_INTERVAL_MS = 25_000;

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const generated = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    // sessionStorage unavailable (private browsing, disabled storage):
    // presence just doesn't start for this tab.
    return '';
  }
}

/**
 * Starts the storefront's anonymous presence heartbeat, feeding the admin
 * Analytics "Live Visitors" count: a tab-scoped id (sessionStorage, not a
 * cookie, cleared when the tab closes), pinged once immediately and then
 * every ~25s. No persistent identifier and no PII -- an aggregate count
 * only -- so this needs no cookie-consent gate, unlike GA4 tracking.
 *
 * A hidden (background) tab sends nothing, so only a tab the person can see
 * counts as a live visitor; when a hidden tab becomes visible again it pings
 * once straight away instead of waiting for the next interval.
 *
 * If the server answers 404 (the API in front of the site has no analytics
 * endpoint yet), presence stops for the rest of the page session instead of
 * pinging a missing endpoint every ~25s from every visitor's browser. Any
 * other failure keeps the heartbeat going.
 *
 * Call once, client-side only, and only on tracked (non-admin) routes --
 * see plugins/visitor-presence.ts, which mirrors how trackPageView is
 * wired in plugins/tag-manager.ts.
 */
export function startVisitorPresence(): void {
  if (typeof window === 'undefined') return;
  const sessionId = getOrCreateSessionId();
  if (!sessionId) return;

  const { recordHeartbeat } = useAnalyticsService();
  let timer: number | null = null;

  const stop = () => {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };

  const send = () => {
    if (!shouldSendHeartbeat(document.visibilityState)) return;
    recordHeartbeat(sessionId).catch((err) => {
      // Never surface an error to a visitor for a background ping.
      if (isEndpointMissing(err)) stop();
    });
  };

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') send();
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  send();
  timer = window.setInterval(send, HEARTBEAT_INTERVAL_MS);
}
