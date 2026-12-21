// File: /utils/redirect.ts

const UNSAFE_REDIRECT_CHARS_RE = /[\u0000-\u001F\u007F\\]/;

/**
 * Validates a post-auth `?redirect=` query value, which is attacker/user
 * controlled. Only a root-relative internal path is accepted (never an
 * absolute or protocol-relative URL, which `navigateTo()` throws on anyway,
 * NUXT_E2001, turning a successful sign-up/login into a confusing dead end
 * — #296). Narrower than `isValidNavigationTargetUrl` in `/utils/cms.ts`,
 * which also allows absolute http(s) URLs for admin-authored CMS links;
 * this one never does.
 */
export function getSafeRedirectTarget(rawValue: unknown, fallback: string): string {
  if (typeof rawValue !== 'string') return fallback;

  const trimmed = rawValue.trim();
  if (!trimmed || !trimmed.startsWith('/') || UNSAFE_REDIRECT_CHARS_RE.test(trimmed)) {
    return fallback;
  }
  if (trimmed.replace(/\s+/g, '').startsWith('//')) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, 'https://placeholder.invalid');
    return parsed.origin === 'https://placeholder.invalid' ? trimmed : fallback;
  } catch {
    return fallback;
  }
}
