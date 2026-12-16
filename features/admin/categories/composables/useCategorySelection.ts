// File: /features/admin/categories/composables/useCategorySelection.ts
import { ref, computed, type Ref } from 'vue';
import type { Category } from '@/types';

// Row selection for the categories page. Selected ids are kept as strings and
// the "all selected" state follows the categories currently on the page.
export function useCategorySelection(categories: Ref<Category[]>) {
  const selectedCategoryIds = ref<string[]>([]);

  const isAllSelected = computed(() => {
    if (!categories.value.length) return false;
    return categories.value.every(cat => selectedCategoryIds.value.includes(String(cat.id)));
  });

  const isSomeSelected = computed(() => {
    return selectedCategoryIds.value.length > 0 && !isAllSelected.value;
  });

  const toggleSelectAll = () => {
    if (isAllSelected.value) {
      selectedCategoryIds.value = [];
    } else {
      const currentIds = categories.value.map(cat => String(cat.id));
      selectedCategoryIds.value = Array.from(new Set([...selectedCategoryIds.value, ...currentIds]));
    }
  };

  const toggleSelectCategory = (id: string | number) => {
    const key = String(id);
    const index = selectedCategoryIds.value.indexOf(key);
    if (index > -1) {
      selectedCategoryIds.value.splice(index, 1);
    } else {
      selectedCategoryIds.value.push(key);
    }
  };

  const clearSelection = () => {
    selectedCategoryIds.value = [];
  };

  return {
    selectedCategoryIds,
    isAllSelected,
    isSomeSelected,
    toggleSelectAll,
    toggleSelectCategory,
    clearSelection
  };
}
