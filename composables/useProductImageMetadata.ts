import { reactive, watch } from 'vue';
import type { Ref } from 'vue';
import type { ProductImage } from '@/types';
import type { ProductImageMetadataCache } from '@/utils/productImage';

/**
 * Client-side image metadata (natural dimensions and byte size) for the
 * admin product images list, cached by image URL.
 */
export const useProductImageMetadata = (images: Ref<ProductImage[]>) => {
  const imageMetadataCache = reactive<ProductImageMetadataCache>({});

  const fetchImageMetadata = async (url: string) => {
    if (import.meta.server || !url || imageMetadataCache[url]?.loaded || imageMetadataCache[url]?.loading) return;
    imageMetadataCache[url] = { ...imageMetadataCache[url], loading: true };

    try {
      const img = new Image();
      const dimensionsPromise = new Promise<{width: number, height: number}>((resolve, reject) => {
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = reject;
        img.src = url;
      });

      const sizePromise = fetch(url, { method: 'HEAD' })
        .then((res) => {
          const length = res.headers.get('content-length');
          const parsedLength = length ? parseInt(length, 10) : NaN;
          return !isNaN(parsedLength) && parsedLength > 0 ? parsedLength : undefined;
        })
        .catch(() => undefined);

      const [dims, size] = await Promise.all([
        dimensionsPromise.catch(() => ({ width: 0, height: 0 })),
        sizePromise
      ]);

      imageMetadataCache[url] = {
        width: dims.width,
        height: dims.height,
        size: size,
        loaded: true,
        loading: false
      };
    } catch (err) {
      imageMetadataCache[url] = { loaded: true, loading: false };
    }
  };

  watch(() => images.value, (newImages) => {
    newImages.forEach(img => {
      if (img.image) {
        fetchImageMetadata(img.image);
      }
    });
  }, { immediate: true, deep: true });

  return { imageMetadataCache, fetchImageMetadata };
};
