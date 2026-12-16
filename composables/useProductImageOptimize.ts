import { ref, type Ref } from 'vue';
import { useProductService } from '@/composables/useProductService';
import { toastSuccess, toastInfo, handleApiError } from '@/composables/useToast';
import type { ProductImage } from '@/types';
import type { ProductImageMetadataCache } from '@/utils/productImage';

interface UseProductImageOptimizeOptions {
  images: Ref<ProductImage[]>;
  selectedImageIds: Ref<(string | number)[]>;
  eligibleSelectedImageIds: Ref<(string | number)[]>;
  imageMetadataCache: ProductImageMetadataCache;
  fetchImageMetadata: (url: string) => Promise<void>;
  refresh: () => Promise<unknown>;
}

/** Single and bulk server-side optimisation of high-resolution product images. */
export const useProductImageOptimize = ({
  images,
  selectedImageIds,
  eligibleSelectedImageIds,
  imageMetadataCache,
  fetchImageMetadata,
  refresh
}: UseProductImageOptimizeOptions) => {
  const productService = useProductService();

  const optimizingId = ref<string | number | null>(null);
  const isBulkOptimizing = ref(false);

  const handleOptimizeImage = async (img: ProductImage) => {
    if (!img.id) return;
    optimizingId.value = img.id;
    try {
      const res = await productService.optimizeProductImage(img.id);
      if (res && res.optimized === true) {
        const dimInfo = res.original_dimensions && res.optimized_dimensions ? ` (${res.original_dimensions} → ${res.optimized_dimensions})` : '';
        const sizeInfo = res.original_size && res.optimized_size ? ` [${res.original_size} → ${res.optimized_size}]` : '';
        toastSuccess(`Image optimized successfully${dimInfo}${sizeInfo}!`);
      } else if (res && res.optimized === false) {
        toastInfo(res.message || 'Image is already optimized.');
      } else {
        toastSuccess('Image optimization completed.');
      }

      if (img.image) {
        delete imageMetadataCache[img.image];
        await fetchImageMetadata(img.image);
      }
      await refresh();
    } catch (err: any) {
      handleApiError(err, 'Failed to optimize product image.');
    } finally {
      optimizingId.value = null;
    }
  };

  const handleBulkOptimize = async () => {
    const idsToOptimize = eligibleSelectedImageIds.value;
    if (idsToOptimize.length === 0) return;

    isBulkOptimizing.value = true;
    try {
      const res = await productService.bulkOptimizeProductImages(idsToOptimize);
      const optimized = res?.optimized ?? idsToOptimize.length;
      const skipped = res?.skipped ?? 0;
      const failed = res?.failed ?? 0;
      const notFound = res?.not_found ?? 0;
      const total = res?.total ?? idsToOptimize.length;

      toastSuccess(`Bulk optimization complete: ${optimized} optimized, ${skipped} skipped, ${failed} failed, ${notFound} not found (Total: ${total}).`);

      selectedImageIds.value = [];
      images.value.forEach(img => {
        if (img.image) {
          delete imageMetadataCache[img.image];
        }
      });
      await refresh();
    } catch (err: any) {
      handleApiError(err, 'Failed to perform bulk product image optimization.');
    } finally {
      isBulkOptimizing.value = false;
    }
  };

  return { optimizingId, isBulkOptimizing, handleOptimizeImage, handleBulkOptimize };
};
