<!-- File: /pages/admin/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRuntimeConfig } from '#app';
import { useNow } from '@vueuse/core';
import {
  DollarSign,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Loader2,
  AlertCircle,
  ShieldAlert,
  Receipt,
  Clock,
  User,
  Mail,
  RotateCw,
  Package,
  ArrowRight
} from 'lucide-vue-next';
import { useSalesService } from '@/composables/useSalesService';
import { useProductService } from '@/composables/useProductService';
import { useCustomerService } from '@/composables/useCustomerService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { extractErrorMessage } from '@/composables/useToast';
import { formatCurrency, formatDate, formatRelativeTime, decodeHtmlEntities } from '@/utils';
import { resolveOriginFromUrl } from '@/utils/cms';
import {
  buildBrandSalesChartData,
  buildCategorySalesChartData,
  buildNewCustomersSeries,
  buildSalesTrendSeries,
  type CategorySalesMetric
} from '@/utils/chart';
import {
  toMoney,
  calculateDeliveredRevenuePercentage,
  formatDeliveredRevenuePercentage,
  normalizeComparisonGrowth,
  getOrderStatusBadgeMeta
} from '@/utils/order';
import type { ChartOptions } from 'chart.js';
import type {
  BrandSalesReport,
  CategorySalesReport,
  NewCustomersReport,
  SalesPerformanceReport,
  SalesPerformanceLastOrder,
  RecentOrder,
  RecentOrderItem,
  TopSellingProduct,
  TopSellingProductsReport
} from '@/types';
import DashboardStatCard from '@/features/admin/components/DashboardStatCard.vue';
import AdminLineChart, { type AdminLineChartDataset } from '@/features/admin/components/AdminLineChart.vue';
import AdminBarChart, { type AdminBarChartDataset } from '@/features/admin/components/AdminBarChart.vue';
import AdminPieChart from '@/features/admin/components/AdminPieChart.vue';
import UiCard from '@/components/ui/UiCard.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';

definePageMeta({
  layout: false
});

const salesService = useSalesService();
const productService = useProductService();
const customerService = useCustomerService();
const runtimeConfig = useRuntimeConfig();
const { hasPermission } = useAdminPermissions();
const canViewSalesPerformance = computed(() => hasPermission('sale_api.view_sale'));
const canViewCustomerReport = computed(() => hasPermission('customer_api.view_customerprofile'));

const performanceDays = ref<number>(90);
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

const activeTrendMetric = ref<'revenue' | 'orders'>('revenue');
const activeCategoryMetric = ref<CategorySalesMetric>('revenue');
const activeBrandMetric = ref<CategorySalesMetric>('revenue');

const periods = [
  { label: '7D', value: 7 },
  { label: '30D', value: 30 },
  { label: '60D', value: 60 },
  { label: '90D', value: 90 },
  { label: '180D', value: 180 },
  { label: '365D', value: 365 },
];

let performanceRequestSeq = 0;
let categoryRequestSeq = 0;
let brandRequestSeq = 0;
let topSellingRequestSeq = 0;
let newCustomersRequestSeq = 0;
let recentOrdersRequestSeq = 0;

