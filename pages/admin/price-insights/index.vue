<!-- File: /pages/admin/price-insights/index.vue -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { refDebounced } from '@vueuse/core';
import {
  ArrowLeft,
  Link2,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  ExternalLink,
  History
} from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import { useProductService } from '@/composables/useProductService';
import { usePriceWatchService } from '@/composables/usePriceWatchService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import {
  toastSuccess,
  handleApiError,
  extractErrorMessage
} from '@/composables/useToast';
import { cn, decodeHtmlEntities, formatRelativeTime } from '@/utils';
import {
  deltaClass,
  fetchStatusMeta,
  formatDelta,
  formatFetchedAt,
  formatWatchPrice
} from '@/utils/priceWatchDisplay';
import type {
  CompetitorPriceSnapshot,
  CompetitorProductLink,
  LinkProductSummary,
  Product,
  ProductPriceComparison
} from '@/types';
import CompetitorLinkModal from '@/features/admin/price-watch/components/CompetitorLinkModal.vue';
import PriceWatchDeleteModal from '@/features/admin/price-watch/components/PriceWatchDeleteModal.vue';

definePageMeta({
  layout: 'admin'
});

// Competitor prices are internal data (issue #542): everything here is
// behind the price_watch_api model permissions. Values (deltas,
// percentages) come computed from the backend and are only formatted -
// a missing price renders as "—", never as an invented amount.

const route = useRoute();
const router = useRouter();
const productService = useProductService();
const priceWatchService = usePriceWatchService();
const { hasPermission, canViewModule, canEditInModule } = useAdminPermissions();

const canViewPrices = computed(() =>
  hasPermission('price_watch_api.view_competitorproductlink')
  || canViewModule('/admin/price-insights')
);
const canManageLinks = computed(() =>
  hasPermission('price_watch_api.add_competitorproductlink')
  || hasPermission('price_watch_api.change_competitorproductlink')
  || canEditInModule('/admin/price-insights')
);
const canRefresh = computed(() =>
  hasPermission('price_watch_api.refresh_competitor_prices')
);

// --- Product search ------------------------------------------------
const searchQuery = ref('');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const searchResults = ref<Product[]>([]);
const isSearching = ref(false);

watch(debouncedSearchQuery, async (query) => {
  const term = query.trim();
  if (!term) {
    searchResults.value = [];
    return;
  }
  isSearching.value = true;
  try {
    const response = await productService.getProductsList({
      page: 1,
      page_size: 8,
      search: term
    });
    searchResults.value = response.results ?? [];
  } catch (err: unknown) {
    handleApiError(err, 'Failed to search products.');
  } finally {
    isSearching.value = false;
  }
});

// --- Comparison ----------------------------------------------------
const selectedProduct = ref<LinkProductSummary | null>(null);
const comparison = ref<ProductPriceComparison | null>(null);
const isLoadingComparison = ref(false);

const loadComparison = async (product: LinkProductSummary) => {
  selectedProduct.value = product;
  searchResults.value = [];
  searchQuery.value = '';
  isLoadingComparison.value = true;
  try {
    comparison.value = await priceWatchService.getProductPrices(product.id);
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load the competitor prices.');
  } finally {
    isLoadingComparison.value = false;
  }
};

const rows = computed(() => comparison.value?.competitors ?? []);

const clearSelection = () => {
  selectedProduct.value = null;
  comparison.value = null;
  fetchAllLinks();
};

// --- All linked products (default view, no product selected) -------
const allLinks = ref<CompetitorProductLink[]>([]);
const allLinksTotalCount = ref(0);
const isLoadingAllLinks = ref(false);
const allLinksError = ref<string | null>(null);

const allLinksCurrentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const allLinksPageSize = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);
const allLinksTotalPages = computed(() => Math.ceil(allLinksTotalCount.value / allLinksPageSize.value) || 1);

const fetchAllLinks = async () => {
  isLoadingAllLinks.value = true;
  allLinksError.value = null;
  try {
    const response = await priceWatchService.getLinks({
      page: allLinksCurrentPage.value,
      page_size: allLinksPageSize.value
    });
    allLinksTotalCount.value = response.count;
    allLinks.value = response.results ?? [];
  } catch (err: unknown) {
    allLinksError.value = extractErrorMessage(err, 'Failed to load linked products.');
    handleApiError(err, 'Failed to load linked products.');
  } finally {
    isLoadingAllLinks.value = false;
  }
};

