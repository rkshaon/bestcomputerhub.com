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
import type { Order, OrderStatusOption } from '@/types/order';
import KanbanBoard from '@/components/admin/orders/KanbanBoard.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import { orderStatusStyle } from '@/utils/adminStatus';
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
const statuses = ref<OrderStatusOption[]>([]);
const transitions = ref<Record<string, string[]>>({});
const viewMode = ref<'table' | 'kanban'>('table');
const statsRef = ref<InstanceType<typeof OrderStatistics> | null>(null);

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
const bulkResults = ref<{ succeeded: number; failed: Array<{ orderNumber: string; error: string }> } | null>(null);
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

const openBulkConfirm = () => {
  if (!bulkTargetStatus.value || selectedOrders.value.length === 0) return;
  bulkResults.value = null;
  bulkPhase.value = 'confirm';
  isBulkModalOpen.value = true;
};

const runBulkStatusUpdate = async () => {
  const target = bulkTargetStatus.value;
  const jobs = selectedOrders.value.map(order => ({
    order,
    path: resolveOrderStatusPath({ currentStatus: order.status, targetStatus: target, transitions: transitions.value }) ?? []
  }));

  bulkProgress.value = { completed: 0, total: jobs.reduce((sum, job) => sum + job.path.length, 0) || jobs.length };
  bulkPhase.value = 'processing';

  const failed: Array<{ orderNumber: string; error: string }> = [];
  let succeeded = 0;

  for (const job of jobs) {
    if (job.path.length === 0) {
      failed.push({ orderNumber: job.order.orderNumber, error: 'No valid path to the target status.' });
      continue;
    }
    try {
      for (const step of job.path) {
        await salesService.updateStatus(job.order.id, step);
        bulkProgress.value.completed += 1;
      }
      succeeded += 1;
    } catch (err: any) {
      failed.push({ orderNumber: job.order.orderNumber, error: extractErrorMessage(err, 'Status update failed.') });
    }
  }

  bulkResults.value = { succeeded, failed };
  bulkPhase.value = 'done';
  if (succeeded > 0) {
    toastSuccess(`${succeeded} ${succeeded === 1 ? 'order' : 'orders'} updated to ${bulkTargetLabel.value}.`);
  }
};

const closeBulkModal = () => {
  if (bulkPhase.value === 'processing') return;
  isBulkModalOpen.value = false;
  if (bulkPhase.value === 'done') {
    clearOrderSelection();
    bulkTargetStatus.value = '';
    fetchOrders();
    statsRef.value?.refresh();
  }
};

// Reset page index to 1 when filters or itemsPerPage change
watch([debouncedSearchQuery, statusFilter, itemsPerPage], () => {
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
watch([searchQuery, statusFilter, currentPage, itemsPerPage], () => {
  const query: Record<string, any> = { ...route.query };

  if (searchQuery.value.trim()) query.search = searchQuery.value.trim();
  else delete query.search;

  if (statusFilter.value && statusFilter.value !== 'all') query.status = statusFilter.value;
  else delete query.status;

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
watch([currentPage, statusFilter, debouncedSearchQuery, itemsPerPage, viewMode], () => {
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

const clearFilters = () => { searchQuery.value = ''; statusFilter.value = 'all'; };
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
        <AdminRefreshButton :loading="isLoading" @click="() => { fetchOrders(); statsRef?.refresh(); }" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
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
          <button v-if="searchQuery || statusFilter !== 'all'" @click="clearFilters" class="text-muted-foreground hover:text-foreground text-xs font-bold p-2" title="Clear Filters"><X class="w-4 h-4" /></button>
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
      @confirm="runBulkStatusUpdate"
      @close="closeBulkModal"
    />
  </NuxtLayout>
</template>
