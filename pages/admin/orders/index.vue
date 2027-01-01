<!-- File: /pages/admin/orders/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Eye, 
  Download,
  Calendar,
  CreditCard,
  Package,
  LayoutGrid,
  List,
  X
} from 'lucide-vue-next';
import { useSalesService } from '@/composables/useSalesService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useRowSelection } from '@/composables/useRowSelection';
import { toastSuccess, extractErrorMessage } from '@/composables/useToast';
import { formatCurrency, cn, formatDate } from '@/utils';
import { resolveOrderStatusPath } from '@/utils/order';
import {
  describeBulkBlock,
  needsPaymentDetailsToConfirm,
  runBulkStatusJobs,
  type BulkRetryItem
} from '@/utils/orderBulk';
import type { Order, OrderStatusOption } from '@/types/order';
import KanbanBoard from '@/components/admin/orders/KanbanBoard.vue';
import OrderInvoiceButtons from '@/components/commerce/OrderInvoiceButtons.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import { orderStatusStyle } from '@/utils/adminStatus';
import { ORDER_DATE_RANGE_OPTIONS, orderDateRangeParams, parseOrderDateRange } from '@/utils/orderDateRange';
import OrderPeriodCards from '@/components/admin/orders/OrderPeriodCards.vue';
import OrderStatistics from '@/components/admin/orders/OrderStatistics.vue';
import OrderBulkStatusBar from '@/components/admin/orders/OrderBulkStatusBar.vue';
import OrderBulkStatusConfirmModal from '@/components/admin/orders/OrderBulkStatusConfirmModal.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

useSeoMeta({ title: 'Order Fulfilment', robots: 'noindex, nofollow' });

const baseTableColumns: UiTableColumn<Order>[] = [
  { key: 'orderInfo', label: 'Order Info', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'customer', label: 'Customer', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'status', label: 'Status', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'payment', label: 'Payment', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'totalAmount', label: 'Total', align: 'right', headerClass: 'px-6 py-4 text-right whitespace-nowrap', cellClass: 'px-6 py-4 text-right whitespace-nowrap' },
  { key: 'createdAt', label: 'Date', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-6 py-4 text-right whitespace-nowrap', cellClass: 'px-6 py-4 text-right whitespace-nowrap' },
];
const selectColumn: UiTableColumn<Order> = {
  key: 'select',
  label: '',
  headerClass: 'px-4 py-4 w-10',
  cellClass: 'px-4 py-4 w-10'
};

const route = useRoute();
const router = useRouter();

const { canEditInModule } = useAdminPermissions();
const canEditOrders = computed(() => canEditInModule('orders'));

const tableColumns = computed<UiTableColumn<Order>[]>(() =>
  canEditOrders.value ? [selectColumn, ...baseTableColumns] : baseTableColumns
);

const salesService = useSalesService();
const orders = ref<Order[]>([]);
const totalCount = ref(0);
const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const statusFilter = ref(route.query.status ? String(route.query.status) : 'all');
const dateRange = ref(parseOrderDateRange(route.query.range));
const customFrom = ref(route.query.from ? String(route.query.from) : '');
const customTo = ref(route.query.to ? String(route.query.to) : '');
const statuses = ref<OrderStatusOption[]>([]);
const transitions = ref<Record<string, string[]>>({});
const viewMode = ref<'table' | 'kanban'>('table');
const statsRef = ref<InstanceType<typeof OrderStatistics> | null>(null);
const periodRef = ref<InstanceType<typeof OrderPeriodCards> | null>(null);

const navigateToOrder = (order: Order) => router.push(`/admin/orders/${order.id}`);

const isLoading = ref(false);
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const fetchOrders = async () => {
  isLoading.value = true;
  try {
    const params: Record<string, any> = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };
    if (debouncedSearchQuery.value.trim()) {
      params.search = debouncedSearchQuery.value.trim();
    }
    if (statusFilter.value && statusFilter.value !== 'all') {
      params.status = statusFilter.value;
    }
    const dateParams = orderDateRangeParams(dateRange.value, { from: customFrom.value, to: customTo.value });
    Object.assign(params, dateParams);
    const result = await salesService.getSales(params);
    orders.value = result.results || [];
    totalCount.value = result.count || 0;
  } catch (err: any) {
    console.error('Failed to fetch orders:', err);
  } finally {
    isLoading.value = false;
  }
};