const fetchPerformance = async () => {
  if (!canViewSalesPerformance.value) return;
  const requestId = ++performanceRequestSeq;
  const requestedDays = performanceDays.value;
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
  const requestedDays = performanceDays.value;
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

const isValidBrandSalesPeriod = (days: number): boolean =>
  Number.isInteger(days) && days >= 1 && days <= 365;

const fetchBrandSales = async () => {
  if (!canViewSalesPerformance.value) return;
  const requestId = ++brandRequestSeq;
  const requestedDays = performanceDays.value;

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
  const requestedDays = performanceDays.value;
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

const isValidNewCustomersPeriod = (days: number): boolean =>
  Number.isInteger(days) && days >= 1 && days <= 365;

const fetchNewCustomersReport = async () => {
  if (!canViewCustomerReport.value) return;
  const requestId = ++newCustomersRequestSeq;
  const requestedDays = performanceDays.value;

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

watch(performanceDays, () => {
  if (canViewSalesPerformance.value) {
    fetchDashboardReports();
  }
  if (canViewCustomerReport.value) {
    fetchNewCustomersReport();
  }
});

onMounted(() => {
  if (canViewSalesPerformance.value) {
    fetchDashboardReports();
    fetchRecentOrders();
  }
  if (canViewCustomerReport.value) {
    fetchNewCustomersReport();
  }
});

const overview = computed(() => performanceData.value?.overview ?? null);
const totalRevenueAmount = computed(() => toMoney(overview.value?.total_revenue));
const deliveredOrderAmount = computed(() => toMoney(overview.value?.delivered_order_amount));
const deliveredRevenuePercentageValue = computed(() =>
  calculateDeliveredRevenuePercentage(overview.value?.delivered_order_amount, overview.value?.total_revenue)
);
const deliveredRevenuePercentage = computed(() =>
  formatDeliveredRevenuePercentage(overview.value?.delivered_order_amount, overview.value?.total_revenue)
);
const deliveredRevenueWatermarkColorClass = computed(() => {
  const pct = deliveredRevenuePercentageValue.value;
  if (pct > 75) {
    return 'text-green-700/[0.18] dark:text-green-400/[0.18]';
  }
  if (pct > 50) {
    return 'text-yellow-600/[0.22] dark:text-yellow-400/[0.18]';
  }
  return 'text-red-700/[0.18] dark:text-red-400/[0.18]';
});
const deliveredRevenueWatermarkSizeClass = computed(() => {
  const length = deliveredRevenuePercentage.value.length;
  if (length <= 3) return 'text-[length:min(104cqh,45cqw)]';
  if (length === 4) return 'text-[length:min(104cqh,35cqw)]';
  return 'text-[length:min(104cqh,29cqw)]';
});
const averageOrderValueAmount = computed(() => toMoney(overview.value?.average_order_value));
const totalOrdersCount = computed<number>(() => {
  const raw = overview.value?.total_orders;
  if (raw === null || raw === undefined) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
});
const comparison = computed(() => performanceData.value?.comparison ?? null);
const revenueGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.revenue_growth_percentage));
const orderGrowth = computed(() => normalizeComparisonGrowth(comparison.value?.order_growth_percentage));
const dailyTrend = computed(() => performanceData.value?.daily_trend || []);

const todayOrders = computed<number>(() => {
  const raw = performanceData.value?.today_orders;
  if (raw !== null && raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return todayOrdersSnapshot.value;
});
const lastOrder = computed<SalesPerformanceLastOrder | null>(() => {
  if (performanceData.value?.last_order !== undefined) {
    return performanceData.value.last_order ?? null;
  }
  return lastOrderSnapshot.value;
});

const categoryItems = computed(() =>
  Array.isArray(categoryData.value?.categories) ? categoryData.value.categories : []
);
const categoryTotalSales = computed(() => toMoney(categoryData.value?.total_sales));
const categoryUnitsSummary = computed(() => buildCategorySalesChartData(categoryItems.value, 'units'));
const categoryPeriodDays = computed(() => {
  const days = Number(categoryData.value?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : performanceDays.value;
});

const brandItems = computed(() =>
  Array.isArray(brandData.value?.brands) ? brandData.value.brands : []
);
const brandRevenueSummary = computed(() => buildBrandSalesChartData(brandItems.value, 'revenue'));
const brandUnitsSummary = computed(() => buildBrandSalesChartData(brandItems.value, 'units'));
const brandTotalSales = computed(() => {
  const rawTotal = brandData.value?.total_sales;
  if (rawTotal !== undefined && rawTotal !== null && rawTotal !== '') {
    return toMoney(rawTotal);
  }
  return brandRevenueSummary.value.total;
});
const brandPeriodDays = computed(() => {
  const days = Number(brandData.value?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : performanceDays.value;
});
const brandDateRange = computed(() => {
  const start = brandData.value?.period?.start_date;
  const end = brandData.value?.period?.end_date;
  if (!start || !end) return '';
  const startFormatted = formatSaleDate(start);
  const endFormatted = formatSaleDate(end);
  if (startFormatted === 'N/A' || endFormatted === 'N/A') return '';
  return `${startFormatted} – ${endFormatted}`;
});

const topSellingProducts = computed<TopSellingProduct[]>(() =>
  Array.isArray(topSellingData.value?.products) ? topSellingData.value.products : []
);
const topSellingPeriodDays = computed(() => {
  const days = Number(topSellingData.value?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : performanceDays.value;
});
const topSellingDateRange = computed(() => {
  const start = topSellingData.value?.period?.start_date;
  const end = topSellingData.value?.period?.end_date;
  if (!start || !end) return '';
  const startFormatted = formatSaleDate(start);
  const endFormatted = formatSaleDate(end);
  if (startFormatted === 'N/A' || endFormatted === 'N/A') return '';
  return `${startFormatted} – ${endFormatted}`;
});

const mediaBaseOrigin = computed(() => {
  const publicCfg = runtimeConfig.public as Record<string, any> | undefined;
  return resolveOriginFromUrl(publicCfg?.mediaBase || publicCfg?.apiBase);
});

const resolveTopSellingImageUrl = (rawImage: string | { image?: string } | null | undefined): string => {
  const candidate = typeof rawImage === 'string'
    ? rawImage
    : (rawImage && typeof rawImage === 'object' && typeof rawImage.image === 'string' ? rawImage.image : '');
  const trimmed = candidate.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed) || trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return mediaBaseOrigin.value ? `${mediaBaseOrigin.value}${trimmed}` : trimmed;
  }
  return trimmed;
};

const getTopSellingImageKey = (index: number, url: string): string => `${index}:${url}`;

const markTopSellingImageFailed = (index: number, url: string) => {
  if (!url) return;
  const key = getTopSellingImageKey(index, url);
  if (!failedTopSellingImages.value[key]) {
    failedTopSellingImages.value = {
      ...failedTopSellingImages.value,
      [key]: true
    };
  }
};

const formatTopSellingCount = (value: number | string | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '0';
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)).toLocaleString('en-US') : '0';
};

const getTopSellingProductUrl = (item: TopSellingProduct): string | null => {
  if (typeof item?.slug !== 'string') return null;
  const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const topSellingColumns: UiTableColumn<TopSellingProduct>[] = [
  {
    key: 'rank',
    label: '#',
    align: 'center',
    width: '40px',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 whitespace-nowrap'
  },
  {
    key: 'product_name',
    label: 'Product',
    wrap: true,
    headerClass: '!px-2 !py-2.5',
    cellClass: '!px-2 !py-2.5 min-w-[130px]'
  },
  {
    key: 'sold_units',
    label: 'Sold Units',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  },
  {
    key: 'order_count',
    label: 'Orders',
    align: 'right',
    headerClass: '!px-2 !py-2.5 whitespace-nowrap',
    cellClass: '!px-2 !py-2.5 text-right whitespace-nowrap'
  }
];

const MAX_VISIBLE_RECENT_ORDER_ITEMS = 2;

const getRecentOrderItems = (order: RecentOrder): RecentOrderItem[] =>
  Array.isArray(order?.items) ? order.items : [];

const getVisibleRecentOrderItems = (order: RecentOrder): RecentOrderItem[] =>
  getRecentOrderItems(order).slice(0, MAX_VISIBLE_RECENT_ORDER_ITEMS);

const getRemainingRecentOrderItemsCount = (order: RecentOrder): number =>
  Math.max(0, getRecentOrderItems(order).length - MAX_VISIBLE_RECENT_ORDER_ITEMS);

const getRemainingRecentOrderItemsTooltip = (order: RecentOrder): string =>
  getRecentOrderItems(order)
    .slice(MAX_VISIBLE_RECENT_ORDER_ITEMS)
    .map((item) => decodeHtmlEntities(item?.name) || 'Unnamed Product')
    .join(', ');

const getRecentOrderItemUrl = (item: RecentOrderItem): string | null => {
  if (typeof item?.slug !== 'string') return null;
  const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
  return cleanSlug ? `/product/${cleanSlug}/` : null;
};

const recentOrdersColumns: UiTableColumn<RecentOrder>[] = [
  {
    key: 'invoice_number',
    label: 'Invoice',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'customer_name',
    label: 'Customer',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'items',
    label: 'Items',
    wrap: true,
    headerClass: '!px-2.5 !py-2.5 xl:!px-3',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 min-w-[160px] max-w-[260px]'
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap'
  },
  {
    key: 'total',
    label: 'Total',
    align: 'right',
    headerClass: '!px-2.5 !py-2.5 xl:!px-3 whitespace-nowrap',
    cellClass: '!px-2.5 !py-2.5 xl:!px-3 text-right whitespace-nowrap'
  }
];

const currentNow = useNow({ interval: 60_000 });

const formatSaleDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (dateOnlyMatch) {
    const localDate = new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]));
    if (!isNaN(localDate.getTime())) {
      const day = localDate.getDate();
      const month = localDate.toLocaleString('en-US', { month: 'short' });
      const year = localDate.getFullYear();
      return `${day} ${month}, ${year}`;
    }
  }
  return formatDate(dateString);
};

