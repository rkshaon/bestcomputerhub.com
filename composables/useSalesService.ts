// File: /composables/useSalesService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import type { Order, OrderStatusResponse, BackendSaleTrackingResponse, TrackedOrder } from '@/types/order';
import type { BackendOrderDetail } from '@/types/checkout';
import type { SalesPerformanceReport, CategorySalesReport, BrandSalesReport, RecentOrder } from '@/types/admin';
import { mapOrderSummary, mapOrderDetail, mapTrackedOrder } from '@/utils/order';
import { mapMonthlyReport, type MonthlyReportPoint } from '@/utils/monthlyReport';
import { mapOrderPeriodCounts, type OrderPeriodCounts } from '@/utils/orderPeriodCounts';

export const pendingOrdersCount = ref<number | null>(null);

export const useSalesService = () => {
  const apiClient = useApiClient();

  const getSales = async (params: { page?: number; page_size?: number; search?: string; status?: string; customer?: number | string; start_date?: string; end_date?: string } = {}): Promise<{ results: Order[]; count: number }> => {
    try {
      const data = await apiClient.request<any>('/api/v1/sales/', {
        method: 'GET',
        query: params
      });
      const results = Array.isArray(data?.results) ? data.results.map(mapOrderSummary) : (Array.isArray(data) ? data.map(mapOrderSummary) : []);
      const count = typeof data?.count === 'number' ? data.count : results.length;
      return { results, count };
    } catch (err: any) {
      throw err;
    }
  };

  const getStatuses = async (): Promise<OrderStatusResponse> => {
    try {
      const data = await apiClient.request<OrderStatusResponse>('/api/v1/sales/statuses/', {
        method: 'GET'
      });
      return data;
    } catch (err: any) {
      throw err;
    }
  };

  const getPendingOrdersCount = async (): Promise<number | null> => {
    try {
      const response = await apiClient.request<any>('/api/v1/sales/pending-count/', {
        method: 'GET'
      });
      const rawCount = response?.data?.pending_orders ?? response?.pending_orders;
      if (typeof rawCount !== 'number' || !Number.isFinite(rawCount)) {
        pendingOrdersCount.value = null;
        return null;
      }
      pendingOrdersCount.value = rawCount;
      return rawCount;
    } catch (err: any) {
      pendingOrdersCount.value = null;
      throw err;
    }
  };

  const getSaleDetails = async (saleId: string): Promise<Order> => {
    try {
      const data = await apiClient.request<BackendOrderDetail>(`/api/v1/sales/${saleId}/`, {
        method: 'GET'
      });
      return mapOrderDetail(data);
    } catch (err: any) {
      throw err;
    }
  };

  const updateStatus = async (saleId: string, status: string): Promise<Order> => {
    try {
      const normalizedStatus = String(status).trim().toUpperCase();
      const data = await apiClient.request<Order>(`/api/v1/sales/${saleId}/update-status/`, {
        method: 'POST',
        body: { status: normalizedStatus }
      });
      getPendingOrdersCount().catch(() => {});
      return data;
    } catch (err: any) {
      throw err;
    }
  };

  const markPaid = async (saleId: string): Promise<Order> => {
    try {
      const data = await apiClient.request<Order>(`/api/v1/sales/${saleId}/mark-paid/`, {
        method: 'POST'
      });
      getPendingOrdersCount().catch(() => {});
      return data;
    } catch (err: any) {
      throw err;
    }
  };

  const getSalesSummary = async (): Promise<{ data: Record<string, number> }> => {
    try {
      const data = await apiClient.request<{ success: boolean; data: Record<string, number> }>('/api/v1/sales/summary/', {
        method: 'GET'
      });
      return { data: data.data };
    } catch (err: any) {
      throw err;
    }
  };

  const getOrderPeriodCounts = async (): Promise<OrderPeriodCounts> => {
    const data = await apiClient.request<any>('/api/v1/sales/reports/period-counts/', { method: 'GET' });
    return mapOrderPeriodCounts(data);
  };

  const getMonthlyOrders = async (): Promise<MonthlyReportPoint[]> => {
    const data = await apiClient.request<any>('/api/v1/sales/reports/monthly-orders/', { method: 'GET' });
    return mapMonthlyReport(data);
  };

  const getSalesPerformance = async (days: number = 90): Promise<SalesPerformanceReport> => {
    try {
      const response = await apiClient.request<{ data?: SalesPerformanceReport } & SalesPerformanceReport>('/api/v1/sales/reports/performance/', {
        method: 'GET',
        query: { days }
      });
      return response?.data || response;
    } catch (err: any) {
      throw err;
    }
  };

  const getSalesByCategory = async (days: number = 90): Promise<CategorySalesReport> => {
    try {
      const response = await apiClient.request<{ data?: CategorySalesReport } & CategorySalesReport>('/api/v1/sales/reports/by-category/', {
        method: 'GET',
        query: { days }
      });
      return response?.data ?? response;
    } catch (err: any) {
      throw err;
    }
  };

  const getSalesByBrand = async (days: number = 90): Promise<BrandSalesReport> => {
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      throw new Error('Reporting period must be an integer between 1 and 365 days.');
    }

    const response = await apiClient.request<
      { success?: boolean; data?: BrandSalesReport } & BrandSalesReport
    >('/api/v1/sales/reports/by-brand/', {
      method: 'GET',
      query: { days }
    });

    const payload = response?.data ?? response;
    return {
      period: payload?.period,
      total_sales: payload?.total_sales ?? 0,
      brands: Array.isArray(payload?.brands) ? payload.brands : []
    };
  };

  const trackOrderByInvoice = async (
    invoiceNumber: string,
    options: { signal?: AbortSignal } = {}
  ): Promise<TrackedOrder> => {
    const normalizedInvoice = String(invoiceNumber ?? '').trim();
    if (!normalizedInvoice) {
      throw new Error('Invoice number is required.');
    }

    const data = await apiClient.request<BackendSaleTrackingResponse>(
      `/api/v1/sales/track/${encodeURIComponent(normalizedInvoice)}/`,
      {
        method: 'GET',
        isPublic: true,
        ...(options.signal ? { signal: options.signal } : {})
      }
    );

    return mapTrackedOrder(data, normalizedInvoice);
  };

  const getRecentOrders = async (): Promise<RecentOrder[]> => {
    try {
      const response = await apiClient.request<{ success?: boolean; data?: RecentOrder[] } | RecentOrder[]>('/api/v1/sales/recent/', {
        method: 'GET'
      });
      if (Array.isArray(response)) {
        return response;
      }
      if (response && typeof response === 'object' && Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    } catch (err: any) {
      throw err;
    }
  };

  return {
    getSales,
    getStatuses,
    getPendingOrdersCount,
    getSaleDetails,
    updateStatus,
    markPaid,
    getSalesSummary,
    getOrderPeriodCounts,
    getMonthlyOrders,
    getSalesPerformance,
    getSalesByCategory,
    getSalesByBrand,
    getRecentOrders,
    trackOrderByInvoice,
    pendingOrdersCount,
    isLoading: apiClient.isLoading,
    errorMsg: apiClient.errorMsg
  };
};