const updateRouteAndFetch = () => {
  const query: Record<string, any> = { ...route.query };

  if (debouncedSearchQuery.value.trim()) query.search = debouncedSearchQuery.value.trim();
  else delete query.search;

  if (statusFilter.value && statusFilter.value !== 'all') query.status = statusFilter.value;
  else delete query.status;

  if (currentPage.value > 1) query.page = String(currentPage.value);
  else delete query.page;

  if (itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;

  router.replace({ query });
  fetchOrders();
};

const fetchStatuses = async () => {
  try {
    const data = await salesService.getStatuses();
    statuses.value = data.statuses;
    transitions.value = data.transitions;
  } catch (err) {
    console.error('Failed to fetch order statuses', err);
  }
};

// BULK STATUS SELECTION & UPDATE (current page only; see issue #569/#820:
// the backend has no bulk endpoint, so each order is walked one status
// at a time through the existing single-order update-status call).
const {
  selectedIds: selectedOrderIds,
  isAllSelected: isAllOrdersSelected,
  isSomeSelected: isSomeOrdersSelected,
  toggleSelectAll: toggleSelectAllOrders,
  toggleSelect: toggleSelectOrder,
  clearSelection: clearOrderSelection
} = useRowSelection(orders);

const bulkTargetStatus = ref('');
const isBulkModalOpen = ref(false);
const bulkPhase = ref<'confirm' | 'processing' | 'done'>('confirm');
const bulkProgress = ref({ completed: 0, total: 0 });
const bulkResults = ref<{ succeeded: number; failed: Array<{ orderNumber: string; error: string }>; notProcessed: number } | null>(null);
// Failed and not-processed orders a retry can still update, each with the
// status it was actually left at.
const bulkRetryItems = ref<BulkRetryItem[]>([]);
const bulkSucceededTotal = ref(0);
const bulkStopRequested = ref(false);
const isBulkApplying = computed(() => isBulkModalOpen.value && bulkPhase.value === 'processing');

const selectedOrders = computed(() => {
  const idSet = new Set(selectedOrderIds.value);
  return orders.value.filter(o => idSet.has(String(o.id)));
});

// Only offer target statuses every selected order can actually reach, so a
// mixed selection never silently drops an order from the bulk action.
const bulkTargetOptions = computed<OrderStatusOption[]>(() => {
  if (selectedOrders.value.length === 0 || statuses.value.length === 0) return [];

  let reachable: Set<string> | null = null;
  for (const order of selectedOrders.value) {
    const orderReachable = new Set(
      statuses.value
        .filter(status => {
          const path = resolveOrderStatusPath({
            currentStatus: order.status,
            targetStatus: status.value,
            transitions: transitions.value
          });
          return path !== null && path.length > 0;
        })
        .map(status => status.value.toUpperCase())
    );
    if (reachable === null) {
      reachable = orderReachable;
    } else {
      const previous: Set<string> = reachable;
      reachable = new Set([...previous].filter(s => orderReachable.has(s)));
    }
    if (reachable.size === 0) break;
  }

  const reachableSet = reachable ?? new Set<string>();
  return statuses.value.filter(status => reachableSet.has(status.value.toUpperCase()));
});

const bulkMaxSteps = computed(() => {
  if (!bulkTargetStatus.value) return 0;
  return selectedOrders.value.reduce((max, order) => {
    const path = resolveOrderStatusPath({
      currentStatus: order.status,
      targetStatus: bulkTargetStatus.value,
      transitions: transitions.value
    });
    return Math.max(max, path?.length ?? 0);
  }, 0);
});

const bulkTargetLabel = computed(
  () => bulkTargetOptions.value.find(o => o.value.toUpperCase() === bulkTargetStatus.value.toUpperCase())?.label
    ?? bulkTargetStatus.value
);

// Why Apply is unavailable: too many orders, or point-of-sale orders that
// need a payment method to be confirmed (a bulk run never sends one).
const bulkBlockedReason = computed(() => {
  const target = bulkTargetStatus.value;
  const paymentBlockedCount = target
    ? selectedOrders.value.filter(order => needsPaymentDetailsToConfirm(
      order.channel,
      resolveOrderStatusPath({ currentStatus: order.status, targetStatus: target, transitions: transitions.value }) ?? []
    )).length
    : 0;
  return describeBulkBlock({ selectedCount: selectedOrders.value.length, paymentBlockedCount });
});

const openBulkConfirm = () => {
  if (!bulkTargetStatus.value || selectedOrders.value.length === 0 || bulkBlockedReason.value) return;
  bulkResults.value = null;
  bulkRetryItems.value = [];
  bulkSucceededTotal.value = 0;
  bulkPhase.value = 'confirm';
  isBulkModalOpen.value = true;
};

const runBulk = async (items: BulkRetryItem[]) => {
  const target = bulkTargetStatus.value;
  const jobs = items.map(item => ({
    ...item,
    path: resolveOrderStatusPath({ currentStatus: item.currentStatus, targetStatus: target, transitions: transitions.value }) ?? []
  }));

  bulkProgress.value = { completed: 0, total: jobs.reduce((sum, job) => sum + job.path.length, 0) || jobs.length };
  bulkStopRequested.value = false;
  bulkPhase.value = 'processing';

  const result = await runBulkStatusJobs({
    jobs,
    updateStatus: (id, status) => salesService.updateStatus(id, status),
    shouldStop: () => bulkStopRequested.value,
    onStep: () => { bulkProgress.value.completed += 1; },
    errorMessage: err => extractErrorMessage(err, 'Status update failed.')
  });

  bulkSucceededTotal.value += result.succeeded;
  bulkRetryItems.value = [
    ...result.failed.flatMap(failure => (failure.retry ? [failure.retry] : [])),
    ...result.notProcessed
  ];
  bulkResults.value = {
    succeeded: bulkSucceededTotal.value,
    failed: result.failed.map(({ orderNumber, error }) => ({ orderNumber, error })),
    notProcessed: result.notProcessed.length
  };
  bulkPhase.value = 'done';
  if (result.succeeded > 0) {
    toastSuccess(`${result.succeeded} ${result.succeeded === 1 ? 'order' : 'orders'} updated to ${bulkTargetLabel.value}.`);
  }
};

const runBulkStatusUpdate = () => runBulk(
  selectedOrders.value.map(order => ({ id: order.id, orderNumber: order.orderNumber, currentStatus: order.status }))
);

const retryBulkStatusUpdate = () => runBulk(bulkRetryItems.value);

// Finishes the order in progress, then skips the rest (never between steps).
const stopBulkStatusUpdate = () => {
  bulkStopRequested.value = true;
};

const closeBulkModal = () => {
  if (bulkPhase.value === 'processing') return;
  isBulkModalOpen.value = false;
  if (bulkPhase.value === 'done') {
    clearOrderSelection();
    bulkTargetStatus.value = '';
    fetchOrders();
    statsRef.value?.refresh();
    periodRef.value?.refresh();
  }
};

// Reset page index to 1 when filters or itemsPerPage change
watch([debouncedSearchQuery, statusFilter, dateRange, customFrom, customTo, itemsPerPage], () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchOrders();
  }
});

