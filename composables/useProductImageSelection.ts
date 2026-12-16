import { ref, computed, type Ref } from 'vue';
import type { ProductImage } from '@/types';

/**
 * Checkbox selection of product images on the current page, plus the
 * subset of the selection that is eligible for bulk optimisation.
 */
export const useProductImageSelection = (
  images: Ref<ProductImage[]>,
  isHighResolutionImage: (imageUrl?: string | null) => boolean
) => {
  const selectedImageIds = ref<(string | number)[]>([]);

  const toggleImageSelection = (id: string | number) => {
    const index = selectedImageIds.value.indexOf(id);
    if (index > -1) {
      selectedImageIds.value.splice(index, 1);
    } else {
      selectedImageIds.value.push(id);
    }
  };

  const isImageSelected = (id: string | number) => {
    return selectedImageIds.value.includes(id);
  };

  const selectAllEligibleHighResImages = () => {
    const highResIds = images.value
      .filter(img => isHighResolutionImage(img.image) && img.id !== undefined)
      .map(img => img.id!);
    selectedImageIds.value = highResIds;
  };

  const selectableImageIds = computed(() => {
    return images.value.filter(img => img.id !== undefined).map(img => img.id!);
  });

  const isAllPageSelected = computed(() => {
    if (selectableImageIds.value.length === 0) return false;
    return selectableImageIds.value.every(id => selectedImageIds.value.includes(id));
  });

  const isSomePageSelected = computed(() => {
    if (selectableImageIds.value.length === 0) return false;
    const count = selectableImageIds.value.filter(id => selectedImageIds.value.includes(id)).length;
    return count > 0 && count < selectableImageIds.value.length;
  });

  const toggleSelectAllPage = () => {
    if (isAllPageSelected.value) {
      selectableImageIds.value.forEach(id => {
        const idx = selectedImageIds.value.indexOf(id);
        if (idx > -1) selectedImageIds.value.splice(idx, 1);
      });
    } else {
      selectableImageIds.value.forEach(id => {
        if (!selectedImageIds.value.includes(id)) {
          selectedImageIds.value.push(id);
        }
      });
    }
  };

  const clearImageSelection = () => {
    selectedImageIds.value = [];
  };

  const eligibleSelectedImageIds = computed(() => {
    return images.value
      .filter(img => img.id !== undefined && selectedImageIds.value.includes(img.id) && isHighResolutionImage(img.image))
      .map(img => img.id!);
  });

  return {
    selectedImageIds,
    toggleImageSelection,
    isImageSelected,
    selectAllEligibleHighResImages,
    isAllPageSelected,
    isSomePageSelected,
    toggleSelectAllPage,
    clearImageSelection,
    eligibleSelectedImageIds
  };
};
