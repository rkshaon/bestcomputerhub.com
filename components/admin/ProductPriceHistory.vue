<!-- File: /components/admin/ProductPriceHistory.vue -->
<script setup lang="ts">
// Read-only price history of one product for the admin product screens (#715).
// Loads GET /api/v1/products/{id}/price-history/ (staff only) when it becomes
// active for a product, newest first, with "Load more" paging.
import { ref, watch } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { useProductService } from '@/composables/useProductService';
import { extractErrorMessage } from '@/composables/useToast';
import { formatCurrency } from '@/utils';
import { formatPriceHistoryDate } from '@/utils/productPriceHistory';
import type { ProductPriceHistoryItem } from '@/types';

const PAGE_SIZE = 20;

const props = defineProps<{
  productId: string | number | null | undefined;
  /** Only fetch while true, e.g. while the owning modal is open. */
  active: boolean;
}>();

const productService = useProductService();

const rows = ref<ProductPriceHistoryItem[]>([]);
const total = ref(0);
const page = ref(0);
const hasMore = ref(false);
const isLoading = ref(false);
const errorMessage = ref('');
let requestId = 0;

const loadPage = async (nextPage: number) => {
  const id = props.productId;
  if (id === null || id === undefined || id === '') return;
  const current = ++requestId;
  isLoading.value = true;
  errorMessage.value = '';
  try {
    const res = await productService.getProductPriceHistory(id, { page: nextPage, page_size: PAGE_SIZE });
    // A newer request (another product, or a reopen) owns the state now.
    if (current !== requestId) return;
    rows.value = nextPage === 1 ? (res.results ?? []) : [...rows.value, ...(res.results ?? [])];
    total.value = res.count ?? rows.value.length;
    page.value = nextPage;
    hasMore.value = Boolean(res.next);
  } catch (err: unknown) {
    if (current !== requestId) return;
    errorMessage.value = extractErrorMessage(err, 'Could not load the price history.');
  } finally {
    if (current === requestId) isLoading.value = false;
  }
};

watch(
  [() => props.productId, () => props.active],
  ([id, active]) => {
    requestId += 1;
    rows.value = [];
    total.value = 0;
    page.value = 0;
    hasMore.value = false;
    errorMessage.value = '';
    isLoading.value = false;
    if (active && id !== null && id !== undefined && id !== '') {
      void loadPage(1);
    }
  },
  { immediate: true }
);
</script>

<template>
  <div class="space-y-2 pt-4 border-t border-border/60">
    <div class="flex items-center justify-between gap-2">
      <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Price History</span>
      <span v-if="total > 0" class="text-[10px] font-semibold text-muted-foreground">
        {{ total }} record{{ total === 1 ? '' : 's' }}
      </span>
    </div>

    <div v-if="rows.length > 0" class="border border-border rounded-xl overflow-hidden divide-y divide-border text-xs">
      <div class="grid grid-cols-3 bg-muted/40 p-2.5 font-bold text-[11px] uppercase tracking-wider text-muted-foreground">
        <span>Price</span>
        <span>Changed At</span>
        <span class="text-right">Changed By</span>
      </div>
      <div
        v-for="(history, index) in rows"
        :key="history.id ?? index"
        class="grid grid-cols-3 p-2.5 bg-card hover:bg-muted/20 transition-colors items-center"
      >
        <span class="font-bold font-mono text-foreground">{{ formatCurrency(Number(history.price)) }}</span>
        <span class="text-muted-foreground text-[11px] font-mono">{{ formatPriceHistoryDate(history.changed_at) }}</span>
        <span class="text-right text-muted-foreground font-mono text-[11px]">{{ history.changed_by || 'System' }}</span>
      </div>
    </div>

    <p v-else-if="isLoading" class="flex items-center gap-2 text-xs text-muted-foreground mt-1">
      <Loader2 class="w-3.5 h-3.5 animate-spin" /> Loading price history...
    </p>
    <p v-else-if="errorMessage" role="alert" class="text-xs text-destructive mt-1">
      {{ errorMessage }}
      <button type="button" class="underline font-semibold cursor-pointer" @click="loadPage(1)">Retry</button>
    </p>
    <p v-else class="text-xs text-muted-foreground italic mt-1">No price modification history records available.</p>

    <div v-if="rows.length > 0 && (hasMore || errorMessage)" class="flex items-center gap-3">
      <button
        v-if="hasMore"
        type="button"
        :disabled="isLoading"
        class="text-xs font-semibold text-primary hover:underline disabled:opacity-50 cursor-pointer"
        @click="loadPage(page + 1)"
      >
        {{ isLoading ? 'Loading...' : 'Load more' }}
      </button>
      <p v-if="errorMessage" role="alert" class="text-xs text-destructive">{{ errorMessage }}</p>
    </div>
  </div>
</template>