watch(allLinksPageSize, () => {
  if (allLinksCurrentPage.value !== 1) {
    allLinksCurrentPage.value = 1;
  } else if (!selectedProduct.value) {
    fetchAllLinks();
  }
});

watch(allLinksCurrentPage, () => {
  if (!selectedProduct.value) fetchAllLinks();
});

watch([allLinksCurrentPage, allLinksPageSize], () => {
  const query: Record<string, string> = { ...(route.query as Record<string, string>) };
  if (allLinksCurrentPage.value !== 1) query.page = String(allLinksCurrentPage.value);
  else delete query.page;
  if (allLinksPageSize.value !== 10) query.pageSize = String(allLinksPageSize.value);
  else delete query.pageSize;
  router.replace({ query });
});

const allLinksColumns: UiTableColumn<CompetitorProductLink>[] = [
  { key: 'product', label: 'Product', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'competitor', label: 'Competitor', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'status', label: 'Fetch status', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'price', label: 'Their price', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' },
  { key: 'fetched', label: 'Last fetched', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' }
];

onMounted(async () => {
  const productIdParam = route.query.productId;
  if (productIdParam) {
    try {
      const product = await productService.getProductDetails(String(productIdParam));
      await loadComparison({
        id: product.id,
        name: decodeHtmlEntities(product.name),
        slug: product.slug
      });
      return;
    } catch (err: unknown) {
      handleApiError(err, 'Failed to load the linked product.');
    }
  }
  await fetchAllLinks();
});

// --- Row actions ---------------------------------------------------
const refreshingId = ref<string | number | null>(null);

const queueRefresh = async (linkId: number | string) => {
  if (refreshingId.value) return;
  refreshingId.value = linkId;
  try {
    await priceWatchService.queueLinkRefresh(linkId);
    toastSuccess(
      'Price refresh queued — the price appears after the background fetch runs.'
    );
  } catch (err: unknown) {
    handleApiError(err, 'Failed to queue the price refresh.');
  } finally {
    refreshingId.value = null;
  }
};

// --- History (per link, on demand) --------------------------------
const historyLinkId = ref<string | number | null>(null);
const historySnapshots = ref<CompetitorPriceSnapshot[]>([]);
const isLoadingHistory = ref(false);

const toggleHistory = async (linkId: number | string) => {
  if (historyLinkId.value === linkId) {
    historyLinkId.value = null;
    return;
  }
  historyLinkId.value = linkId;
  historySnapshots.value = [];
  isLoadingHistory.value = true;
  try {
    const response = await priceWatchService.getLinkSnapshots(linkId, {
      page: 1,
      page_size: 20
    });
    historySnapshots.value = response.results ?? [];
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load the price history.');
  } finally {
    isLoadingHistory.value = false;
  }
};

// --- Link create/edit/delete (URL-driven) --------------------------
const modalState = useAdminModalState<CompetitorProductLink>({
  getItems: async (id) =>
    (await priceWatchService.getLinks({ page_size: 1000 })).results
      .find((item) => String(item.id) === String(id)) ?? null,
  onResolveError: (id) => {
    handleApiError(
      new Error(`Competitor link #${id} could not be resolved.`),
      'Competitor link could not be resolved.'
    );
    modalState.closeModal({ replace: true });
  }
});

const linkModalMode = computed(() =>
  modalState.activeMode.value === 'edit' ? 'edit' : 'create'
);
const isLinkModalOpen = computed(() =>
  modalState.activeMode.value === 'create'
  || modalState.activeMode.value === 'edit'
);
const isDeleteModalOpen = computed(() => modalState.activeMode.value === 'delete');
const isDeleting = ref(false);

// The create flow only opens from the per-product view (selectedProduct is
// always set then); edit can also open from the all-links list below, where
// there is no selectedProduct - fall back to the link's own product so the
// dialog still shows which product it belongs to.
const linkModalProduct = computed(
  () => selectedProduct.value ?? modalState.activeEntity.value?.product ?? null
);

const confirmDelete = async () => {
  const link = modalState.activeEntity.value;
  if (!link || isDeleting.value) return;
  isDeleting.value = true;
  try {
    await priceWatchService.deleteLink(link.id);
    toastSuccess('Competitor link removed.');
    modalState.closeModal({ replace: true });
    if (selectedProduct.value) await loadComparison(selectedProduct.value);
    else await fetchAllLinks();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to remove the competitor link.');
  } finally {
    isDeleting.value = false;
  }
};

const onLinkSaved = async () => {
  if (selectedProduct.value) await loadComparison(selectedProduct.value);
  else await fetchAllLinks();
};

const tableColumns: UiTableColumn<CompetitorPriceRowLike>[] = [
  { key: 'competitor', label: 'Competitor', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'status', label: 'Fetch status', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'price', label: 'Their price', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' },
  { key: 'delta', label: 'Difference vs ours', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' },
  { key: 'fetched', label: 'Last fetched', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' }
];

type CompetitorPriceRowLike = ProductPriceComparison['competitors'][number];
</script>

<template>
  <div class="space-y-8 animate-in fade-in duration-700">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-[26px] font-display font-extrabold tracking-tight">Competitor Price Insights</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">
          Compare our price with the competitors' advertised prices. Prices are
          collected in the background — linking a product never fetches anything.
        </p>
      </div>
      <NuxtLink
        to="/admin/competitors/"
        class="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border bg-card text-xs font-bold hover:bg-muted transition-colors"
      >
        <Tag class="w-4 h-4" />
        Manage competitors
      </NuxtLink>
    </div>

    <!-- Product search -->
    <div class="relative w-full lg:w-[480px]">
      <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search a product to compare…"
        class="w-full h-12 pl-11 pr-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-4 focus:ring-primary/10 text-sm"
      />
      <div
        v-if="searchResults.length > 0"
        class="absolute z-30 mt-2 w-full bg-card border border-border rounded-2xl shadow-lg p-1.5"
      >
        <button
          v-for="product in searchResults"
          :key="product.id"
          type="button"
          class="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm hover:bg-muted transition-colors text-left"
          @click="loadComparison({ id: product.id, name: decodeHtmlEntities(product.name), slug: product.slug })"
        >
          <span class="font-medium truncate">{{ decodeHtmlEntities(product.name) }}</span>
          <span class="text-xs text-muted-foreground shrink-0">{{ formatWatchPrice(product.price) }}</span>
        </button>
      </div>
    </div>

    <div v-if="!canViewPrices" class="text-sm text-muted-foreground">
      You do not have permission to view competitor prices.
    </div>

    <!-- Comparison -->
    <template v-else-if="selectedProduct">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
        @click="clearSelection"
      >
        <ArrowLeft class="w-3.5 h-3.5" />
        All linked products
      </button>

      <p v-if="isLoadingComparison || !comparison" class="text-sm text-muted-foreground flex items-center gap-2">
        <Loader2 class="w-4 h-4 animate-spin" />
        Loading competitor prices…
      </p>

      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold text-foreground">{{ decodeHtmlEntities(comparison.product_name) }}</h2>
            <p class="text-xs text-muted-foreground mt-0.5">
              Our price:
              <span class="font-bold text-foreground">{{ formatWatchPrice(comparison.our_price) }}</span>
            </p>
          </div>
          <UiButton
            v-if="canManageLinks"
            class="rounded-xl h-10 px-4 text-xs font-bold gap-2"
            @click="modalState.openCreate()"
          >
            <Link2 class="w-4 h-4" />
            Link a competitor product
          </UiButton>
        </div>

        <p v-if="rows.length === 0" class="text-sm text-muted-foreground">
          No competitor products linked yet.
        </p>

        <template v-else>
        <UiTable
          :columns="tableColumns"
          :data="rows"
          key-field="link_id"
          empty-text="No competitor links"
        >
          <template #cell-competitor="{ item: row }">
            <div class="min-w-0">
              <p class="font-bold text-sm truncate">{{ row.competitor }}</p>
              <a
                :href="row.url"
                target="_blank"
                rel="noopener noreferrer"
                class="text-[11px] text-primary inline-flex items-center gap-1 hover:underline truncate"
              >
                Open their product page
                <ExternalLink class="w-3 h-3" />
              </a>
            </div>
          </template>

          <template #cell-status="{ item: row }">
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                :class="cn(
                  'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-block',
                  fetchStatusMeta(row.status).class
                )"
              >
                {{ fetchStatusMeta(row.status).label }}
              </span>
              <span
                v-if="row.is_stale"
                class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border border-amber-500/30 text-amber-600 dark:text-amber-400"
              >
                Stale
              </span>
              <span
                v-if="row.is_paused"
                class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border border-border text-muted-foreground"
              >
                Paused
              </span>
            </div>
          </template>

          <template #cell-price="{ item: row }">
            <div>
              <p class="font-bold text-sm">{{ formatWatchPrice(row.price) }}</p>
              <p
                v-if="row.regular_price !== null && row.regular_price !== row.price"
                class="text-[10px] text-muted-foreground line-through"
              >
                {{ formatWatchPrice(row.regular_price) }}
              </p>
            </div>
          </template>

          <template #cell-delta="{ item: row }">
            <span :class="cn('text-sm', deltaClass(row))">{{ formatDelta(row) }}</span>
          </template>

          <template #cell-fetched="{ item: row }">
            <p class="text-xs text-muted-foreground">{{ formatFetchedAt(row.fetched_at) }}</p>
          </template>

          <template #cell-actions="{ item: row }">
            <div class="flex items-center justify-end gap-1">
              <button
                v-if="canRefresh"
                type="button"
                class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
                title="Queue a price refresh"
                aria-label="Queue a price refresh"
                :disabled="refreshingId === row.link_id"
                @click="queueRefresh(row.link_id)"
              >
                <RefreshCw :class="cn('w-4 h-4', refreshingId === row.link_id && 'animate-spin')" />
              </button>
              <button
                type="button"
                class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                title="Show price history"
                aria-label="Show price history"
                @click="toggleHistory(row.link_id)"
              >
                <History class="w-4 h-4" />
              </button>
              <button
                v-if="canManageLinks"
                type="button"
                class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                title="Edit link"
                aria-label="Edit competitor link"
                @click="modalState.openEdit(row.link_id)"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                v-if="canManageLinks"
                type="button"
                class="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-lg transition-colors"
                title="Remove link"
                aria-label="Remove competitor link"
                @click="modalState.openDelete(row.link_id)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </template>
        </UiTable>

        <!-- Price history -->
        <div
          v-if="historyLinkId !== null"
          class="bg-card border border-border rounded-2xl p-5 space-y-3"
        >
          <h3 class="text-sm font-bold text-foreground flex items-center gap-2">
            <History class="w-4 h-4 text-primary" />
            Price history
          </h3>
          <p v-if="isLoadingHistory" class="text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
            Loading history…
          </p>
          <p v-else-if="historySnapshots.length === 0" class="text-xs text-muted-foreground">
            No fetch attempts recorded yet — the first background refresh creates them.
          </p>
          <div v-else class="divide-y divide-border/60">
            <div
              v-for="snapshot in historySnapshots"
              :key="snapshot.id"
              class="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
            >
              <span class="text-muted-foreground">{{ formatRelativeTime(snapshot.fetched_at) }}</span>
              <span
                :class="cn(
                  'px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border inline-block',
                  fetchStatusMeta(snapshot.status).class
                )"
              >
                {{ fetchStatusMeta(snapshot.status).label }}
              </span>
              <span class="font-bold text-foreground">{{ formatWatchPrice(snapshot.price) }}</span>
              <span class="text-muted-foreground truncate max-w-[220px]">
                {{ snapshot.error_message || '—' }}
              </span>
            </div>
          </div>
        </div>
      </template>
      </template>
    </template>

    <!-- All linked products (default view) -->
    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold text-foreground">All linked products</h2>
          <p class="text-xs text-muted-foreground mt-0.5">
            Every product with at least one competitor price link.
          </p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
          <AdminFilterSelect v-model="allLinksPageSize">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="25">25 / page</option>
            <option :value="50">50 / page</option>
            <option :value="100">100 / page</option>
            <option :value="1000">1000 / page</option>
          </AdminFilterSelect>
        </div>
      </div>

      <div
        v-if="allLinksError"
        class="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-between gap-4 text-xs font-medium text-destructive"
      >
        <span>{{ allLinksError }}</span>
        <button
          type="button"
          class="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground font-bold hover:opacity-90 transition-opacity"
          @click="fetchAllLinks"
        >
          Retry
        </button>
      </div>

      <p v-else-if="!isLoadingAllLinks && allLinks.length === 0" class="text-sm text-muted-foreground">
        No competitor products linked yet. Search for a product above to link its first competitor.
      </p>

      <UiTable
        v-else
        :columns="allLinksColumns"
        :data="allLinks"
        key-field="id"
        :loading="isLoadingAllLinks"
        empty-text="No competitor links"
      >
        <template #cell-product="{ item: link }">
          <button
            type="button"
            class="font-bold text-sm text-primary hover:underline text-left truncate"
            @click="loadComparison(link.product)"
          >
            {{ decodeHtmlEntities(link.product.name) }}
          </button>
        </template>

        <template #cell-competitor="{ item: link }">
          <div class="min-w-0">
            <p class="font-bold text-sm truncate">{{ link.competitor.name }}</p>
            <a
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] text-primary inline-flex items-center gap-1 hover:underline truncate"
            >
              Open their product page
              <ExternalLink class="w-3 h-3" />
            </a>
          </div>
        </template>

        <template #cell-status="{ item: link }">
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              :class="cn(
                'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-block',
                fetchStatusMeta(link.latest_snapshot?.status ?? null).class
              )"
            >
              {{ fetchStatusMeta(link.latest_snapshot?.status ?? null).label }}
            </span>
            <span
              v-if="!link.is_active"
              class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border border-border text-muted-foreground"
            >
              Paused
            </span>
          </div>
        </template>

        <template #cell-price="{ item: link }">
          <p class="font-bold text-sm">{{ formatWatchPrice(link.latest_snapshot?.price ?? null) }}</p>
        </template>

        <template #cell-fetched="{ item: link }">
          <p class="text-xs text-muted-foreground">{{ formatFetchedAt(link.latest_snapshot?.fetched_at ?? null) }}</p>
        </template>

        <template #cell-actions="{ item: link }">
          <div class="flex items-center justify-end gap-1">
            <button
              v-if="canRefresh"
              type="button"
              class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Queue a price refresh"
              aria-label="Queue a price refresh"
              :disabled="refreshingId === link.id"
              @click="queueRefresh(link.id)"
            >
              <RefreshCw :class="cn('w-4 h-4', refreshingId === link.id && 'animate-spin')" />
            </button>
            <button
              v-if="canManageLinks"
              type="button"
              class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
              title="Edit link"
              aria-label="Edit competitor link"
              @click="modalState.openEdit(link.id)"
            >
              <Pencil class="w-4 h-4" />
            </button>
            <button
              v-if="canManageLinks"
              type="button"
              class="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-lg transition-colors"
              title="Remove link"
              aria-label="Remove competitor link"
              @click="modalState.openDelete(link.id)"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </template>

        <template #footer>
          <UiPagination
            v-model:current-page="allLinksCurrentPage"
            :total-pages="allLinksTotalPages"
            :total-count="allLinksTotalCount"
            :items-per-page="allLinksPageSize"
            item-label="links"
          />
        </template>
      </UiTable>
    </template>

    <!-- Link dialogs -->
    <CompetitorLinkModal
      :is-open="isLinkModalOpen"
      :mode="linkModalMode"
      :product="linkModalProduct"
      :link="modalState.activeEntity.value"
      @close="modalState.closeModal({ replace: true })"
      @saved="onLinkSaved"
    />
    <PriceWatchDeleteModal
      :is-open="isDeleteModalOpen"
      heading="Remove competitor link"
      :label="modalState.activeEntity.value
        ? `${modalState.activeEntity.value.competitor.name} — ${modalState.activeEntity.value.product.name}`
        : ''"
      :is-deleting="isDeleting"
      @close="modalState.closeModal({ replace: true })"
      @confirm="confirmDelete"
    />
  </div>
</template>