const formatLastOrderTimestamp = (order: SalesPerformanceLastOrder): string => {
  const relative = formatRelativeTime(order.created_at, {
    now: currentNow.value,
    fallback: '',
  });
  if (relative) {
    return relative;
  }
  return formatSaleDate(order.sale_date);
};

const formatLastOrderTooltip = (order: SalesPerformanceLastOrder): string | undefined => {
  if (typeof order.created_at === 'string' && order.created_at.trim()) {
    const parsed = new Date(order.created_at.trim());
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      });
    }
  }
  const saleDateFallback = formatSaleDate(order.sale_date);
  return saleDateFallback !== 'N/A' ? saleDateFallback : undefined;
};

const salesTrendSeries = computed(() => buildSalesTrendSeries(dailyTrend.value, activeTrendMetric.value));

const salesTrendDatasets = computed<AdminLineChartDataset[]>(() => {
  const isRevenue = activeTrendMetric.value === 'revenue';
  const color = isRevenue ? '#059669' : '#2563EB';
  const fill = isRevenue ? 'rgba(5, 150, 105, 0.12)' : 'rgba(37, 99, 235, 0.12)';

  return [
    {
      label: isRevenue ? 'Revenue' : 'Orders',
      data: salesTrendSeries.value.values,
      borderColor: color,
      backgroundColor: fill,
      borderWidth: 2.5,
      fill: true,
      tension: 0.3
    }
  ];
});

const salesTrendOptions = computed<ChartOptions<'line'>>(() => ({
  scales: {
    y: {
      beginAtZero: true,
      ticks: activeTrendMetric.value === 'orders' ? { precision: 0 } : {}
    }
  }
}));

const formatTrendYAxis = (value: number): string => {
  if (activeTrendMetric.value === 'revenue') {
    return formatCurrency(value);
  }
  return Math.round(value).toLocaleString('en-US');
};

const formatTrendTooltipValue = (value: number): string => {
  if (activeTrendMetric.value === 'revenue') {
    return formatCurrency(value);
  }
  const count = Math.round(value);
  return `${count.toLocaleString('en-US')} ${count === 1 ? 'order' : 'orders'}`;
};

const formatTrendTooltipTitle = (label: string, index: number): string => {
  return salesTrendSeries.value.fullDates[index] || label;
};

const newCustomersDailyTrend = computed(() =>
  Array.isArray(newCustomersData.value?.daily_trend) ? newCustomersData.value.daily_trend : []
);

const newCustomersPeriodDays = computed(() => {
  const days = Number(newCustomersData.value?.period?.days);
  return Number.isFinite(days) && days > 0 ? days : performanceDays.value;
});

const newCustomersDateRange = computed(() => {
  const start = newCustomersData.value?.period?.start_date;
  const end = newCustomersData.value?.period?.end_date;
  if (!start || !end) return '';
  const startFormatted = formatSaleDate(start);
  const endFormatted = formatSaleDate(end);
  if (startFormatted === 'N/A' || endFormatted === 'N/A') return '';
  return `${startFormatted} – ${endFormatted}`;
});

const newCustomersSeries = computed(() => buildNewCustomersSeries(newCustomersDailyTrend.value));

const newCustomersDatasets = computed<AdminBarChartDataset[]>(() => [
  {
    label: 'New Customers',
    data: newCustomersSeries.value.values,
    themeRole: 'primary',
    borderRadius: 6,
    maxBarThickness: 36
  }
]);

const newCustomersChartOptions = computed<ChartOptions<'bar'>>(() => ({
  scales: {
    y: {
      beginAtZero: true,
      suggestedMax: 1,
      ticks: {
        precision: 0
      }
    }
  }
}));

const formatNewCustomersYAxis = (value: number): string => {
  return Math.round(value).toLocaleString('en-US');
};

const formatNewCustomersTooltipValue = (value: number): string => {
  const count = Math.round(value);
  return count.toLocaleString('en-US');
};

const formatNewCustomersTooltipTitle = (label: string, index: number): string => {
  return newCustomersSeries.value.fullDates[index] || label;
};

