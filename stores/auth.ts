// File: /stores/auth.ts
import { defineStore } from 'pinia';
import { useCookie, navigateTo, callWithNuxt, useNuxtApp } from '#app';
import { useApiClient } from '@/composables/useApiClient';
import { useCartStore } from '@/stores/cart';
import { extractErrorMessage } from '@/composables/useToast';
import type { User, Customer, RegisterPayload, RegisterResponse, LoginPayload, LoginResponse, UserProfileResponse } from '@/types';

function parseJwt(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => {
    const userCookie = useCookie<User | null>('auth_user', { path: '/' });
    const accessToken = useCookie<string | null>('access_token', { path: '/' });
    const refreshToken = useCookie<string | null>('refresh_token', { path: '/' });
    
    const userVal = userCookie.value || null;
    const hasSession = !!(accessToken.value || refreshToken.value || userVal);

    return {
      user: userVal,
      isLoggedIn: hasSession,
      isLoading: false,
      isInitialized: false,
      initPromise: null as Promise<User | null> | null,
      error: null as string | null,
    };
  },

  getters: {
    isAdmin: (state): boolean => {
      if (!state.user) return false;
      const roleUpper = (state.user.role || '').toString().trim().toUpperCase();
      if (roleUpper === 'OWNER' || roleUpper === 'STAFF') return true;
      if (state.user.is_superuser || state.user.is_superadmin) return true;
      return false;
    }
  },
  
  actions: {
    // 1. Core Registration Integration — POST /api/v1/auth/register/ already
    // creates the account and returns live JWT tokens in the same response,
    // so the session is established directly instead of making a second,
    // redundant /api/v1/auth/login/ call with the plaintext password (#293).
    async signUp(payload: RegisterPayload): Promise<{ data: RegisterResponseData; sessionEstablished: boolean }> {
      const nuxtApp = useNuxtApp();
      return callWithNuxt(nuxtApp, async () => {
        const client = useApiClient();
        this.isLoading = true;
        this.error = null;

        const body: RegisterPayload = {
          email: payload.email,
          password: payload.password,
          confirm_password: payload.confirm_password,
          first_name: payload.first_name,
          middle_name: payload.middle_name || '',
          last_name: payload.last_name || '',
          phone: payload.phone
        };

        let data: RegisterResponseData;
        try {
          const response = await client.request<RegisterResponse>('/api/v1/auth/register/', {
            method: 'POST',
            body
          });
          data = response.data;
        } catch (err: any) {
          this.isLoading = false;
          this.error = extractErrorMessage(err, 'Registration failed. Please check validation rules.');
          throw err;
        }

        // The account exists from here on regardless of what happens next,
        // so a failure establishing the session must not be reported as
        // "sign up failed" — the caller falls back to a plain login instead.
        let sessionEstablished = true;
        try {
          await this.establishSession(data.access, data.refresh);
        } catch {
          sessionEstablished = false;
        }

        this.isLoading = false;
        return { data, sessionEstablished };
      });
    },

    // Shared by signUp() and login(): stores the issued tokens, fetches the
    // authoritative profile, and merges the guest cart. On failure, clears
    // any partial credentials and rethrows so the caller can react.
    async establishSession(token: string, refreshToken: string) {
      const nuxtApp = useNuxtApp();
      return callWithNuxt(nuxtApp, async () => {
        if (token) {
          const accessTokenCookie = useCookie<string | null>('access_token', { maxAge: 60 * 60 * 24 * 7, path: '/' });
          accessTokenCookie.value = token;
        }
        if (refreshToken) {
          const refreshTokenCookie = useCookie<string | null>('refresh_token', { maxAge: 60 * 60 * 24 * 30, path: '/' });
          refreshTokenCookie.value = refreshToken;
        }

        try {
          await this.fetchUserProfile(token);
          try {
            const cartStore = useCartStore();
            await cartStore.mergeGuestCartToBackend();
          } catch (cartErr) {
            console.error('Failed to merge guest cart after authentication', cartErr);
          }
        } catch (profileErr: any) {
          const accessTokenCookie = useCookie<string | null>('access_token', { path: '/' });
          const refreshTokenCookie = useCookie<string | null>('refresh_token', { path: '/' });
          const userCookie = useCookie<User | null>('auth_user', { path: '/' });

          accessTokenCookie.value = null;
          refreshTokenCookie.value = null;
          userCookie.value = null;

          this.user = null;
          this.isLoggedIn = false;

          this.error = extractErrorMessage(profileErr, 'Failed to retrieve user profile.');
          throw profileErr;
        }

        this.isLoggedIn = true;
      });
    },

    // Authoritative Profile Retrieval via GET /api/v1/users/me/
    async fetchUserProfile(overrideToken?: string): Promise<User> {
      const nuxtApp = useNuxtApp();
      return callWithNuxt(nuxtApp, async () => {
        const client = useApiClient();
        try {
          const reqHeaders: Record<string, string> = {};
          if (overrideToken) {
            reqHeaders['Authorization'] = `Bearer ${overrideToken}`;
          }
          const profile = await client.request<UserProfileResponse>('/api/v1/users/me/', {
            method: 'GET',
            headers: reqHeaders
          });

          if (!profile) {
            throw new Error('Empty user profile returned from /api/v1/users/me/');
          }

          const emailStr = profile.email || '';
          const emailPrefix = emailStr.split('@')[0];
          const fullNameFromParts = [profile.first_name, profile.middle_name, profile.last_name]
            .map((part) => (part || '').trim())
            .filter(Boolean)
            .join(' ');
          const nameStr =
            profile.full_name ||
            fullNameFromParts ||
            profile.name ||
            profile.username ||
            (emailPrefix ? emailPrefix.toUpperCase() : 'USER');
          const userIdStr = profile.id || profile.user_id || '';

          const rolesList = profile.roles || [];
          const groupsList = profile.groups || [];
          const permissionsList = profile.permissions || [];
          const isStaff = profile.is_staff ?? profile.is_staff_user ?? false;
          const isSuperuser = profile.is_superuser ?? false;
          const isSuperadmin = profile.is_superadmin ?? false;

          const roleVal = profile.role || (isSuperuser || isSuperadmin ? 'OWNER' : isStaff ? 'STAFF' : 'CUSTOMER');

          const mappedUser: User = {
            id: userIdStr,
            name: nameStr,
            full_name: profile.full_name || fullNameFromParts || undefined,
            first_name: profile.first_name ?? '',
            middle_name: profile.middle_name ?? '',
            last_name: profile.last_name ?? '',
            username: profile.username ?? '',
            email: emailStr,
            email_verified: typeof profile.email_verified === 'boolean' ? profile.email_verified : undefined,
            avatar: profile.avatar || undefined,
            phone: profile.phone || undefined,
            phone_verified: typeof profile.phone_verified === 'boolean' ? profile.phone_verified : undefined,
            role: roleVal,
            roles: rolesList,
            groups: groupsList,
            permissions: permissionsList,
            is_staff: isStaff,
            is_superuser: isSuperuser,
            is_superadmin: isSuperadmin,
            joinedAt: profile.joinedAt || profile.created_at || profile.date_joined || undefined
          };

          this.user = mappedUser;
          const userCookie = useCookie<User | null>('auth_user', { maxAge: 60 * 60 * 24 * 7, path: '/' });
          userCookie.value = mappedUser;
          this.isLoggedIn = true;
          this.isInitialized = true;

          return mappedUser;
        } catch (err: any) {
          console.error('Failed to retrieve authoritative user profile from /api/v1/users/me/', err);
          throw err;
        }
      });
    },

    // 2. Core Login Integration
    async login(payload: { credential?: string; email?: string; password?: string }) {
      const nuxtApp = useNuxtApp();
      return callWithNuxt(nuxtApp, async () => {
        const client = useApiClient();
        this.isLoading = true;
        this.error = null;

        // Reformat to match POST /api/v1/auth/login/ body interface: { credential, password }
        const loginPayload: LoginPayload = {
          credential: payload.credential || payload.email,
          password: payload.password
        };

        try {
          const response = await client.request<LoginResponse>('/api/v1/auth/login/', {
            method: 'POST',
            body: loginPayload
          });

          // Store access and refresh tokens returned from backend if available
          const token = response.accessToken || (response as any).access_token || (response as any).access;
          const rToken = response.refreshToken || (response as any).refresh_token || (response as any).refresh;

          await this.establishSession(token, rToken);

          this.isLoading = false;
          this.error = null;

          return response;
        } catch (err: any) {
          this.isLoading = false;
          this.isLoggedIn = false;
          this.user = null;

          this.error = extractErrorMessage(err, 'Invalid credentials. Please try again.');
          throw err;
        }
      });
    },

    // 3. Core Logout Integration
    async logout(redirectPath?: string) {
      const nuxtApp = useNuxtApp();
      return callWithNuxt(nuxtApp, async () => {
        const client = useApiClient();
        this.isLoading = true;
        
        try {
          // Retrieve current access token before clearing the state/cookies
          const accessTokenCookie = useCookie<string | null>('access_token', { path: '/' });
          const token = accessTokenCookie.value;
          const headers: Record<string, string> = {};
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }

          // Retrieve current refresh token to include in the request body
          const refreshTokenCookie = useCookie<string | null>('refresh_token', { path: '/' });
          const rToken = refreshTokenCookie.value;
          const body: Record<string, string> = {};
          if (rToken) {
            body['refresh'] = rToken;
            body['refresh_token'] = rToken;
          }

          // Use POST /api/v1/auth/logout/ to notify backend with auth token and refresh token body
          await client.request('/api/v1/auth/logout/', {
            method: 'POST',
            headers,
            body
          });
        } catch (err) {
          // Fall through so local session is cleared even if server-side checkout fails
          console.error('Logout request failed on server', err);
        } finally {
          // Clear authenticated cart state immediately without destroying guest cart localStorage
          try {
            const cartStore = useCartStore();
            cartStore.clearAuthCart();
          } catch {}

          // Clear all local auth state and persistent cookies
          this.user = null;
          this.isLoggedIn = false;
          this.isLoading = false;
          this.error = null;

          const authUserCookie = useCookie('auth_user', { path: '/' });
          const accessTokenCookie = useCookie('access_token', { path: '/' });
          const refreshTokenCookie = useCookie('refresh_token', { path: '/' });

          authUserCookie.value = null;
          accessTokenCookie.value = null;
          refreshTokenCookie.value = null;

          // Redirect safely
          let currentPath = '';
          let currentFullPath = '';
          try {
            const router = nuxtApp.$router;
            const currentRoute = router?.currentRoute?.value;
            if (currentRoute) {
              currentPath = currentRoute.path;
              currentFullPath = currentRoute.fullPath;
            }
          } catch {}

          const target = redirectPath || (currentPath && currentPath !== '/login' && currentPath !== '/signup' ? currentFullPath : '');
          if (target) {
            navigateTo(`/login?redirect=${encodeURIComponent(target)}`);
          } else {
            navigateTo('/login');
          }
        }
      });
    },

    // Centralized Helper to check credentials and initialize auth state dynamically
    async initialize(): Promise<User | null> {
      if (this.isInitialized) {
        return this.user;
      }

      if (this.initPromise) {
        return this.initPromise;
      }

      const nuxtApp = useNuxtApp();

      this.initPromise = (async () => {
        return callWithNuxt(nuxtApp, async () => {
        const accessToken = useCookie<string | null>('access_token', { path: '/' });
        const refreshToken = useCookie<string | null>('refresh_token', { path: '/' });
        const userCookie = useCookie<User | null>('auth_user', { path: '/' });

        // Hydrate from cookie if available
        if (!this.user && userCookie.value) {
          this.user = userCookie.value;
        }

        const hasTokens = !!(accessToken.value || refreshToken.value);
        if (hasTokens || userCookie.value) {
          this.isLoggedIn = true;
        }

        if (hasTokens) {
          try {
            const profile = await this.fetchUserProfile();
            this.isInitialized = true;
            try {
              const cartStore = useCartStore();
              await cartStore.fetchCart();
            } catch (cartErr) {
              console.error('Failed to fetch cart during auth initialization', cartErr);
            }
            return profile;
          } catch (e: any) {
            // Check if error is due to explicit 401 unauthenticated session rejection
            // where tokens/cookies were cleared by useApiClient or logout
            const is401 = e?.status === 401 || e?.statusCode === 401 || e?.response?.status === 401;

            if (is401 && !accessToken.value && !refreshToken.value) {
              // Genuinely unauthenticated: tokens were cleared on failed refresh
              this.user = null;
              this.isLoggedIn = false;
            } else if (userCookie.value || this.user) {
              // Non-401 or SSR route error: maintain hydrated session from auth_user cookie
              this.user = this.user || userCookie.value;
              this.isLoggedIn = true;
            } else {
              this.isLoggedIn = hasTokens;
            }

            this.isInitialized = true;
            return this.user;
          }
        } else {
          // No tokens present
          if (userCookie.value) {
            this.user = userCookie.value;
            this.isLoggedIn = true;
          } else {
            this.user = null;
            this.isLoggedIn = false;
          }
          this.isInitialized = true;
          return this.user;
        }
      });
    })();

      try {
        return await this.initPromise;
      } finally {
        this.initPromise = null;
      }
    }
  }
});
