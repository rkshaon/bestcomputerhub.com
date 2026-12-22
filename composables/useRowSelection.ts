// File: /composables/useRowSelection.ts
import { ref, computed, type Ref } from 'vue';

// Generic checkbox row selection for an admin list page, following the
// current page/list only (no cross-page "select all"). Ids are kept as
// strings. Mirrors the bespoke logic in
// features/admin/categories/composables/useCategorySelection.ts, which
// predates this generic version and is left as-is.
export function useRowSelection<T extends { id: string | number }>(items: Ref<T[]>) {
  const selectedIds = ref<string[]>([]);

  const isAllSelected = computed(() => {
    if (!items.value.length) return false;
    return items.value.every(item => selectedIds.value.includes(String(item.id)));
  });

  const isSomeSelected = computed(() => selectedIds.value.length > 0 && !isAllSelected.value);

  const toggleSelectAll = () => {
    if (isAllSelected.value) {
      selectedIds.value = [];
    } else {
      const currentIds = items.value.map(item => String(item.id));
      selectedIds.value = Array.from(new Set([...selectedIds.value, ...currentIds]));
    }
  };

  const toggleSelect = (id: string | number) => {
    const key = String(id);
    const index = selectedIds.value.indexOf(key);
    if (index > -1) {
      selectedIds.value.splice(index, 1);
    } else {
      selectedIds.value.push(key);
    }
  };

  const clearSelection = () => {
    selectedIds.value = [];
  };

  return {
    selectedIds,
    isAllSelected,
    isSomeSelected,
    toggleSelectAll,
    toggleSelect,
    clearSelection
  };
}
