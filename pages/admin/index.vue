<!-- File: /pages/admin/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { AlertCircle, ShieldAlert, RotateCw } from 'lucide-vue-next';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useDashboardAttention } from '@/features/admin/dashboard/composables/useDashboardAttention';
import { useDashboardReports } from '@/features/admin/dashboard/composables/useDashboardReports';
import UiCard from '@/components/ui/UiCard.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import DashboardAttentionPanel from '@/features/admin/dashboard/components/DashboardAttentionPanel.vue';
import DashboardPeriodHeader from '@/features/admin/dashboard/components/DashboardPeriodHeader.vue';
import DashboardKpiGrid from '@/features/admin/dashboard/components/DashboardKpiGrid.vue';
import DashboardSalesTrendCard from '@/features/admin/dashboard/components/DashboardSalesTrendCard.vue';
import DashboardCategorySalesCard from '@/features/admin/dashboard/components/DashboardCategorySalesCard.vue';
import DashboardNewCustomersCard from '@/features/admin/dashboard/components/DashboardNewCustomersCard.vue';
import DashboardBrandSalesCard from '@/features/admin/dashboard/components/DashboardBrandSalesCard.vue';
import DashboardRecentOrdersCard from '@/features/admin/dashboard/components/DashboardRecentOrdersCard.vue';
import DashboardTopSellingCard from '@/features/admin/dashboard/components/DashboardTopSellingCard.vue';

definePageMeta({
  layout: false
});

const { hasPermission } = useAdminPermissions();
const canViewSalesPerformance = computed(() => hasPermission('sale_api.view_sale'));
const canViewCustomerReport = computed(() => hasPermission('customer_api.view_customerprofile'));

// The attention panel's sources need their own view permission.
const canViewProductAttention = computed(() => hasPermission('product_api.view_product'));
const canViewBrandAttention = computed(() => hasPermission('product_api.view_brand'));
const {
  items: attentionItems,
  isLoading: isAttentionLoading,
  error: attentionError,
  hasLoaded: hasLoadedAttention,
  fetchAttention
} = useDashboardAttention({ canViewProducts: canViewProductAttention, canViewBrands: canViewBrandAttention });

const performanceDays = ref<number>(90);

const {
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
  fetchRecentOrders,
  fetchDashboardReports
} = useDashboardReports({
  days: performanceDays,
  canViewSalesPerformance,
  canViewCustomerReport
});

const dailyTrend = computed(() => performanceData.value?.daily_trend || []);

const markTopSellingImageFailed = (index: number, url: string) => {
  const key = `${index}:${url}`;
  if (!failedTopSellingImages.value[key]) {
    failedTopSellingImages.value = {
      ...failedTopSellingImages.value,
      [key]: true
    };
  }
};

watch(performanceDays, () => {
  if (canViewSalesPerformance.value) {
    fetchDashboardReports();
  }
  if (canViewCustomerReport.value) {
    fetchNewCustomersReport();
  }
});

// Re-calls every dashboard API the user may see; used by the first load and the Refresh button.
const refreshDashboard = () =>
  Promise.allSettled([
    fetchAttention(),
    canViewSalesPerformance.value ? fetchDashboardReports() : undefined,
    canViewSalesPerformance.value ? fetchRecentOrders() : undefined,
    canViewCustomerReport.value ? fetchNewCustomersReport() : undefined
  ]);

const isRefreshing = computed(
  () =>
    isAttentionLoading.value ||
    isPerformanceLoading.value ||
    isCategoryLoading.value ||
    isBrandLoading.value ||
    isTopSellingLoading.value ||
    isNewCustomersLoading.value ||
    isRecentOrdersLoading.value
);

onMounted(refreshDashboard);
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

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isRefreshing" @click="refreshDashboard" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-700">
      <!-- Needs attention: first thing an admin sees; more sources can be added in useDashboardAttention -->
      <DashboardAttentionPanel
        v-if="canViewProductAttention"
        :items="attentionItems"
        :is-loading="isAttentionLoading"
        :error="attentionError"
        :has-loaded="hasLoadedAttention"
        @retry="fetchAttention"
      />

      <!-- Sales Performance Report Section -->
      <div v-if="canViewSalesPerformance" class="space-y-4">
        <!-- Compact Report Header & Shared Period Selector -->
        <DashboardPeriodHeader v-model:days="performanceDays" />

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
        <DashboardKpiGrid
          :performance-data="performanceData"
          :performance-error="performanceError"
          :is-performance-loading="isPerformanceLoading"
          :performance-days="performanceDays"
          :has-loaded-today-orders="hasLoadedTodayOrders"
          :today-orders-snapshot="todayOrdersSnapshot"
          :last-order-snapshot="lastOrderSnapshot"
        />

        <!-- Asymmetric 12-Column Analytics Grid: Daily Sales Trend (8) + Sales by Category (4) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <DashboardSalesTrendCard
            :daily-trend="dailyTrend"
            :performance-days="performanceDays"
            :is-loading="isPerformanceLoading"
            :error="performanceError"
            @retry="fetchPerformance"
          />

          <DashboardCategorySalesCard
            :category-data="categoryData"
            :performance-days="performanceDays"
            :is-loading="isCategoryLoading"
            :error="categoryError"
            @retry="fetchCategorySales"
          />
        </div>

      </div>

      <!-- Symmetric 12-Column Row: New Customers (6) + Sales by Brand (6). Each card has its own
           permission; when only one is visible it takes the full row. -->
      <div v-if="canViewCustomerReport || canViewSalesPerformance" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <DashboardNewCustomersCard
          v-if="canViewCustomerReport"
          :new-customers-data="newCustomersData"
          :performance-days="performanceDays"
          :is-loading="isNewCustomersLoading"
          :error="newCustomersError"
          :shares-row="canViewSalesPerformance"
          @retry="fetchNewCustomersReport"
        />

        <DashboardBrandSalesCard
          v-if="canViewSalesPerformance"
          :brand-data="brandData"
          :performance-days="performanceDays"
          :is-loading="isBrandLoading"
          :error="brandError"
          :shares-row="canViewCustomerReport"
          @retry="fetchBrandSales"
        />
      </div>

      <!-- Sales Performance Report Section (continued) -->
      <div v-if="canViewSalesPerformance" class="space-y-4">
        <!-- Asymmetric 12-Column Reports Row: Recent Orders (8) + Top Selling Products (4) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <DashboardRecentOrdersCard
            :recent-orders="recentOrders"
            :is-loading="isRecentOrdersLoading"
            :error="recentOrdersError"
            @retry="fetchRecentOrders"
          />

          <DashboardTopSellingCard
            :top-selling-data="topSellingData"
            :performance-days="performanceDays"
            :is-loading="isTopSellingLoading"
            :error="topSellingError"
            :failed-images="failedTopSellingImages"
            @retry="fetchTopSellingProducts"
            @image-error="markTopSellingImageFailed"
          />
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
