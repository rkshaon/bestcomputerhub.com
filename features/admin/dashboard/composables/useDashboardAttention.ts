// File: /features/admin/dashboard/composables/useDashboardAttention.ts
import { ref, computed, type ComputedRef } from 'vue';
import { useProductService } from '@/composables/useProductService';
import { extractErrorMessage } from '@/composables/useToast';
import { buildProductAttentionItems, type AttentionItem } from '@/utils/productOverview';

/**
 * Items for the dashboard "Needs attention" panel. Each source is fetched
 * only when its permission is held; the panel shows the combined list. To
 * add another source later, fetch it here and concatenate its items (same
 * AttentionItem shape) into `items`.
 */
export function useDashboardAttention(options: { canViewProducts: ComputedRef<boolean> }) {
  const productService = useProductService();

  const productItems = ref<AttentionItem[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const hasLoaded = ref(false);

  const items = computed<AttentionItem[]>(() => [...productItems.value]);

  const fetchAttention = async () => {
    if (!options.canViewProducts.value) return;
    isLoading.value = true;
    error.value = null;
    try {
      productItems.value = buildProductAttentionItems(await productService.getProductsOverview());
      hasLoaded.value = true;
    } catch (err) {
      error.value = extractErrorMessage(err, 'The attention list could not be loaded.');
    } finally {
      isLoading.value = false;
    }
  };

  return { items, isLoading, error, hasLoaded, fetchAttention };
}
