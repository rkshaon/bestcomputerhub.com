// File: /plugins/visitor-presence.ts
// Feeds the admin Analytics "Live Visitors" count with a real, anonymous
// heartbeat. Admin routes are never tracked, mirroring plugins/tag-manager.ts.
import { isTrackedPath } from '@/utils/analytics';
import { startVisitorPresence } from '@/composables/useVisitorPresence';

export default defineNuxtPlugin(() => {
  if (import.meta.server) return;

  const router = useRouter();
  let started = false;

  const maybeStart = () => {
    if (started || !isTrackedPath(router.currentRoute.value.path)) return;
    started = true;
    startVisitorPresence();
  };

  maybeStart();
  router.afterEach(() => maybeStart());
});
