<!-- File: /pages/admin/inventory/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import {
  Package,
  XCircle,
  CheckCircle2,
  Search,
  Loader2,
  AlertCircle
} from 'lucide-vue-next';
import { useProductService, mergeProductCategories } from '@/composables/useProductService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { toastSuccess, handleApiError, extractErrorMessage } from '@/composables/useToast';
import { cn, decodeHtmlEntities } from '@/utils';
import type { Product, PaginatedResponse } from '@/types';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import ProductStockCell from '@/features/admin/products/components/ProductStockCell.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import { getProductImageUrl, getProductImageAlt, getCategoryName } from '@/features/admin/products/utils/productDisplay';

definePageMeta({
  layout: 'admin'
});

const tableColumns: UiTableColumn<Product>[] = [
  { key: 'name', label: 'Product', headerClass: 'px-8', cellClass: 'px-8 py-6' },
  { key: 'sku', label: 'SKU', headerClass: 'px-8', cellClass: 'px-8 py-6' },
  { key: 'availability', label: 'Availability', headerClass: 'px-8', cellClass: 'px-8 py-6' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-8', cellClass: 'px-8 py-6' },
];

const route = useRoute();
const router = useRouter();
const productService = useProductService();
const { canEditInModule, hasPermission } = useAdminPermissions();

const canToggleAvailability = computed(() => hasPermission('product_api.change_product') || canEditInModule('/admin/products'));

const products = ref<Product[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const fetchError = ref<string | null>(null);
const togglingId = ref<string | null>(null);

const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const outOfStockOnly = ref<boolean>(route.query.filter === 'out-of-stock');

const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const outOfStockCount = ref(0);

const fetchOutOfStockCount = async () => {
  try {
    const response = await productService.getProductsList({ page: 1, page_size: 1, is_out_of_stock: true });
    outOfStockCount.value = response.count;
  } catch {
    // Non-critical summary figure; leave the count as-is on failure.
  }
};

// ProductListSerializer omits full category objects; enrich in one bulk request
// (same pattern as the Products page) so the category subtitle isn't "Uncategorized".
const enrichProductsWithCategories = async (list: Product[]): Promise<Product[]> => {
  const productIds = Array.from(
    new Set(list.map((p) => Number(p.id)).filter((id) => Number.isInteger(id) && id > 0))
  );
  if (productIds.length === 0) return list;
  try {
    const categoryEntries = await productService.getProductsCategories({ product_ids: productIds });
    return mergeProductCategories(list, categoryEntries);
  } catch {
    return list;
  }
};

const fetchProducts = async () => {
  isLoading.value = true;
  fetchError.value = null;
  try {
    const response: PaginatedResponse<Product> = await productService.getProductsList({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value.trim() || undefined,
      is_out_of_stock: outOfStockOnly.value ? true : undefined
    });
    totalCount.value = response.count;
    products.value = await enrichProductsWithCategories(response.results);
  } catch (err: any) {
    fetchError.value = extractErrorMessage(err, 'Failed to load products.');
    handleApiError(err, 'Failed to load products.');
  } finally {
    isLoading.value = false;
  }
};

watch([debouncedSearchQuery, outOfStockOnly, itemsPerPage], () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchProducts();
  }
});

watch(currentPage, () => {
  fetchProducts();
});