const kpiCardLayoutClasses = {
  cardClass: 'p-4 sm:p-5 xl:p-3 rounded-xl',
  iconBoxClass: 'w-11 h-11 xl:w-9 xl:h-9 rounded-xl',
  iconClass: 'w-5 h-5',
  valueClass: 'text-2xl sm:text-3xl xl:text-xl',
};
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Dashboard
        </h1>
      </div>
    </template>

    <div class="space-y-4 animate-in fade-in duration-700">
      <!-- Sales Performance Report Section -->
      <div v-if="canViewSalesPerformance" class="space-y-4">
        <!-- Compact Report Header & Shared Period Selector -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-xl px-4 py-3 shadow-sm">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h2 class="text-base sm:text-lg font-display font-bold tracking-tight text-foreground">
              Sales Performance Report
            </h2>
            <span class="text-[11px] font-medium text-muted-foreground">
              Last {{ performanceDays }} days
            </span>
          </div>

          <div class="flex items-center gap-1 flex-wrap bg-muted/50 p-1 rounded-xl border border-border">
            <button
              v-for="p in periods"
              :key="p.value"
              type="button"
              @click="performanceDays = p.value"
              :class="[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                performanceDays === p.value
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              ]"
            >
              {{ p.label }}
            </button>
          </div>
        </div>

        <!-- Scoped Performance Report Error Banner (does not hide Category Sales or live cards) -->
        <div
          v-if="performanceError"
          class="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs font-bold flex items-center justify-between gap-3 flex-wrap"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ performanceError }}</span>
          </div>
          <button
            type="button"
            @click="fetchPerformance"
            :disabled="isPerformanceLoading"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isPerformanceLoading }" />
            <span>Retry</span>
          </button>
        </div>

        <!-- Summary & Overview KPI Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)] gap-3">
          <DashboardStatCard
            label="Total Revenue"
            :value="performanceError && !performanceData ? '—' : formatCurrency(totalRevenueAmount)"
            :icon="DollarSign"
            :trend="performanceError && !performanceData ? undefined : revenueGrowth"
            :trend-tooltip="`Revenue growth compared to previous ${performanceDays} days`"
            :is-loading="isPerformanceLoading"
            color="bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600"
            v-bind="kpiCardLayoutClasses"
          >
            <template #background>
              <div
                v-if="!isPerformanceLoading && !(performanceError && !performanceData)"
                class="w-full h-full flex items-end justify-end pr-3 sm:pr-4 xl:pr-2.5 [container-type:size]"
              >
                <span
                  :class="[
                    'font-display font-black leading-none tracking-tighter whitespace-nowrap translate-y-[0.1em] transition-colors duration-300',
                    deliveredRevenueWatermarkSizeClass,
                    deliveredRevenueWatermarkColorClass
                  ]"
                >
                  {{ deliveredRevenuePercentage }}
                </span>
              </div>
            </template>
            <template #footer>
              <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] space-y-0.5">
                <div class="flex items-center justify-between gap-2">
                  <span
                    class="text-muted-foreground font-medium"
                    title="Share of Total Revenue from delivered orders"
                  >
                    Delivered ({{ deliveredRevenuePercentage }})
                  </span>
                  <span class="font-bold text-foreground tabular-nums">
                    {{ performanceError && !performanceData ? '—' : formatCurrency(deliveredOrderAmount) }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2 text-muted-foreground">
                  <span>Last {{ performanceDays }} days</span>
                  <span v-if="revenueGrowth !== undefined">vs. prev. {{ performanceDays }}d</span>
                </div>
              </div>
            </template>
          </DashboardStatCard>

          <DashboardStatCard
            label="Total Orders"
            :value="performanceError && !performanceData ? '—' : totalOrdersCount.toLocaleString()"
            :icon="ShoppingBag"
            :trend="performanceError && !performanceData ? undefined : orderGrowth"
            :trend-tooltip="`Order volume growth compared to previous ${performanceDays} days`"
            :is-loading="isPerformanceLoading"
            to="/admin/orders/"
            color="bg-blue-100 dark:bg-blue-950/30 text-blue-600"
            v-bind="kpiCardLayoutClasses"
          >
            <template #footer>
              <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
                <span>Last {{ performanceDays }} days</span>
                <span v-if="orderGrowth !== undefined">vs. prev. {{ performanceDays }}d</span>
              </div>
            </template>
          </DashboardStatCard>

          <DashboardStatCard
            label="Average Order Value"
            :value="performanceError && !performanceData ? '—' : formatCurrency(averageOrderValueAmount)"
            :icon="TrendingUp"
            :is-loading="isPerformanceLoading"
            color="bg-amber-100 dark:bg-amber-950/30 text-amber-600"
            v-bind="kpiCardLayoutClasses"
          >
            <template #footer>
              <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
                <span>Last {{ performanceDays }} days</span>
                <span>Per order avg.</span>
              </div>
            </template>
          </DashboardStatCard>

          <!-- Real-time Operational Cards (stay visible independently of performance loading state) -->
          <DashboardStatCard
            label="Today's Orders"
            :value="hasLoadedTodayOrders ? todayOrders.toLocaleString('en-US') : '—'"
            :icon="ShoppingCart"
            to="/admin/orders/"
            color="bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600"
            v-bind="kpiCardLayoutClasses"
          >
            <template #footer>
              <div class="pt-2 border-t border-border/70 text-[11px] xl:text-[10px] flex items-center justify-between gap-2 text-muted-foreground">
                <span>Today</span>
                <span>Live count</span>
              </div>
            </template>
          </DashboardStatCard>

          <UiCard class="sm:col-span-2 xl:col-span-1 p-4 sm:p-5 xl:p-3 rounded-xl flex flex-col justify-center">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center shrink-0 bg-violet-100 dark:bg-violet-950/30 text-violet-600">
                <Receipt class="w-5 h-5" />
              </div>

              <div v-if="lastOrder" class="flex-1 min-w-0 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Last Order</p>
                  <span
                    class="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0"
                    :title="formatLastOrderTooltip(lastOrder)"
                  >
                    <Clock class="w-3 h-3 text-muted-foreground shrink-0" />
                    <span>{{ formatLastOrderTimestamp(lastOrder) }}</span>
                  </span>
                </div>

                <div class="flex items-baseline justify-between gap-2 flex-wrap">
                  <NuxtLink
                    :to="`/admin/orders/${lastOrder.id}/`"
                    class="text-xl sm:text-2xl xl:text-lg font-display font-black tracking-tight text-foreground hover:text-primary transition-colors"
                  >
                    #{{ lastOrder.id }}
                  </NuxtLink>
                  <p class="text-xl sm:text-2xl xl:text-lg font-display font-black tracking-tight text-foreground">
                    {{ formatCurrency(toMoney(lastOrder.total_amount)) }}
                  </p>
                </div>

                <div class="pt-1.5 border-t border-border/70 flex flex-col sm:flex-row sm:items-center xl:flex-col xl:items-stretch gap-1 sm:gap-4 xl:gap-0.5 text-[11px] text-muted-foreground">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <User class="w-3 h-3 text-muted-foreground shrink-0" />
                    <span class="font-semibold text-foreground truncate">{{ lastOrder.customer_name || 'Guest Customer' }}</span>
                  </div>
                  <div class="flex items-center gap-1.5 min-w-0">
                    <Mail class="w-3 h-3 text-muted-foreground shrink-0" />
                    <span class="truncate">{{ lastOrder.customer_email || 'No email provided' }}</span>
                  </div>
                </div>
              </div>

              <div v-else class="flex-1 min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Last Order</p>
                <p class="text-sm font-display font-bold text-foreground">
                  {{ performanceError && !performanceData ? 'Unavailable' : isPerformanceLoading && !performanceData ? 'Loading...' : 'No orders yet' }}
                </p>
                <p class="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  Most recent order details will appear here.
                </p>
              </div>
            </div>
          </UiCard>
        </div>

        <!-- Asymmetric 12-Column Analytics Grid: Daily Sales Trend (8) + Sales by Category (4) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <!-- Daily Trend Visualization (8 cols) -->
          <UiCard class="lg:col-span-8 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
              <div>
                <h3 class="text-base font-display font-bold">Daily Sales Trend</h3>
                <p class="text-xs text-muted-foreground mt-0.5">
                  Showing daily breakdown for the last {{ performanceDays }} days
                </p>
              </div>

              <!-- Metric Toggle -->
              <div class="flex items-center gap-1 self-start sm:self-auto bg-muted/50 p-1 rounded-xl border border-border">
                <button
                  type="button"
                  @click="activeTrendMetric = 'revenue'"
                  :class="[
                    'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    activeTrendMetric === 'revenue' ? 'bg-emerald-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  ]"
                >
                  Revenue
                </button>
                <button
                  type="button"
                  @click="activeTrendMetric = 'orders'"
                  :class="[
                    'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    activeTrendMetric === 'orders' ? 'bg-blue-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  ]"
                >
                  Orders
                </button>
              </div>
            </div>

            <!-- Loading State -->
            <div v-if="isPerformanceLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
              <Loader2 class="w-5 h-5 text-primary animate-spin" />
              <span class="text-xs font-bold text-muted-foreground">Loading sales trend...</span>
            </div>

            <!-- Error State -->
            <div
              v-else-if="performanceError"
              class="flex-1 min-h-[240px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
            >
              <div class="flex items-center gap-2">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>{{ performanceError }}</span>
              </div>
              <button
                type="button"
                @click="fetchPerformance"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCw class="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>

            <!-- Empty State -->
            <div
              v-else-if="!dailyTrend || dailyTrend.length === 0"
              class="flex-1 min-h-[240px] flex items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground"
            >
              No daily trend data available for this period.
            </div>

            <!-- Chart Area -->
            <template v-else>
              <div class="flex-1 flex flex-col justify-center min-w-0">
                <AdminLineChart
                  :labels="salesTrendSeries.labels"
                  :datasets="salesTrendDatasets"
                  :options="salesTrendOptions"
                  height-class="h-56 sm:h-64 pt-1"
                  :y-axis-formatter="formatTrendYAxis"
                  :tooltip-value-formatter="formatTrendTooltipValue"
                  :tooltip-title-formatter="formatTrendTooltipTitle"
                  aria-label="Daily sales trend chart"
                />
              </div>

              <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
                <span>Showing {{ dailyTrend.length }} {{ dailyTrend.length === 1 ? 'day' : 'days' }}</span>
                <span class="font-bold text-foreground tabular-nums">
                  Peak {{ activeTrendMetric === 'revenue' ? 'Revenue' : 'Orders' }}:
                  {{ activeTrendMetric === 'revenue' ? formatCurrency(salesTrendSeries.peak) : salesTrendSeries.peak.toLocaleString('en-US') }}
                </span>
              </div>
            </template>
          </UiCard>

          <!-- Sales by Category (4 cols) -->
          <UiCard class="lg:col-span-4 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
            <div class="border-b border-border pb-3.5">
              <h3 class="text-base font-display font-bold">Sales by Category</h3>
              <p class="text-xs text-muted-foreground mt-0.5">
                Category share for the last {{ categoryPeriodDays }} days
              </p>
            </div>

            <!-- Independent Category Loading State -->
            <div v-if="isCategoryLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
              <Loader2 class="w-5 h-5 text-primary animate-spin" />
              <span class="text-xs font-bold text-muted-foreground">Loading category sales...</span>
            </div>

            <!-- Independent Category Error State with Retry -->
            <div
              v-else-if="categoryError"
              class="flex-1 min-h-[240px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
            >
              <div class="flex items-center gap-2">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>{{ categoryError }}</span>
              </div>
              <button
                type="button"
                @click="fetchCategorySales"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCw class="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>

            <!-- Doughnut Chart & Ranked Legend -->
            <template v-else>
              <div class="flex-1 flex flex-col justify-between min-w-0">
                <AdminPieChart
                  v-model:metric="activeCategoryMetric"
                  :categories="categoryItems"
                  aria-label="Sales by category doughnut chart"
                />
              </div>

              <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
                <span>
                  {{ categoryItems.length }} {{ categoryItems.length === 1 ? 'category' : 'categories' }}
                </span>
                <span class="font-bold text-foreground tabular-nums">
                  <template v-if="activeCategoryMetric === 'revenue'">
                    Total: {{ formatCurrency(categoryTotalSales) }}
                  </template>
                  <template v-else>
                    Total: {{ categoryUnitsSummary.total.toLocaleString('en-US') }} {{ categoryUnitsSummary.total === 1 ? 'unit' : 'units' }}
                  </template>
                </span>
              </div>
            </template>
          </UiCard>
        </div>

      </div>

      <!-- Symmetric 12-Column Row: New Customers (6) + Sales by Brand (6). Each card has its own
           permission; when only one is visible it takes the full row. -->
      <div v-if="canViewCustomerReport || canViewSalesPerformance" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <!-- New Customers -->
        <UiCard
          v-if="canViewCustomerReport"
          :class="canViewSalesPerformance ? 'lg:col-span-6' : 'lg:col-span-12'"
          class="min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <h3 class="text-base font-display font-bold">New Customers</h3>
              <p class="text-xs text-muted-foreground mt-0.5">
                <template v-if="isNewCustomersLoading">
                  Loading new customer registrations for the last {{ performanceDays }} days...
                </template>
                <template v-else>
                  Daily new customer registrations for the last {{ newCustomersPeriodDays }} days
                </template>
              </p>
            </div>
            <span
              v-if="!isNewCustomersLoading && !newCustomersError && newCustomersDateRange"
              class="text-[11px] text-muted-foreground tabular-nums shrink-0"
            >
              {{ newCustomersDateRange }}
            </span>
          </div>

          <!-- Independent New Customers Loading State -->
          <div v-if="isNewCustomersLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
            <Loader2 class="w-5 h-5 text-primary animate-spin" />
            <span class="text-xs font-bold text-muted-foreground">Loading new customers report...</span>
          </div>

          <!-- Independent New Customers Error State with Retry -->
          <div
            v-else-if="newCustomersError"
            class="flex-1 min-h-[240px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
          >
            <div class="flex items-center gap-2">
              <AlertCircle class="w-4 h-4 shrink-0" />
              <span>{{ newCustomersError }}</span>
            </div>
            <button
              type="button"
              @click="fetchNewCustomersReport"
              :disabled="isNewCustomersLoading"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isNewCustomersLoading }" />
              <span>Retry</span>
            </button>
          </div>

          <!-- Empty State -->
          <div
            v-else-if="newCustomersDailyTrend.length === 0"
            class="flex-1 min-h-[240px] flex items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center text-xs text-muted-foreground"
          >
            No new customer data available for this period.
          </div>

          <!-- Bar Chart Area -->
          <template v-else>
            <div class="flex-1 flex flex-col justify-center min-w-0">
              <AdminBarChart
                :labels="newCustomersSeries.labels"
                :datasets="newCustomersDatasets"
                :options="newCustomersChartOptions"
                height-class="h-56 sm:h-64 pt-1"
                empty-message="No new customer data available for this period."
                :y-axis-formatter="formatNewCustomersYAxis"
                :tooltip-value-formatter="formatNewCustomersTooltipValue"
                :tooltip-title-formatter="formatNewCustomersTooltipTitle"
                aria-label="New customers daily bar chart"
              />
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
              <span>
                Showing {{ newCustomersDailyTrend.length }} {{ newCustomersDailyTrend.length === 1 ? 'day' : 'days' }}
              </span>
              <span class="font-bold text-foreground tabular-nums">
                Peak: {{ newCustomersSeries.peak.toLocaleString('en-US') }} {{ newCustomersSeries.peak === 1 ? 'customer' : 'customers' }} / day
              </span>
            </div>
          </template>
        </UiCard>

        <!-- Sales by Brand -->
        <UiCard
          v-if="canViewSalesPerformance"
          :class="canViewCustomerReport ? 'lg:col-span-6' : 'lg:col-span-12'"
          class="min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4"
        >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
              <div>
                <h3 class="text-base font-display font-bold">Sales by Brand</h3>
                <p class="text-xs text-muted-foreground mt-0.5">
                  <template v-if="isBrandLoading">
                    Loading brand sales for the last {{ performanceDays }} days...
                  </template>
                  <template v-else>
                    Brand share for the last {{ brandPeriodDays }} days
                  </template>
                </p>
              </div>
              <span
                v-if="!isBrandLoading && !brandError && brandDateRange"
                class="text-[11px] text-muted-foreground tabular-nums shrink-0"
              >
                {{ brandDateRange }}
              </span>
            </div>

            <!-- Independent Brand Loading State -->
            <div v-if="isBrandLoading" class="flex-1 min-h-[240px] flex items-center justify-center gap-3">
              <Loader2 class="w-5 h-5 text-primary animate-spin" />
              <span class="text-xs font-bold text-muted-foreground">Loading brand sales...</span>
            </div>

            <!-- Independent Brand Error State with Retry -->
            <div
              v-else-if="brandError"
              class="flex-1 min-h-[240px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
            >
              <div class="flex items-center gap-2">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>{{ brandError }}</span>
              </div>
              <button
                type="button"
                @click="fetchBrandSales"
                :disabled="isBrandLoading"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isBrandLoading }" />
                <span>Retry</span>
              </button>
            </div>

            <!-- Doughnut Chart & Ranked Legend -->
            <template v-else>
              <div class="flex-1 flex flex-col justify-between min-w-0">
                <AdminPieChart
                  v-model:metric="activeBrandMetric"
                  variant="brand"
                  :brands="brandItems"
                  empty-message="No brand sales data available for this period."
                  aria-label="Sales by brand doughnut chart"
                  layout-class="flex flex-col sm:flex-row sm:items-center lg:flex-col lg:items-stretch xl:flex-row xl:items-center"
                />
              </div>

              <div class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border">
                <span>
                  {{ brandItems.length }} {{ brandItems.length === 1 ? 'brand' : 'brands' }}
                </span>
                <span class="font-bold text-foreground tabular-nums">
                  <template v-if="activeBrandMetric === 'revenue'">
                    Total: {{ formatCurrency(brandTotalSales) }}
                  </template>
                  <template v-else>
                    Total: {{ brandUnitsSummary.total.toLocaleString('en-US') }} {{ brandUnitsSummary.total === 1 ? 'unit' : 'units' }}
                  </template>
                </span>
              </div>
            </template>
        </UiCard>
      </div>

      <!-- Sales Performance Report Section (continued) -->
      <div v-if="canViewSalesPerformance" class="space-y-4">
        <!-- Asymmetric 12-Column Reports Row: Recent Orders (8) + Top Selling Products (4) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <!-- Recent Orders (8 cols) -->
          <UiCard class="lg:col-span-8 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
              <div>
                <h3 class="text-base font-display font-bold">Recent Orders</h3>
                <p class="text-xs text-muted-foreground mt-0.5">
                  <template v-if="isRecentOrdersLoading">
                    Loading latest customer orders...
                  </template>
                  <template v-else>
                    Latest orders across the store
                  </template>
                </p>
              </div>
              <NuxtLink
                to="/admin/orders/"
                class="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline underline-offset-4 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm shrink-0"
              >
                <span>View All Orders</span>
                <ArrowRight class="w-3.5 h-3.5" aria-hidden="true" />
              </NuxtLink>
            </div>

            <!-- Independent Recent Orders Error State with Retry -->
            <div
              v-if="recentOrdersError"
              class="flex-1 min-h-[180px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
            >
              <div class="flex items-center gap-2">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>{{ recentOrdersError }}</span>
              </div>
              <button
                type="button"
                @click="fetchRecentOrders"
                :disabled="isRecentOrdersLoading"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRecentOrdersLoading }" />
                <span>Retry</span>
              </button>
            </div>

            <template v-else>
              <!-- Tablet & Desktop Compact Table -->
              <div class="hidden md:block flex-1 min-w-0">
                <UiTable
                  :columns="recentOrdersColumns"
                  :data="recentOrders"
                  key-field="invoice_number"
                  :loading="isRecentOrdersLoading"
                  :loading-rows="5"
                  :hoverable="true"
                  wrapper-class="bg-transparent dark:bg-transparent border-0 shadow-none rounded-none"
                >
                  <template #cell-invoice_number="{ item }">
                    <span class="font-mono text-xs font-bold text-foreground tracking-tight">
                      {{ item.invoice_number || '—' }}
                    </span>
                  </template>

                  <template #cell-customer_name="{ item }">
                    <span class="text-xs sm:text-sm font-semibold text-foreground">
                      {{ item.customer_name?.trim() ? decodeHtmlEntities(item.customer_name.trim()) : 'Guest Customer' }}
                    </span>
                  </template>

                  <template #cell-items="{ item }">
                    <span v-if="getRecentOrderItems(item).length === 0" class="text-xs text-muted-foreground italic">
                      No items
                    </span>
                    <div v-else class="flex flex-col gap-0.5 min-w-0">
                      <template
                        v-for="(orderItem, itemIdx) in getVisibleRecentOrderItems(item)"
                        :key="`${item.invoice_number}-item-${orderItem.id ?? itemIdx}-${itemIdx}`"
                      >
                        <NuxtLink
                          v-if="getRecentOrderItemUrl(orderItem)"
                          :to="getRecentOrderItemUrl(orderItem)!"
                          class="text-xs font-medium text-foreground hover:text-primary hover:underline underline-offset-4 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm transition-colors"
                        >
                          {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                        </NuxtLink>
                        <span
                          v-else
                          class="text-xs font-medium text-foreground truncate"
                        >
                          {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                        </span>
                      </template>
                      <span
                        v-if="getRemainingRecentOrderItemsCount(item) > 0"
                        class="inline-flex items-center self-start text-[11px] font-semibold text-muted-foreground"
                        :title="getRemainingRecentOrderItemsTooltip(item)"
                      >
                        +{{ getRemainingRecentOrderItemsCount(item) }} more
                      </span>
                    </div>
                  </template>

                  <template #cell-status="{ item }">
                    <UiBadge :variant="getOrderStatusBadgeMeta(item.status).variant" size="xs">
                      {{ getOrderStatusBadgeMeta(item.status).label }}
                    </UiBadge>
                  </template>

                  <template #cell-total="{ item }">
                    <span class="text-xs sm:text-sm font-display font-extrabold text-foreground tabular-nums">
                      {{ formatCurrency(toMoney(item.total)) }}
                    </span>
                  </template>

                  <template #empty>
                    <div class="flex flex-col items-center justify-center text-center py-2">
                      <Receipt class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
                      <p class="text-xs font-bold text-foreground">No recent orders yet.</p>
                      <p class="text-xs text-muted-foreground mt-1">
                        Latest store orders will appear here once placed.
                      </p>
                    </div>
                  </template>
                </UiTable>
              </div>

              <!-- Mobile Compact Stacked List (no page-level horizontal overflow) -->
              <div class="md:hidden flex-1 min-w-0">
                <div v-if="isRecentOrdersLoading" class="divide-y divide-border/70 animate-pulse">
                  <div v-for="i in 4" :key="`recent-order-skeleton-${i}`" class="py-3 first:pt-1 last:pb-1 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="h-3.5 w-32 rounded bg-muted"></div>
                      <div class="h-5 w-16 rounded-full bg-muted"></div>
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <div class="h-3.5 w-24 rounded bg-muted"></div>
                      <div class="h-4 w-20 rounded bg-muted"></div>
                    </div>
                    <div class="h-3 w-44 rounded bg-muted"></div>
                  </div>
                </div>

                <div
                  v-else-if="recentOrders.length === 0"
                  class="flex flex-col items-center justify-center text-center py-8"
                >
                  <Receipt class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
                  <p class="text-xs font-bold text-foreground">No recent orders yet.</p>
                  <p class="text-xs text-muted-foreground mt-1">
                    Latest store orders will appear here once placed.
                  </p>
                </div>

                <div v-else class="divide-y divide-border/70">
                  <div
                    v-for="(order, index) in recentOrders"
                    :key="order.invoice_number || `mobile-recent-order-${index}`"
                    class="py-3 first:pt-1 last:pb-1 space-y-1.5"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-xs font-bold text-foreground tracking-tight break-all min-w-0">
                        {{ order.invoice_number || '—' }}
                      </span>
                      <UiBadge
                        :variant="getOrderStatusBadgeMeta(order.status).variant"
                        size="xs"
                        class="shrink-0"
                      >
                        {{ getOrderStatusBadgeMeta(order.status).label }}
                      </UiBadge>
                    </div>

                    <div class="flex items-baseline justify-between gap-3">
                      <span class="text-xs font-semibold text-foreground truncate min-w-0">
                        {{ order.customer_name?.trim() ? decodeHtmlEntities(order.customer_name.trim()) : 'Guest Customer' }}
                      </span>
                      <span class="text-sm font-display font-extrabold text-foreground tabular-nums shrink-0">
                        {{ formatCurrency(toMoney(order.total)) }}
                      </span>
                    </div>

                    <div class="flex flex-col gap-0.5 min-w-0">
                      <span v-if="getRecentOrderItems(order).length === 0" class="text-xs text-muted-foreground italic">
                        No items
                      </span>
                      <template v-else>
                        <template
                          v-for="(orderItem, itemIdx) in getVisibleRecentOrderItems(order)"
                          :key="`mobile-${order.invoice_number}-item-${orderItem.id ?? itemIdx}-${itemIdx}`"
                        >
                          <NuxtLink
                            v-if="getRecentOrderItemUrl(orderItem)"
                            :to="getRecentOrderItemUrl(orderItem)!"
                            class="text-xs text-muted-foreground hover:text-primary hover:underline underline-offset-4 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm transition-colors"
                          >
                            {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                          </NuxtLink>
                          <span v-else class="text-xs text-muted-foreground truncate">
                            {{ decodeHtmlEntities(orderItem.name) || 'Unnamed Product' }}
                          </span>
                        </template>
                        <span
                          v-if="getRemainingRecentOrderItemsCount(order) > 0"
                          class="inline-flex items-center self-start text-[11px] font-semibold text-muted-foreground"
                          :title="getRemainingRecentOrderItemsTooltip(order)"
                        >
                          +{{ getRemainingRecentOrderItemsCount(order) }} more
                        </span>
                      </template>
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="!isRecentOrdersLoading && recentOrders.length > 0"
                class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border"
              >
                <span>
                  Showing {{ recentOrders.length }} recent {{ recentOrders.length === 1 ? 'order' : 'orders' }}
                </span>
                <span>Live store snapshot</span>
              </div>
            </template>
          </UiCard>

          <!-- Top Selling Products (4 cols) -->
          <UiCard class="lg:col-span-4 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col justify-between gap-4">
            <div class="flex flex-col sm:flex-row lg:flex-col 2xl:flex-row sm:items-center lg:items-start 2xl:items-center justify-between gap-1.5 border-b border-border pb-3.5">
              <div>
                <h3 class="text-base font-display font-bold">Top Selling Products</h3>
                <p class="text-xs text-muted-foreground mt-0.5">
                  <template v-if="isTopSellingLoading">
                    Loading top products for the last {{ performanceDays }} days...
                  </template>
                  <template v-else>
                    Top products by units sold for the last {{ topSellingPeriodDays }} days
                  </template>
                </p>
              </div>
              <span
                v-if="!isTopSellingLoading && !topSellingError && topSellingDateRange"
                class="text-[11px] text-muted-foreground tabular-nums shrink-0"
              >
                {{ topSellingDateRange }}
              </span>
            </div>

            <!-- Independent Top Selling Products Error State with Retry -->
            <div
              v-if="topSellingError"
              class="flex-1 min-h-[180px] flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold"
            >
              <div class="flex items-center gap-2">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>{{ topSellingError }}</span>
              </div>
              <button
                type="button"
                @click="fetchTopSellingProducts"
                :disabled="isTopSellingLoading"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isTopSellingLoading }" />
                <span>Retry</span>
              </button>
            </div>

            <!-- Top Selling Products Table (Loading Skeleton, Empty State, and Ranked Rows) -->
            <template v-else>
              <div class="flex-1 min-w-0">
                <UiTable
                  :columns="topSellingColumns"
                  :data="topSellingProducts"
                  :loading="isTopSellingLoading"
                  :loading-rows="5"
                  :hoverable="true"
                  wrapper-class="bg-transparent dark:bg-transparent border-0 shadow-none rounded-none"
                >
                  <template #cell-rank="{ index }">
                    <span
                      :class="[
                        'w-6 h-6 rounded-md text-xs font-bold inline-flex items-center justify-center tabular-nums',
                        index === 0
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                      ]"
                    >
                      {{ index + 1 }}
                    </span>
                  </template>

                  <template #cell-product_name="{ item, index }">
                    <div class="flex items-center gap-2 min-w-0">
                      <div class="w-8 h-8 rounded-lg bg-muted/60 border border-border/70 overflow-hidden shrink-0 flex items-center justify-center">
                        <img
                          v-if="resolveTopSellingImageUrl(item.default_image) && !failedTopSellingImages[getTopSellingImageKey(index, resolveTopSellingImageUrl(item.default_image))]"
                          :src="resolveTopSellingImageUrl(item.default_image)"
                          :alt="decodeHtmlEntities(item.product_name) || 'Product image'"
                          class="w-full h-full object-cover"
                          loading="lazy"
                          @error="markTopSellingImageFailed(index, resolveTopSellingImageUrl(item.default_image))"
                        />
                        <Package v-else class="w-3.5 h-3.5 text-muted-foreground/70" aria-hidden="true" />
                      </div>
                      <NuxtLink
                        v-if="getTopSellingProductUrl(item)"
                        :to="getTopSellingProductUrl(item)!"
                        class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words hover:text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm transition-colors"
                      >
                        {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
                      </NuxtLink>
                      <span
                        v-else
                        class="text-xs font-semibold text-foreground leading-snug line-clamp-2 break-words"
                      >
                        {{ decodeHtmlEntities(item.product_name) || 'Unnamed Product' }}
                      </span>
                    </div>
                  </template>

                  <template #cell-sold_units="{ item }">
                    <span class="text-xs sm:text-sm font-display font-extrabold text-foreground tabular-nums">
                      {{ formatTopSellingCount(item.sold_units) }}
                    </span>
                  </template>

                  <template #cell-order_count="{ item }">
                    <span class="text-xs font-medium text-muted-foreground tabular-nums">
                      {{ formatTopSellingCount(item.order_count) }}
                    </span>
                  </template>

                  <template #empty>
                    <div class="flex flex-col items-center justify-center text-center py-2">
                      <Package class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
                      <p class="text-xs font-bold text-foreground">No top selling products for this period.</p>
                      <p class="text-xs text-muted-foreground mt-1">
                        No product unit sales were recorded in the selected date range.
                      </p>
                    </div>
                  </template>
                </UiTable>
              </div>

              <div
                v-if="!isTopSellingLoading && topSellingProducts.length > 0"
                class="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground pt-2.5 border-t border-border"
              >
                <span>
                  Showing top {{ topSellingProducts.length }} {{ topSellingProducts.length === 1 ? 'product' : 'products' }}
                </span>
                <span v-if="topSellingDateRange" class="tabular-nums">
                  Period: {{ topSellingDateRange }}
                </span>
              </div>
            </template>
          </UiCard>
        </div>
      </div>

      <!-- Permission Fallback -->
      <UiCard v-if="!canViewSalesPerformance && !canViewCustomerReport" class="p-6 rounded-xl border border-border">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <ShieldAlert class="w-5 h-5" />
          </div>
          <div class="space-y-1">
            <h2 class="text-base font-display font-bold text-foreground">No Reports Available</h2>
            <p class="text-xs text-muted-foreground leading-relaxed">
              You don't have permission to view any dashboard reports yet. Use the navigation menu to access your permitted modules.
            </p>
          </div>
        </div>
      </UiCard>
    </div>
  </NuxtLayout>
</template>
