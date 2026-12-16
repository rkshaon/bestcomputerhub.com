import { reactive, watch, type Ref } from 'vue';
import { useProductService } from '@/composables/useProductService';
import { decodeHtmlEntities } from '@/utils';
import type { Product } from '@/types';

/**
 * Remembers the products seen by the product filter so selected ids can be
 * shown by name, resolving any unknown selected id from the API.
 */
export const useProductImageProductNames = (selectedProductIds: Ref<string[]>) => {
  const productService = useProductService();

  const knownProductsMap = reactive<Record<string, Product>>({});

  const registerProducts = (products: Product[]) => {
    products.forEach((p) => {
      if (p.id) knownProductsMap[String(p.id)] = p;
      if (p.slug) knownProductsMap[String(p.slug)] = p;
    });
  };

  const resolveSelectedProductDetails = async () => {
    for (const id of selectedProductIds.value) {
      if (!knownProductsMap[id]) {
        try {
          const prod = await productService.getProductDetails(id);
          if (prod) {
            if (prod.id) knownProductsMap[String(prod.id)] = prod;
            if (prod.slug) knownProductsMap[String(prod.slug)] = prod;
          }
        } catch {
          // Fallback label used if resolution fails
        }
      }
    }
  };

  watch(
    selectedProductIds,
    () => {
      resolveSelectedProductDetails();
    },
    { immediate: true, deep: true }
  );

  const getSelectedProductName = (id: string): string => {
    const found = knownProductsMap[id];
    if (found) {
      return decodeHtmlEntities(found.name);
    }
    return `Product #${id}`;
  };

  return { registerProducts, getSelectedProductName };
};
