// File: /features/admin/dashboard/composables/useDashboardReports.ts
import { ref, type Ref } from 'vue';
import { useSalesService } from '@/composables/useSalesService';
import { useProductService } from '@/composables/useProductService';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAnalyticsService } from '@/composables/useAnalyticsService';
import { extractErrorMessage } from '@/composables/useToast';
import type {
  BrandSalesReport,
  CategorySalesReport,
  CustomerOverview,
  NewCustomersReport,
  RestockInsightReport,
  SalesPerformanceReport,
  SalesPerformanceLastOrder,
  RecentOrder,
  TopSellingProductsReport,
  TrafficReport
} from '@/types';

interface DashboardReportsOptions {
  days: Ref<number>;
  canViewSalesPerformance: Ref<boolean>;
  canViewCustomerReport: Ref<boolean>;
}

const isValidBrandSalesPeriod = (days: number): boolean =>
  Number.isInteger(days) && days >= 1 && days <= 365;

const isValidNewCustomersPeriod = (days: number): boolean =>
  Number.isInteger(days) && days >= 1 && days <= 365;

export function useDashboardReports({ days, canViewSalesPerformance, canViewCustomerReport }: DashboardReportsOptions) {
  const salesService = useSalesService();
  const productService = useProductService();
  const customerService = useCustomerService();
  const analyticsService = useAnalyticsService();

  const performanceData = ref<SalesPerformanceReport | null>(null);
  const isPerformanceLoading = ref(false);
  const performanceError = ref<string | null>(null);

  const categoryData = ref<CategorySalesReport | null>(null);
  const isCategoryLoading = ref(false);
  const categoryError = ref<string | null>(null);

  const brandData = ref<BrandSalesReport | null>(null);
  const isBrandLoading = ref(false);
  const brandError = ref<string | null>(null);
  const lastLoadedBrandDays = ref<number | null>(null);

  const topSellingData = ref<TopSellingProductsReport | null>(null);
  const isTopSellingLoading = ref(false);
  const topSellingError = ref<string | null>(null);
  const failedTopSellingImages = ref<Record<string, boolean>>({});

  const newCustomersData = ref<NewCustomersReport | null>(null);
  const isNewCustomersLoading = ref(false);
  const newCustomersError = ref<string | null>(null);
  const lastLoadedNewCustomersDays = ref<number | null>(null);

  const recentOrders = ref<RecentOrder[]>([]);
  const isRecentOrdersLoading = ref(false);
  const recentOrdersError = ref<string | null>(null);

  const hasLoadedTodayOrders = ref(false);
  const todayOrdersSnapshot = ref<number>(0);
  const lastOrderSnapshot = ref<SalesPerformanceLastOrder | null>(null);

  // Retention rate reuses the Customers page's own overview report
  // (repeat_rate / repeat_customers) rather than a duplicate endpoint.
  const customerOverview = ref<CustomerOverview | null>(null);
  const isCustomerOverviewLoading = ref(false);
  const customerOverviewError = ref<string | null>(null);

  const restockInsightData = ref<RestockInsightReport | null>(null);
  const isRestockInsightLoading = ref(false);
  const restockInsightError = ref<string | null>(null);

  const trafficData = ref<TrafficReport | null>(null);
  const isTrafficLoading = ref(false);
  const trafficError = ref<string | null>(null);

  let performanceRequestSeq = 0;
  let categoryRequestSeq = 0;
  let brandRequestSeq = 0;
  let topSellingRequestSeq = 0;
  let newCustomersRequestSeq = 0;
  let recentOrdersRequestSeq = 0;
  let customerOverviewRequestSeq = 0;
  let restockInsightRequestSeq = 0;
  let trafficRequestSeq = 0;

  const fetchPerformance = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++performanceRequestSeq;
    const requestedDays = days.value;
    isPerformanceLoading.value = true;
    performanceError.value = null;
    try {
      const data = await salesService.getSalesPerformance(requestedDays);
      if (requestId !== performanceRequestSeq) return;
      performanceData.value = data;

      if (data?.today_orders !== undefined && data?.today_orders !== null) {
        const parsedToday = Number(data.today_orders);
        if (Number.isFinite(parsedToday)) {
          todayOrdersSnapshot.value = parsedToday;
          hasLoadedTodayOrders.value = true;
        }
      }
      if (data?.last_order !== undefined) {
        lastOrderSnapshot.value = data.last_order ?? null;
      }
    } catch (err: any) {
      if (requestId !== performanceRequestSeq) return;
      performanceError.value = extractErrorMessage(err, 'Failed to load sales performance report.');
    } finally {
      if (requestId === performanceRequestSeq) {
        isPerformanceLoading.value = false;
      }
    }
  };

  const fetchCategorySales = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++categoryRequestSeq;
    const requestedDays = days.value;
    isCategoryLoading.value = true;
    categoryError.value = null;
    try {
      const data = await salesService.getSalesByCategory(requestedDays);
      if (requestId !== categoryRequestSeq) return;
      categoryData.value = data;
    } catch (err: any) {
      if (requestId !== categoryRequestSeq) return;
      categoryError.value = extractErrorMessage(err, 'Failed to load category sales report.');
    } finally {
      if (requestId === categoryRequestSeq) {
        isCategoryLoading.value = false;
      }
    }
  };

  const fetchBrandSales = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++brandRequestSeq;
    const requestedDays = days.value;

    if (!isValidBrandSalesPeriod(requestedDays)) {
      brandData.value = null;
      lastLoadedBrandDays.value = null;
      brandError.value = 'Reporting period must be an integer between 1 and 365 days.';
      isBrandLoading.value = false;
      return;
    }

    isBrandLoading.value = true;
    brandError.value = null;
    if (
      brandData.value &&
      (lastLoadedBrandDays.value !== requestedDays ||
        (brandData.value.period?.days !== undefined && Number(brandData.value.period.days) !== requestedDays))
    ) {
      brandData.value = null;
    }

    try {
      const data = await salesService.getSalesByBrand(requestedDays);
      if (requestId !== brandRequestSeq) return;
      brandData.value = data;
      lastLoadedBrandDays.value = requestedDays;
    } catch (err: any) {
      if (requestId !== brandRequestSeq) return;
      brandError.value = extractErrorMessage(err, 'Failed to load brand sales report.');
    } finally {
      if (requestId === brandRequestSeq) {
        isBrandLoading.value = false;
      }
    }
  };

  const fetchTopSellingProducts = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++topSellingRequestSeq;
    const requestedDays = days.value;
    isTopSellingLoading.value = true;
    topSellingError.value = null;
    if (topSellingData.value && Number(topSellingData.value.period?.days) !== requestedDays) {
      topSellingData.value = null;
    }
    failedTopSellingImages.value = {};
    try {
      const data = await productService.getTopSellingProducts(requestedDays);
      if (requestId !== topSellingRequestSeq) return;
      topSellingData.value = data;
    } catch (err: any) {
      if (requestId !== topSellingRequestSeq) return;
      topSellingError.value = extractErrorMessage(err, 'Failed to load top selling products.');
    } finally {
      if (requestId === topSellingRequestSeq) {
        isTopSellingLoading.value = false;
      }
    }
  };

  const fetchNewCustomersReport = async () => {
    if (!canViewCustomerReport.value) return;
    const requestId = ++newCustomersRequestSeq;
    const requestedDays = days.value;

    if (!isValidNewCustomersPeriod(requestedDays)) {
      newCustomersData.value = null;
      lastLoadedNewCustomersDays.value = null;
      newCustomersError.value = 'Reporting period must be an integer between 1 and 365 days.';
      isNewCustomersLoading.value = false;
      return;
    }

    isNewCustomersLoading.value = true;
    newCustomersError.value = null;
    if (
      newCustomersData.value &&
      (lastLoadedNewCustomersDays.value !== requestedDays ||
        (newCustomersData.value.period?.days !== undefined && Number(newCustomersData.value.period.days) !== requestedDays))
    ) {
      newCustomersData.value = null;
    }

    try {
      const data = await customerService.getNewCustomersReport(requestedDays);
      if (requestId !== newCustomersRequestSeq) return;
      newCustomersData.value = data;
      lastLoadedNewCustomersDays.value = requestedDays;
    } catch (err: any) {
      if (requestId !== newCustomersRequestSeq) return;
      newCustomersError.value = extractErrorMessage(err, 'Failed to load new customers report.');
    } finally {
      if (requestId === newCustomersRequestSeq) {
        isNewCustomersLoading.value = false;
      }
    }
  };

  const fetchCustomerOverview = async () => {
    if (!canViewCustomerReport.value) return;
    const requestId = ++customerOverviewRequestSeq;
    isCustomerOverviewLoading.value = true;
    customerOverviewError.value = null;
    try {
      const data = await customerService.getCustomersOverview();
      if (requestId !== customerOverviewRequestSeq) return;
      customerOverview.value = data;
    } catch (err: any) {
      if (requestId !== customerOverviewRequestSeq) return;
      customerOverviewError.value = extractErrorMessage(err, 'Failed to load the customer overview.');
    } finally {
      if (requestId === customerOverviewRequestSeq) {
        isCustomerOverviewLoading.value = false;
      }
    }
  };

  const fetchRestockInsight = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++restockInsightRequestSeq;
    const requestedDays = days.value;
    isRestockInsightLoading.value = true;
    restockInsightError.value = null;
    try {
      const data = await productService.getRestockInsight(requestedDays);
      if (requestId !== restockInsightRequestSeq) return;
      restockInsightData.value = data;
    } catch (err: any) {
      if (requestId !== restockInsightRequestSeq) return;
      restockInsightError.value = extractErrorMessage(err, 'Failed to load restock insight.');
    } finally {
      if (requestId === restockInsightRequestSeq) {
        isRestockInsightLoading.value = false;
      }
    }
  };

  const fetchTrafficReport = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++trafficRequestSeq;
    const requestedDays = days.value;
    isTrafficLoading.value = true;
    trafficError.value = null;
    try {
      const data = await analyticsService.getTrafficReport(requestedDays);
      if (requestId !== trafficRequestSeq) return;
      trafficData.value = data;
    } catch (err: any) {
      if (requestId !== trafficRequestSeq) return;
      trafficError.value = extractErrorMessage(err, 'Failed to load the GA4 traffic report.');
    } finally {
      if (requestId === trafficRequestSeq) {
        isTrafficLoading.value = false;
      }
    }
  };

  const fetchRecentOrders = async () => {
    if (!canViewSalesPerformance.value) return;
    const requestId = ++recentOrdersRequestSeq;
    isRecentOrdersLoading.value = true;
    recentOrdersError.value = null;
    try {
      const data = await salesService.getRecentOrders();
      if (requestId !== recentOrdersRequestSeq) return;
      recentOrders.value = Array.isArray(data) ? data : [];
    } catch (err: any) {
      if (requestId !== recentOrdersRequestSeq) return;
      recentOrdersError.value = extractErrorMessage(err, 'Failed to load recent orders.');
    } finally {
      if (requestId === recentOrdersRequestSeq) {
        isRecentOrdersLoading.value = false;
      }
    }
  };

  const fetchDashboardReports = async () => {
    if (!canViewSalesPerformance.value) return;
    await Promise.allSettled([
      Promise.allSettled([fetchPerformance(), fetchCategorySales()]),
      fetchBrandSales(),
      fetchTopSellingProducts()
    ]);
  };

  return {
    performanceData,
    isPerformanceLoading,
    performanceError,
    categoryData,
    isCategoryLoading,
    categoryError,
    brandData,
    isBrandLoading,
    brandError,
    topSellingData,
    isTopSellingLoading,
    topSellingError,
    failedTopSellingImages,
    newCustomersData,
    isNewCustomersLoading,
    newCustomersError,
    customerOverview,
    isCustomerOverviewLoading,
    customerOverviewError,
    restockInsightData,
    isRestockInsightLoading,
    restockInsightError,
    trafficData,
    isTrafficLoading,
    trafficError,
    recentOrders,
    isRecentOrdersLoading,
    recentOrdersError,
    hasLoadedTodayOrders,
    todayOrdersSnapshot,
    lastOrderSnapshot,
    fetchPerformance,
    fetchCategorySales,
    fetchBrandSales,
    fetchTopSellingProducts,
    fetchNewCustomersReport,
    fetchCustomerOverview,
    fetchRestockInsight,
    fetchTrafficReport,
    fetchRecentOrders,
    fetchDashboardReports
  };
}