watch([searchQuery, outOfStockOnly, currentPage, itemsPerPage], () => {
  const query: Record<string, string> = { ...route.query as Record<string, string> };
  if (searchQuery.value.trim()) query.search = searchQuery.value.trim();
  else delete query.search;
  if (outOfStockOnly.value) query.filter = 'out-of-stock';
  else delete query.filter;
  if (currentPage.value > 1) query.page = String(currentPage.value);
  else delete query.page;
  if (itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;
  router.replace({ query });
});

const toggleOutOfStock = async (product: Product) => {
  togglingId.value = product.id;
  try {
    await productService.updateProduct(product.id, { is_out_of_stock: !product.is_out_of_stock });
    product.is_out_of_stock = !product.is_out_of_stock;
    toastSuccess(`"${product.name}" marked ${product.is_out_of_stock ? 'out of stock' : 'in stock'}.`);
    fetchOutOfStockCount();
    if (outOfStockOnly.value) {
      await fetchProducts();
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to update product availability.');
  } finally {
    togglingId.value = null;
  }
};

onMounted(() => {
  fetchProducts();
  fetchOutOfStockCount();
});
</script>

<template>
  <div class="space-y-8 animate-in fade-in duration-700">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-[26px] font-display font-extrabold tracking-tight">Out of Stock Management</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Mark products unavailable when your supplier can't fulfil them — this stops them being added to cart and checked out.</p>
      </div>
      <div class="flex items-center gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-sm">
        <div class="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/30 flex items-center justify-center shrink-0">
          <XCircle class="w-6 h-6" />
        </div>
        <div>
          <p class="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400">Out of stock</p>
          <p class="text-2xl font-display font-black tracking-tighter">{{ outOfStockCount }}</p>
        </div>
      </div>
    </div>

    <!-- Main Control -->
    <div class="space-y-6">
      <!-- Search and Filter Bar -->
      <div class="flex flex-col lg:flex-row gap-4 items-center">
        <div class="flex-1 w-full relative group">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by product name or SKU..."
            class="w-full h-14 pl-12 pr-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[1.25rem] outline-none focus:ring-4 focus:ring-primary/5 transition-all text-sm font-medium shadow-sm"
          />
        </div>

        <div class="flex items-center gap-2 w-full lg:w-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[1.25rem] p-1.5 shadow-sm">
          <button
            type="button"
            :class="cn('flex-1 lg:w-36 h-11 rounded-xl text-xs font-bold uppercase tracking-widest transition-all', !outOfStockOnly ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:text-foreground')"
            @click="outOfStockOnly = false"
          >
            All Products
          </button>
          <button
            type="button"
            :class="cn('flex-1 lg:w-36 h-11 rounded-xl text-xs font-bold uppercase tracking-widest transition-all', outOfStockOnly ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:text-foreground')"
            @click="outOfStockOnly = true"
          >
            Out of Stock Only
          </button>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
          <AdminFilterSelect v-model="itemsPerPage">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="25">25 / page</option>
            <option :value="50">50 / page</option>
            <option :value="100">100 / page</option>
            <option :value="1000">1000 / page</option>
          </AdminFilterSelect>
        </div>
      </div>

      <!-- Error State Banner -->
      <div v-if="fetchError" class="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-between gap-4 text-xs font-medium text-destructive">
        <div class="flex items-center gap-2.5">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ fetchError }}</span>
        </div>
        <button
          type="button"
          @click="fetchProducts"
          class="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
        >
          Retry
        </button>
      </div>

      <!-- Products Table -->
      <UiTable
        :columns="tableColumns"
        :data="products"
        key-field="id"
        :loading="isLoading"
        wrapper-class="overflow-x-auto text-nowrap"
        empty-text="No products found"
        :empty-description="outOfStockOnly ? 'No products are currently flagged out of stock.' : 'No products match your search.'"
      >
        <!-- Product Details -->
        <template #cell-name="{ item: product }">
          <div class="flex items-center gap-4">
            <div class="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 shrink-0 overflow-hidden">
              <img :src="getProductImageUrl(product)" :alt="getProductImageAlt(product)" class="w-full h-full object-cover rounded-xl" />
            </div>
            <div>
              <p class="text-sm font-bold tracking-tight">{{ product.name }}</p>
              <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{{ getCategoryName(product) }} • {{ decodeHtmlEntities(product.brand) }}</p>
            </div>
          </div>
        </template>

        <!-- SKU -->
        <template #cell-sku="{ item: product }">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400">
              <Package class="w-3.5 h-3.5" />
            </div>
            <code class="text-xs font-mono font-bold text-slate-500 tracking-tighter">{{ product.sku }}</code>
          </div>
        </template>

        <!-- Availability -->
        <template #cell-availability="{ item: product }">
          <ProductStockCell :product="product" />
        </template>

        <!-- Actions -->
        <template #cell-actions="{ item: product }">
          <div class="flex items-center justify-end">
            <button
              v-if="canToggleAvailability"
              type="button"
              :disabled="togglingId === product.id"
              :title="product.is_out_of_stock ? 'Mark in stock' : 'Mark out of stock'"
              :aria-label="product.is_out_of_stock ? 'Mark in stock' : 'Mark out of stock'"
              class="h-9 px-4 rounded-xl font-bold text-[10px] uppercase tracking-widest gap-2 inline-flex items-center border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
              @click="toggleOutOfStock(product)"
            >
              <Loader2 v-if="togglingId === product.id" class="w-3.5 h-3.5 animate-spin" />
              <CheckCircle2 v-else-if="product.is_out_of_stock" class="w-3.5 h-3.5" />
              <XCircle v-else class="w-3.5 h-3.5" />
              {{ product.is_out_of_stock ? 'Mark In Stock' : 'Mark Out of Stock' }}
            </button>
          </div>
        </template>

        <!-- Pagination -->
        <template #footer>
          <UiPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            item-label="products"
          />
        </template>
      </UiTable>
    </div>
  </div>
</template>
