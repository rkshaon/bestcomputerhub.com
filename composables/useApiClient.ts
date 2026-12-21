// File: /composables/useApiClient.ts
import { ref } from 'vue';
import { useCookie, useRuntimeConfig, navigateTo, callWithNuxt, useNuxtApp } from '#app';
import { useAuthStore } from '@/stores/auth';
import { toastError, extractErrorMessage } from '@/composables/useToast';
import { isMockModeEnabled } from '@/utils/mockMode';
import type {
  UserEntity,
  CustomerProfileEntity,
  User,
  Customer,
  RegisterPayload,
  RegisterResponse,
  LoginPayload,
  LoginResponse,
  TokenRefreshPayload,
  TokenRefreshResponse,
  ApiRequestOptions
} from '@/types';

// Mock DB configuration for local storage persistence
const USERS_STORAGE_KEY = 'techcore_mock_users2';
const CUSTOMERS_STORAGE_KEY = 'techcore_mock_customers2';

const getLocalUsers = (): UserEntity[] => {
  if (typeof window === 'undefined') return [];
  try {
    const list = localStorage.getItem(USERS_STORAGE_KEY);
    return list ? JSON.parse(list) : [
      {
        id: 'usr_mock_999',
        full_name: 'Sarah Anderson',
        email: 'sarah.a@techcore.io',
        role: 'customer',
        joinedAt: new Date().toISOString()
      }
    ];
  } catch {
    return [];
  }
};

