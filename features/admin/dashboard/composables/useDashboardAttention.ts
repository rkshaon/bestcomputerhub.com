// File: /features/admin/dashboard/composables/useDashboardAttention.ts
import { ref, computed, type ComputedRef } from 'vue';
import { useProductService } from '@/composables/useProductService';
import { useBrandService } from '@/composables/useBrandService';
import { extractErrorMessage } from '@/composables/useToast';
import { buildProductAttentionItems, type AttentionItem } from '@/utils/productOverview';
import { buildBrandAttentionItems } from '@/utils/brandOverview';

/**
 * Items for the dashboard "Needs attention" panel. Each source is fetched
 * only when its permission is held; the panel shows the combined list. To
 * add another source later, fetch it here and concatenate its items (same
 * AttentionItem shape) into `items`.
 */
export function useDashboardAttention(options: {
  canViewProducts: ComputedRef<boolean>;
  canViewBrands: ComputedRef<boolean>;
}) {
  const productService = useProductService();
  const brandService = useBrandService();

  const productItems = ref<AttentionItem[]>([]);
  const brandItems = ref<AttentionItem[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const hasLoaded = ref(false);

  const items = computed<AttentionItem[]>(() => [...productItems.value, ...brandItems.value]);

  const fetchAttention = async () => {
    const sources: Array<Promise<void>> = [];
    if (options.canViewProducts.value) {
      sources.push(
        productService.getProductsOverview().then(overview => {
          productItems.value = buildProductAttentionItems(overview);
        })
      );
    }
    if (options.canViewBrands.value) {
      sources.push(
        brandService.getBrandSummary().then(summary => {
          brandItems.value = buildBrandAttentionItems(summary);
        })
      );
    }
    if (sources.length === 0) return;

    isLoading.value = true;
    error.value = null;
    // Sources load independently: one failing must not hide the other's items.
    const results = await Promise.allSettled(sources);
    if (results.every(r => r.status === 'rejected')) {
      const first = results[0] as PromiseRejectedResult;
      error.value = extractErrorMessage(first.reason, 'The attention list could not be loaded.');
    } else {
      hasLoaded.value = true;
    }
    isLoading.value = false;
  };

  return { items, isLoading, error, hasLoaded, fetchAttention };
}
