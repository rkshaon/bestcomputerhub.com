// File: /types/admin.ts

export interface InventoryAlert {
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  status: 'low' | 'out_of_stock';
}

export interface AdminStats {
  revenue: {
    total: number;
    growth: number;
    series: number[];
  };
  orders: {
    total: number;
    growth: number;
    series: number[];
  };
  customers: {
    total: number;
    growth: number;
  };
  avgOrderValue: {
    amount: number;
    growth: number;
  };
}

export interface SalesPerformanceLastOrder {
  id: number | string;
  customer_name?: string | null;
  customer_email?: string | null;
  sale_date?: string | null;
  created_at?: string | null;
  total_amount: number | string;
}

export interface SalesPerformanceOverview {
  total_orders: number;
  total_revenue: number | string;
  delivered_order_amount?: number | string | null;
  average_order_value: number | string;
}

export interface SalesPerformanceComparison {
  order_growth_percentage?: number | null;
  revenue_growth_percentage?: number | null;
}

export interface SalesPerformanceDailyPoint {
  date?: string;
  revenue?: number | string;
  order_count?: number;
}

export interface SalesPerformanceReport {
  overview?: SalesPerformanceOverview;
  comparison?: SalesPerformanceComparison;
  daily_trend?: SalesPerformanceDailyPoint[];
  today_orders?: number | null;
  last_order?: SalesPerformanceLastOrder | null;
}

export interface LiveVisitorsReport {
  count: number;
  as_of: string;
}

export interface TrafficPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

export interface TrafficChannel {
  channel: string;
  sessions: number;
}

export interface TrafficCountry {
  country: string;
  sessions: number;
}

/**
 * Sessions/conversion/channels/countries read from GA4. `configured` is
 * false (with `error` set) until the backend has a GA4 property + service
 * account set up for this deployment -- not a generic fetch error.
 */
export interface TrafficReport {
  configured: boolean;
  error?: string | null;
  period?: TrafficPeriod;
  total_sessions: number;
  conversion_rate: number;
  channels: TrafficChannel[];
  countries: TrafficCountry[];
}

export interface CategorySalesPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

export interface CategorySalesItem {
  id: number | string;
  name: string;
  slug: string;
  sales_amount: number | string;
  units_sold: number;
}

export interface CategorySalesReport {
  period?: CategorySalesPeriod;
  total_sales: number | string;
  categories: CategorySalesItem[];
}

export interface BrandSalesPeriod {
  days: number;
  start_date: string;
  end_date: string;
}

export interface BrandSalesItem {
  id: number | string;
  name: string;
  slug: string;
  sales_amount: number | string;
  units_sold: number;
}

export interface BrandSalesReport {
  period?: BrandSalesPeriod;
  total_sales: number | string;
  brands: BrandSalesItem[];
}

export interface RecentOrderItem {
  id: number | string;
  slug?: string | null;
  name: string;
}

export interface RecentOrder {
  invoice_number: string;
  customer_name: string;
  items: RecentOrderItem[];
  status: string;
  total: number | string;
}