const saveLocalUsers = (users: UserEntity[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {}
};

const getLocalCustomers = (): CustomerProfileEntity[] => {
  if (typeof window === 'undefined') return [];
  try {
    const list = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    return list ? JSON.parse(list) : [];
  } catch {
    return [];
  }
};

const saveLocalCustomers = (customers: CustomerProfileEntity[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
  } catch {}
};

// Atomic Create User Helper matching requirements
export function create_user(data: { full_name: string; email: string; phone?: string; role?: 'customer' | 'admin' | 'staff' }): UserEntity {
  const users = getLocalUsers();
  const newUser: UserEntity = {
    id: 'usr_mock_' + Math.floor(Math.random() * 1000000),
    full_name: data.full_name,
    email: data.email.toLowerCase().trim(),
    phone: data.phone || '',
    role: data.role || 'customer',
    joinedAt: new Date().toISOString()
  };
  users.push(newUser);
  saveLocalUsers(users);
  return newUser;
}

// Atomic Create CustomerProfile Helper linked to User matching requirements
export function create_customer_profile(userEntity: UserEntity): CustomerProfileEntity {
  const customers = getLocalCustomers();
  const newCustomerProfile: CustomerProfileEntity = {
    id: 'cust_mock_' + Math.floor(Math.random() * 1000000),
    user_id: userEntity.id,
    totalOrders: 0,
    totalSpent: 0,
    status: 'active'
  };
  customers.push(newCustomerProfile);
  saveLocalCustomers(customers);
  return newCustomerProfile;
}

// Shared token refresh promise to prevent duplicate concurrent refresh requests
let refreshPromise: Promise<string> | null = null;

export const useApiClient = () => {
  const config = useRuntimeConfig();
  const apiBase = config.public?.apiBase || '';
  const normalizedApiBase = String(apiBase || '').replace(/\/+$/, '');
  
  const accessTokenCookie = useCookie<string | null>('access_token', { maxAge: 60 * 60 * 24 * 7, path: '/' });
  const refreshTokenCookie = useCookie<string | null>('refresh_token', { maxAge: 60 * 60 * 24 * 30, path: '/' });
  const authUserCookie = useCookie<any>('auth_user', { path: '/' });

  const getLoginRedirectUrl = () => {
    try {
      const nuxtApp = useNuxtApp();
      const currentRoute = nuxtApp.$router?.currentRoute?.value;
      if (currentRoute && currentRoute.path && currentRoute.path !== '/login' && currentRoute.path !== '/signup') {
        return `/login?redirect=${encodeURIComponent(currentRoute.fullPath)}`;
      }
    } catch {
      // Fallback
    }
    return '/login';
  };

    // Centralized Loading and Success/Error States
    const isLoading = ref(false);
    const errorMsg = ref<string | null>(null);
    const isSuccess = ref(false);

    // Reusable request helper that automatically attaches Bearer access token and handles 401 Refresh
    const request = async <T>(url: string, options: ApiRequestOptions = {}): Promise<T> => {
      isLoading.value = true;
      errorMsg.value = null;
      isSuccess.value = false;

      // By default, make real API calls relative to the same origin.
      // Run in mock mode only if mock query param is present or mock mode is
      // stored in localStorage, and only in a dev build (#298).
      const isMockMode = isMockModeEnabled();

      // If simulating, mock response data appropriately to prevent visual breakage
      if (isMockMode) {
        return simulateApiCall<T>(url, options);
      }

      const fullUrl = url.startsWith('http') ? url : `${normalizedApiBase}${url}`;

      // Ensure headers exist
      const headers: Record<string, string> = {};
      if (options.headers) {
        if (typeof (options.headers as any).forEach === 'function' && typeof (options.headers as any).get === 'function') {
          (options.headers as any).forEach((value: string, key: string) => {
            headers[key] = value;
          });
        } else if (Array.isArray(options.headers)) {
          for (const [key, value] of options.headers) {
            headers[key] = value;
          }
        } else {
          Object.assign(headers, options.headers);
        }
      }
      
      const isPublic = Boolean(options.isPublic);

      // Auto-attach Bearer token dynamically at request execution time for protected endpoints
      if (!isPublic) {
        const currentAccessToken = headers['Authorization'] || headers['authorization'] || accessTokenCookie.value;
        if (currentAccessToken) {
          const bearerVal = currentAccessToken.startsWith('Bearer ') ? currentAccessToken : `Bearer ${currentAccessToken}`;
          headers['Authorization'] = bearerVal;
        }
      } else {
        // Explicitly omit stored credentials for public requests
        delete headers['Authorization'];
        delete headers['authorization'];
      }

      const { isPublic: _isPublic, ...fetchOptions } = options;

      try {
        const response = (await ($fetch as any)(fullUrl, {
          ...fetchOptions,
          headers
        })) as T;

        isSuccess.value = true;
        isLoading.value = false;
        return response as T;
      } catch (err: any) {
        const status = err.status || err.statusCode || err.response?.status;
        
        // Token refresh logic on 401 Unauthorized (protected requests only)
        if (status === 401 && !isPublic) {
          // Prevent recursive intercept logic if refresh endpoint itself fails or already retried
          if (url.includes('/api/v1/auth/refresh')) {
            accessTokenCookie.value = null;
            refreshTokenCookie.value = null;
            authUserCookie.value = null;
            toastError('Security credential negotiation failed. Please sign in again.');
            navigateTo(getLoginRedirectUrl());
            isLoading.value = false;
            throw err;
          }

          if (options._retry) {
            accessTokenCookie.value = null;
            refreshTokenCookie.value = null;
            authUserCookie.value = null;
            toastError('Your secure session was invalidated. Please re-authenticate.');
            navigateTo(getLoginRedirectUrl());
            isLoading.value = false;
            throw err;
          }

          if (refreshTokenCookie.value) {
            if (!refreshPromise) {
              refreshPromise = (async () => {
                try {
                  const refreshUrl = `${normalizedApiBase}/api/v1/auth/refresh/`;
                const refreshRes = await $fetch<TokenRefreshResponse>(refreshUrl, {
                  method: 'POST',
                  body: {
                    refreshToken: refreshTokenCookie.value,
                    refresh_token: refreshTokenCookie.value,
                    refresh: refreshTokenCookie.value
                  }
                });

                const newToken = refreshRes.accessToken || (refreshRes as any).access_token || (refreshRes as any).access;
                accessTokenCookie.value = newToken;
                const newRefreshToken = refreshRes.refreshToken || (refreshRes as any).refresh_token || (refreshRes as any).refresh;
                if (newRefreshToken) {
                  refreshTokenCookie.value = newRefreshToken;
                }
                return newToken;
              } catch (refreshErr) {
                // Clear all credentials and persistent cookies
                accessTokenCookie.value = null;
                refreshTokenCookie.value = null;
                authUserCookie.value = null;

                try {
                  const authStore = useAuthStore();
                  authStore.$patch({
                    user: null,
                    isLoggedIn: false,
                    error: 'Session expired. Please log in again.'
                  });
                } catch (e) {
                  console.error('Could not patch auth store', e);
                }

                toastError('Your session has expired. Please sign in again to restore access.');
                navigateTo(getLoginRedirectUrl());
                throw refreshErr;
              } finally {
                refreshPromise = null;
              }
            })();
          }

          try {
            const token = await refreshPromise;
            const rHeaders = { ...headers };
            rHeaders['Authorization'] = `Bearer ${token}`;
            
            const retryOpts = {
              ...options,
              headers: rHeaders,
              _retry: true
            };

            const retryResponse = (await ($fetch as any)(fullUrl, retryOpts)) as T;
            isSuccess.value = true;
            isLoading.value = false;
            return retryResponse as T;
          } catch (retryErr) {
            isLoading.value = false;
            throw retryErr;
          }
        } else {
          // No refresh token available - clear session and redirect to login
          accessTokenCookie.value = null;
          refreshTokenCookie.value = null;
          authUserCookie.value = null;

          try {
            const authStore = useAuthStore();
            authStore.$patch({
              user: null,
              isLoggedIn: false
            });
          } catch (e) {
            console.error('Could not patch auth store', e);
          }

          toastError('Access denied. Please log in to view this directory.');
          navigateTo(getLoginRedirectUrl());
        }
      }

      isLoading.value = false;
      errorMsg.value = extractErrorMessage(err, 'An error occurred during the API request');
      // Pass the error upwards for visual form handling
      throw err;
    }
  };

  // Environment-agnostic simulation helper (UX Fallback)
  const simulateApiCall = async <T>(url: string, options: any): Promise<T> => {
    // Artificial latency for premium enterprise feel
    await new Promise((resolve) => setTimeout(resolve, 800));

    const throwSimulatedError = (msg: string) => {
      const errorObj = new Error(msg);
      (errorObj as any).data = { message: msg };
      (errorObj as any).status = 400;
      throw errorObj;
    };

    if (url.includes('/api/v1/auth/login')) {
      const body = options.body || {};
      const actualCredential = (body.credential || body.email || '').toLowerCase().trim();
      const enteredPassword = body.password || '';

      if (enteredPassword === 'wrong') {
        throwSimulatedError('Invalid enterprise credentials.');
      }

      // Check if user is registered in our local mock system
      const users = getLocalUsers();
      const existingUser = users.find(u => u.email === actualCredential);

      const userProfile = existingUser ? {
        id: existingUser.id,
        name: existingUser.full_name,
        email: existingUser.email,
        phone: existingUser.phone,
        role: existingUser.role,
        joinedAt: existingUser.joinedAt
      } : {
        id: 'usr_mock_999',
        name: actualCredential.split('@')[0].toUpperCase(),
        email: actualCredential || 'sarah.a@techcore.io',
        role: 'customer' as const,
        joinedAt: new Date().toISOString()
      };

      const mockResponse: LoginResponse = {
        accessToken: 'simulated_access_token_jwt_xyz_123',
        refreshToken: 'simulated_refresh_token_jwt_abc_789',
        user: userProfile
      };

      accessTokenCookie.value = mockResponse.accessToken;
      refreshTokenCookie.value = mockResponse.refreshToken;
      isSuccess.value = true;
      isLoading.value = false;
      return mockResponse as unknown as T;
    }

    if (url.includes('/api/v1/auth/register') || url.includes('/auth/register') || url.includes('/api/v1/customers')) {
      const body = options.body || {};
      // Same field names as the real POST /api/v1/auth/register/ body
      // (first_name/middle_name/last_name/confirm_password), not full_name
      // — this previously made sign-up always fail validation even in mock
      // mode (#298).
      const first_name = (body.first_name || '').trim();
      const middle_name = body.middle_name || '';
      const last_name = body.last_name || '';
      const full_name = [first_name, middle_name, last_name].filter(Boolean).join(' ');
      const email = (body.email || '').toLowerCase().trim();
      const password = body.password || '';
      const confirm_password = body.confirm_password || '';
      const phone = body.phone || '';

      // Required Field Validations
      if (!first_name) {
        throwSimulatedError('First name is required.');
      }
      if (!email) {
        throwSimulatedError('Email is required.');
      }
      if (!password) {
        throwSimulatedError('Password is required.');
      }
      if (!confirm_password) {
        throwSimulatedError('Password confirmation is required.');
      }

      // Password Matching Validator
      if (password !== confirm_password) {
        throwSimulatedError('Passwords do not match.');
      }

      // Password Security Validators
      if (password.length < 8) {
        throwSimulatedError('Password must be at least 8 characters long.');
      }
      if (!/[0-9]/.test(password) && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        throwSimulatedError('Password must contain at least one number or special character.');
      }

      // Email Uniqueness check
      const users = getLocalUsers();
      if (users.some(u => u.email === email)) {
        throwSimulatedError('This email is already registered to an enterprise account.');
      }

      // Create User atomically using helper
      const newUser = create_user({ full_name, email, phone });
      
      // Create CustomerProfile atomically linked to the User
      create_customer_profile(newUser);

      // Same {message, data: {...}} envelope as the real response, including
      // fake JWT-looking tokens, so signUp() reading response.data.access
      // works the same way in mock mode as it does for real (#298).
      const mockResponse = {
        message: 'Customer registered successfully',
        data: {
          id: Math.floor(Math.random() * 1000000),
          user_id: Math.floor(Math.random() * 1000000),
          email,
          first_name,
          last_name,
          middle_name,
          phone,
          customer_type: 'WEBSITE',
          created_at: new Date().toISOString(),
          refresh: 'simulated_refresh_token_jwt_abc_789',
          access: 'simulated_access_token_jwt_xyz_123'
        }
      };

      isSuccess.value = true;
      isLoading.value = false;
      return mockResponse as unknown as T;
    }

    if (url.includes('/api/v1/users/me/change-password') || url.includes('/users/me/change-password')) {
      const body = options.body || {};
      if (!body.old_password) {
        throwSimulatedError('Old password is required.');
      }
      if (!body.new_password) {
        throwSimulatedError('New password is required.');
      }
      if (body.new_password !== body.confirm_new_password) {
        throwSimulatedError('Passwords do not match.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return undefined as unknown as T;
    }

    if (url.match(/\/api\/v1\/users\/\w+\/change-password/)) {
      const body = options.body || {};
      if (!body.password) {
        throwSimulatedError('New password is required.');
      }
      if (body.password !== body.confirm_password) {
        throwSimulatedError('Passwords do not match.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return { message: 'Password changed successfully.' } as unknown as T;
    }

    if (url.match(/\/api\/v1\/users\/\w+\/change-username/)) {
      const body = options.body || {};
      if (!body.username) {
        throwSimulatedError('Username is required.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return { message: 'Username changed successfully.' } as unknown as T;
    }

    if (url.match(/\/api\/v1\/users\/\w+\/change-email/)) {
      const body = options.body || {};
      if (!body.email) {
        throwSimulatedError('Email is required.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return { message: 'Email changed successfully.' } as unknown as T;
    }

    if (url.includes('/api/v1/users/me') || url.includes('/users/me')) {
      const body = (options.body || {}) as Record<string, any>;
      const firstNameVal = body.first_name !== undefined ? body.first_name : 'System';
      const middleNameVal = body.middle_name !== undefined ? body.middle_name : '';
      const lastNameVal = body.last_name !== undefined ? body.last_name : 'Administrator';
      const fullNameVal = [firstNameVal, middleNameVal, lastNameVal].filter(Boolean).join(' ') || 'System Administrator';

      const mockUser = {
        id: 1,
        user_id: 1,
        username: body.username || 'admin',
        first_name: firstNameVal,
        middle_name: middleNameVal,
        last_name: lastNameVal,
        full_name: fullNameVal,
        email: 'admin@admin.com',
        role: 'OWNER' as const,
        roles: [{ id: 1, name: 'OWNER' }],
        groups: body.groups || [1],
        permissions: ['*'],
        is_staff: true,
        is_superuser: true,
        is_superadmin: true,
        created_at: new Date().toISOString()
      };
      isSuccess.value = true;
      isLoading.value = false;
      return mockUser as unknown as T;
    }

    if (url.includes('/api/v1/auth/refresh')) {
      const mockResponse: TokenRefreshResponse = {
        accessToken: 'simulated_refreshed_access_token_jwt_' + Date.now()
      };
      accessTokenCookie.value = mockResponse.accessToken;
      isSuccess.value = true;
      isLoading.value = false;
      return mockResponse as unknown as T;
    }

    if (url.includes('/api/v1/auth/logout')) {
      accessTokenCookie.value = null;
      refreshTokenCookie.value = null;
      isSuccess.value = true;
      isLoading.value = false;
      return { message: 'Logged out successfully' } as unknown as T;
    }

    if (url.includes('/api/v1/auth/password-reset/request/')) {
      const body = options.body || {};
      if (!body.email) {
        throwSimulatedError('Email is required.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return undefined as unknown as T;
    }

    if (url.includes('/api/v1/auth/password-reset/confirm/')) {
      const body = options.body || {};
      if (!body.uid || !body.token || (!body.new_password && !body.password) || (!body.confirm_new_password && !body.confirm_password)) {
        throwSimulatedError('Missing required fields.');
      }
      const newPwd = body.new_password || body.password;
      const confirmPwd = body.confirm_new_password || body.confirm_password;
      if (newPwd !== confirmPwd) {
        throwSimulatedError('Passwords do not match.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return undefined as unknown as T;
    }

    if (url.includes('/api/v1/checkout/validate/')) {
      const body = options.body || {};
      if (!body.shipping_address_id) {
        throwSimulatedError('Shipping address is required.');
      }
      if (!body.shipping_method_id) {
        throwSimulatedError('Shipping method is required.');
      }
      isSuccess.value = true;
      isLoading.value = false;
      return {
        valid: true,
        subtotal: 1500,
        shipping_charge: 100,
        discount: 0,
        tax: 0,
        grand_total: 1600,
        messages: ['Validation successful']
      } as unknown as T;
    }

    if (url.includes('/api/v1/checkout/confirm/')) {
      isSuccess.value = true;
      isLoading.value = false;
      return {
        id: 'ord_' + Math.floor(Math.random() * 100000),
        orderNumber: '#TC-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(1000 + Math.random() * 9000),
        status: 'pending',
        paymentStatus: 'paid',
        totalAmount: 1600,
        createdAt: new Date().toISOString()
      } as unknown as T;
    }

    // Default mock response for other routes
    isSuccess.value = true;
    isLoading.value = false;
    return { data: 'Success (Simulated Mode)' } as unknown as T;
  };

  return {
    request,
    isLoading,
    errorMsg,
    isSuccess,
    accessToken: accessTokenCookie,
    refreshToken: refreshTokenCookie
  };
};
