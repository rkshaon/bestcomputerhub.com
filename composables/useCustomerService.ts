// File: /composables/useCustomerService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import { mapMonthlyReport, type MonthlyReportPoint } from '@/utils/monthlyReport';
import type { CustomerAddress, CustomerCart, CustomerOverview, CustomerDetail, CustomerQueryParams, CustomerSummary, CustomerVerification, NewCustomersReport, PaginatedCustomers, PaginatedCustomerWishlist, SmsPreferences } from '@/types';

export const useCustomerService = () => {
  const apiClient = useApiClient();

  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  /**
   * Fetches paginated customer records from DRF API endpoint: GET /api/v1/customers/
   */
  const getCustomers = async (params: CustomerQueryParams = {}): Promise<PaginatedCustomers> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const queryParams = new URLSearchParams();

      if (params.page && params.page > 0) {
        queryParams.append('page', params.page.toString());
      }
      if (params.page_size && params.page_size > 0) {
        queryParams.append('page_size', params.page_size.toString());
      }
      if (params.customer_type) {
        queryParams.append('customer_type', params.customer_type);
      }
      if (params.is_active !== undefined && params.is_active !== null && params.is_active !== '') {
        const activeVal = typeof params.is_active === 'boolean' ? String(params.is_active) : String(params.is_active).trim();
        if (activeVal === 'true' || activeVal === 'false') {
          queryParams.append('is_active', activeVal);
        }
      }
      if (params.search && params.search.trim()) {
        queryParams.append('search', params.search.trim());
      }
      if (typeof params.duplicate_phone === 'boolean') {
        queryParams.append('duplicate_phone', String(params.duplicate_phone));
      }
      if (typeof params.duplicate_email === 'boolean') {
        queryParams.append('duplicate_email', String(params.duplicate_email));
      }
      if (typeof params.has_phone === 'boolean') {
        queryParams.append('has_phone', String(params.has_phone));
      }
      if (typeof params.has_email === 'boolean') {
        queryParams.append('has_email', String(params.has_email));
      }
      if (typeof params.phone_valid === 'boolean') {
        queryParams.append('phone_valid', String(params.phone_valid));
      }
      if (typeof params.phone_verified === 'boolean') {
        queryParams.append('phone_verified', String(params.phone_verified));
      }
      if (typeof params.email_verified === 'boolean') {
        queryParams.append('email_verified', String(params.email_verified));
      }
      if (typeof params.repeat_customer === 'boolean') {
        queryParams.append('repeat_customer', String(params.repeat_customer));
      }
      if (typeof params.reachable === 'boolean') {
        queryParams.append('reachable', String(params.reachable));
      }
      if (typeof params.has_ordered === 'boolean') {
        queryParams.append('has_ordered', String(params.has_ordered));
      }
      if (typeof params.has_shipping_address === 'boolean') {
        queryParams.append('has_shipping_address', String(params.has_shipping_address));
      }

      const queryString = queryParams.toString();
      const endpoint = queryString ? `/api/v1/customers/?${queryString}` : '/api/v1/customers/';

      const data = await apiClient.request<PaginatedCustomers>(endpoint, {
        method: 'GET'
      });

      isLoading.value = false;

      // Ensure valid shape fallback
      if (data && typeof data === 'object' && Array.isArray(data.results)) {
        return {
          count: typeof data.count === 'number' ? data.count : data.results.length,
          next: data.next || null,
          previous: data.previous || null,
          results: data.results
        };
      }

      return {
        count: 0,
        next: null,
        previous: null,
        results: []
      };
    } catch (err: any) {
      const parsedError = extractErrorMessage(err, 'Failed to fetch customer accounts.');
      errorMsg.value = parsedError;
      isLoading.value = false;
      return {
        count: 0,
        next: null,
        previous: null,
        results: []
      };
    }
  };

  const getMonthlySignups = async (): Promise<MonthlyReportPoint[]> => {
    const data = await apiClient.request<any>('/api/v1/customers/reports/monthly-signups/', { method: 'GET' });
    return mapMonthlyReport(data);
  };

  /**
   * Fetches daily new customer registrations report from GET /api/v1/customers/reports/new-customers/
   */
  const getNewCustomersReport = async (days: number = 90): Promise<NewCustomersReport> => {
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      throw new Error('Reporting period must be an integer between 1 and 365 days.');
    }

    const response = await apiClient.request<
      { success?: boolean; data?: NewCustomersReport } & NewCustomersReport
    >('/api/v1/customers/reports/new-customers/', {
      method: 'GET',
      query: { days }
    });

    const payload = response?.data ?? response;
    return {
      period: payload?.period,
      daily_trend: Array.isArray(payload?.daily_trend) ? payload.daily_trend : []
    };
  };

  /**
   * One customer profile (staff): GET /api/v1/customers/{id}/
   */
  const getCustomer = (id: number | string): Promise<CustomerDetail> =>
    apiClient.request<CustomerDetail>(`/api/v1/customers/${id}/`, { method: 'GET' });

  /**
   * The signed-in customer's promotional SMS preference:
   * GET/PATCH /api/v1/customers/me/sms-preferences/ (no profile id needed).
   */
  const getMySmsPreferences = (): Promise<SmsPreferences> =>
    apiClient.request<SmsPreferences>('/api/v1/customers/me/sms-preferences/', { method: 'GET' });

  const updateMySmsPreferences = (optOut: boolean): Promise<SmsPreferences> =>
    apiClient.request<SmsPreferences>('/api/v1/customers/me/sms-preferences/', {
      method: 'PATCH',
      body: { sms_marketing_opt_out: optOut }
    });

  /**
   * Staff: opt a customer out of / back into promotional SMS,
   * PATCH /api/v1/customers/{id}/ (needs customer_api.change_customerprofile).
   */
  const setSmsMarketingOptOut = (id: number | string, optOut: boolean): Promise<unknown> =>
    apiClient.request(`/api/v1/customers/${id}/`, {
      method: 'PATCH',
      body: { sms_marketing_opt_out: optOut }
    });

  /**
   * Turn a customer into staff: POST /api/v1/customers/{id}/convert-to-staff/
   * Needs customer_api.convert_customer_to_staff. Only the role changes
   * (data is kept, no role/group is assigned); it cannot be undone here.
   */
  const convertToStaff = (id: number | string): Promise<CustomerDetail> =>
    apiClient.request<CustomerDetail>(`/api/v1/customers/${id}/convert-to-staff/`, { method: 'POST' });

  /**
   * Headline figures for the customers page: GET /api/v1/customers/reports/overview/
   * Needs customer_api.view_customerprofile and sale_api.view_sale.
   */
  const getCustomersOverview = (): Promise<CustomerOverview> =>
    apiClient.request<CustomerOverview>('/api/v1/customers/reports/overview/', { method: 'GET' });

  /**
   * Change the customer's phone (User.phone): PATCH /api/v1/customers/{id}/phone/
   * Needs customer_api.view_customerprofile and customer_api.change_customer_phone.
   * `phone` is the stored form, e.g. +8801712345678. Nothing else changes.
   */
  const changeCustomerPhone = (id: number | string, phone: string): Promise<CustomerDetail> =>
    apiClient.request<CustomerDetail>(`/api/v1/customers/${id}/phone/`, { method: 'PATCH', body: { phone } });

  /**
   * Order figures for one customer: GET /api/v1/customers/{id}/summary/
   * Needs customer_api.view_customerprofile and sale_api.view_sale.
   */
  const getCustomerSummary = (id: number | string): Promise<CustomerSummary> =>
    apiClient.request<CustomerSummary>(`/api/v1/customers/${id}/summary/`, { method: 'GET' });

  /**
   * Whether the customer's email and phone are verified: GET /api/v1/customers/{id}/verification/
   * Needs customer_api.view_customerprofile.
   */
  const getCustomerVerification = (id: number | string): Promise<CustomerVerification> =>
    apiClient.request<CustomerVerification>(`/api/v1/customers/${id}/verification/`, { method: 'GET' });

  /**
   * The customer's current cart (staff, read-only): GET /api/v1/customers/{id}/cart/
   * Needs customer_api.view_customerprofile and cart_api.view_cart.
   */
  const getCustomerCart = (id: number | string): Promise<CustomerCart> =>
    apiClient.request<CustomerCart>(`/api/v1/customers/${id}/cart/`, { method: 'GET' });

  /**
   * The customer's wishlist (staff, read-only, paginated): GET /api/v1/customers/{id}/wishlist/
   * Needs customer_api.view_customerprofile and wishlist_api.view_wishlist.
   */
  const getCustomerWishlist = (id: number | string, page = 1, pageSize = 10): Promise<PaginatedCustomerWishlist> =>
    apiClient.request<PaginatedCustomerWishlist>(`/api/v1/customers/${id}/wishlist/`, {
      method: 'GET',
      query: { page, page_size: pageSize }
    });

  /**
   * The customer's saved addresses (staff, read-only): GET /api/v1/customers/{id}/addresses/
   * Needs customer_api.view_customerprofile and customer_api.view_customeraddress.
   */
  const getCustomerAddresses = (id: number | string): Promise<CustomerAddress[]> =>
    apiClient.request<CustomerAddress[]>(`/api/v1/customers/${id}/addresses/`, { method: 'GET' });

  return {
    getCustomers,
    getCustomer,
    getMySmsPreferences,
    updateMySmsPreferences,
    setSmsMarketingOptOut,
    convertToStaff,
    changeCustomerPhone,
    getCustomersOverview,
    getCustomerSummary,
    getCustomerVerification,
    getCustomerCart,
    getCustomerWishlist,
    getCustomerAddresses,
    getNewCustomersReport,
    getMonthlySignups,
    isLoading,
    errorMsg
  };
};