// Fetch active page data when currentPage changes
watch(currentPage, () => {
  fetchOrders();
});

// Keep list state in the URL
watch([searchQuery, statusFilter, dateRange, customFrom, customTo, currentPage, itemsPerPage], () => {
  const query: Record<string, any> = { ...route.query };

  if (searchQuery.value.trim()) query.search = searchQuery.value.trim();
  else delete query.search;

  if (statusFilter.value && statusFilter.value !== 'all') query.status = statusFilter.value;
  else delete query.status;

  if (dateRange.value !== 'all') query.range = dateRange.value;
  else delete query.range;

  if (dateRange.value === 'custom' && customFrom.value) query.from = customFrom.value;
  else delete query.from;

  if (dateRange.value === 'custom' && customTo.value) query.to = customTo.value;
  else delete query.to;

  if (currentPage.value > 1) query.page = String(currentPage.value);
  else delete query.page;

  if (itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;

  router.replace({ query });
});

// Sync state from URL query parameter changes (e.g. browser back/forward navigation)
watch(() => route.query, (newQuery) => {
  const newSearch = newQuery.search ? String(newQuery.search) : '';
  if (searchQuery.value !== newSearch) {
    searchQuery.value = newSearch;
  }

  const newStatus = newQuery.status ? String(newQuery.status) : 'all';
  if (statusFilter.value !== newStatus) {
    statusFilter.value = newStatus;
  }

  const newRange = parseOrderDateRange(newQuery.range);
  if (dateRange.value !== newRange) dateRange.value = newRange;
  const newFrom = newQuery.from ? String(newQuery.from) : '';
  if (customFrom.value !== newFrom) customFrom.value = newFrom;
  const newTo = newQuery.to ? String(newQuery.to) : '';
  if (customTo.value !== newTo) customTo.value = newTo;

  const newPage = newQuery.page ? parseInt(String(newQuery.page)) || 1 : 1;
  if (currentPage.value !== newPage) {
    currentPage.value = newPage;
  }

  const newPageSize = newQuery.pageSize ? parseInt(String(newQuery.pageSize)) || 10 : 10;
  if (itemsPerPage.value !== newPageSize) {
    itemsPerPage.value = newPageSize;
  }
});

// Selection only ever refers to rows on the current page, so it can't
// survive a page, filter or view change without pointing at stale ids.
watch([currentPage, statusFilter, dateRange, customFrom, customTo, debouncedSearchQuery, itemsPerPage, viewMode], () => {
  clearOrderSelection();
  bulkTargetStatus.value = '';
});

// If the selection changes such that the chosen target is no longer a
// common reachable status, drop it rather than leave a stale choice.
watch(bulkTargetOptions, (options) => {
  if (bulkTargetStatus.value && !options.some(o => o.value.toUpperCase() === bulkTargetStatus.value.toUpperCase())) {
    bulkTargetStatus.value = '';
  }
});

onMounted(() => {
  fetchOrders();
  fetchStatuses();
});

const getStatusConfig = (status: Order['status']) => orderStatusStyle(status);

const clearFilters = () => { searchQuery.value = ''; statusFilter.value = 'all'; dateRange.value = 'all'; customFrom.value = ''; customTo.value = ''; };
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl font-display font-extrabold tracking-tight text-foreground">Order Fulfilment</h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="() => { fetchOrders(); statsRef?.refresh(); periodRef?.refresh(); }" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <OrderPeriodCards ref="periodRef" />
      <OrderStatistics ref="statsRef" v-model="statusFilter" :statuses="statuses" />
      <!-- Search & Filters -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <div class="flex items-center gap-3 w-full sm:w-auto">
          <UiSearchInput v-model="searchQuery" placeholder="Search orders..." class="w-full sm:w-72" />
          
          <div class="flex items-center bg-muted/60 p-1 rounded-lg border border-border/80">
            <button @click="viewMode = 'table'" :class="cn('h-7 w-7 rounded-md flex items-center justify-center transition-all', viewMode === 'table' ? 'bg-background text-primary shadow-2xs' : 'text-muted-foreground hover:text-foreground')" title="Table View"><List class="w-3.5 h-3.5" /></button>
            <button @click="viewMode = 'kanban'" :class="cn('h-7 w-7 rounded-md flex items-center justify-center transition-all', viewMode === 'kanban' ? 'bg-background text-primary shadow-2xs' : 'text-muted-foreground hover:text-foreground')" title="Kanban View"><LayoutGrid class="w-3.5 h-3.5" /></button>
          </div>
        </div>

        <div class="flex items-center gap-3 self-end sm:self-center">
          <AdminFilterSelect v-model="statusFilter" aria-label="Filter by order status">
            <option value="all">All Statuses</option>
            <option v-for="status in statuses" :key="status.value" :value="status.value">{{ status.label }}</option>
          </AdminFilterSelect>
          <AdminFilterSelect v-model="dateRange" aria-label="Filter by order date">
            <option v-for="option in ORDER_DATE_RANGE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
          </AdminFilterSelect>
          <template v-if="dateRange === 'custom'">
            <input v-model="customFrom" type="date" :max="customTo || undefined" aria-label="From date" class="h-9 px-2 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20" />
            <span class="text-xs text-muted-foreground">to</span>
            <input v-model="customTo" type="date" :min="customFrom || undefined" aria-label="To date" class="h-9 px-2 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20" />
          </template>
          <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
            <AdminFilterSelect v-model="itemsPerPage" aria-label="Select items per page">
              <option :value="5">5 / page</option>
              <option :value="10">10 / page</option>
              <option :value="25">25 / page</option>
              <option :value="50">50 / page</option>
              <option :value="100">100 / page</option>
              <option :value="1000">1000 / page</option>
            </AdminFilterSelect>
          </div>
          <button v-if="searchQuery || statusFilter !== 'all' || dateRange !== 'all'" @click="clearFilters" class="text-muted-foreground hover:text-foreground text-xs font-bold p-2" title="Clear Filters"><X class="w-4 h-4" /></button>
        </div>
      </div>

      <!-- Table View -->
      <UiTable v-if="viewMode === 'table'" :columns="tableColumns" :data="orders" :loading="isLoading" key-field="id" @row-click="navigateToOrder" row-class="cursor-pointer">
        <template v-if="canEditOrders && selectedOrderIds.length > 0" #header>
          <OrderBulkStatusBar
            v-model:target="bulkTargetStatus"
            :selected-count="selectedOrderIds.length"
            :target-options="bulkTargetOptions"
            :is-applying="isBulkApplying"
            :blocked-reason="bulkBlockedReason"
            @apply="openBulkConfirm"
            @clear="clearOrderSelection"
          />
        </template>

        <template #header-select>
          <input
            type="checkbox"
            :checked="isAllOrdersSelected"
            :ref="(el) => { if (el) (el as HTMLInputElement).indeterminate = isSomeOrdersSelected; }"
            @click.stop
            @change="toggleSelectAllOrders"
            aria-label="Select all orders on this page"
            class="h-4 w-4 rounded border-input cursor-pointer"
          />
        </template>
        <template #cell-select="{ item: order }">
          <input
            type="checkbox"
            :checked="selectedOrderIds.includes(String(order.id))"
            @click.stop
            @change="toggleSelectOrder(order.id)"
            :aria-label="`Select order ${order.orderNumber}`"
            class="h-4 w-4 rounded border-input cursor-pointer"
          />
        </template>

        <template #cell-orderInfo="{ item: order }">
          <div class="flex flex-col"><span class="font-mono text-xs font-bold tracking-tighter">{{ order.orderNumber }}</span></div>
        </template>
        <template #cell-customer="{ item: order }">
          <div class="flex flex-col"><span class="text-sm font-bold">{{ order.customerName }}</span><span class="text-[10px] text-muted-foreground">Client</span></div>
        </template>
        <template #cell-status="{ item: order }">
          <div :class="cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border', getStatusConfig(order.status).badgeBg, getStatusConfig(order.status).color, getStatusConfig(order.status).border)">
            <component :is="getStatusConfig(order.status).icon" class="w-3 h-3" />
            {{ order.status }}
          </div>
        </template>
        <template #cell-payment="{ item: order }">
          <span :class="cn('text-[10px] font-bold uppercase tracking-widest', order.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600')">{{ order.paymentStatus }}</span>
        </template>
        <template #cell-totalAmount="{ item: order }"><span class="text-sm font-bold">{{ formatCurrency(order.totalAmount) }}</span></template>
        <template #cell-createdAt="{ item: order }"><span class="text-xs text-muted-foreground">{{ formatDate(order.createdAt) }}</span></template>
        <template #cell-actions="{ item: order }">
          <div class="flex items-center justify-end gap-1">
            <OrderInvoiceButtons :order="order" scope="staff" variant="icon" />
            <NuxtLink :to="`/admin/orders/${order.id}`" class="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors" title="View details" aria-label="View details"><Eye class="w-4 h-4" /></NuxtLink>
            <button class="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors" title="More options" aria-label="More options" @click.stop><MoreVertical class="w-4 h-4" /></button>
          </div>
        </template>
        <template #footer><UiPagination v-model:current-page="currentPage" :total-pages="totalPages" :total-count="totalCount" :items-per-page="itemsPerPage" item-label="orders" /></template>
      </UiTable>

      <!-- Kanban View -->
      <KanbanBoard v-else :orders="orders" :statuses="statuses" :transitions="transitions || {}" :update-status="salesService.updateStatus" @status-updated="fetchOrders" />
    </div>

    <OrderBulkStatusConfirmModal
      :is-open="isBulkModalOpen"
      :phase="bulkPhase"
      :target-label="bulkTargetLabel"
      :selected-count="selectedOrderIds.length"
      :max-steps="bulkMaxSteps"
      :progress="bulkProgress"
      :results="bulkResults"
      :retryable-count="bulkRetryItems.length"
      :is-stopping="bulkStopRequested"
      @confirm="runBulkStatusUpdate"
      @retry="retryBulkStatusUpdate"
      @stop="stopBulkStatusUpdate"
      @close="closeBulkModal"
    />
  </NuxtLayout>
</template>
