// File: /features/admin/categories/featured/composables/useFeaturedCategoryReorder.ts
import { ref, computed, type Ref } from 'vue';
import { cn } from '@/utils';
import { toastSuccess, toastError, toastInfo, extractErrorMessage } from '@/composables/useToast';
import type { FeaturedCategory } from '@/types';

// Drag and drop, arrow-button reordering, discard and save for the featured
// categories page. The list is reordered locally; `initialCategoryIds` holds
// the last saved order so unsaved changes can be detected and discarded.
export function useFeaturedCategoryReorder(
  featuredCategories: Ref<FeaturedCategory[]>,
  initialCategoryIds: Ref<Array<string | number>>,
  reorderFeaturedCategories: (ids: Array<string | number>) => Promise<unknown>,
  reload: () => Promise<void>
) {
  const isSavingOrder = ref(false);

  // Drag & drop state
  const draggedCategoryId = ref<string | number | null>(null);
  const dragOverCategoryId = ref<string | number | null>(null);

  // Evaluate if local order differs from initial saved backend order
  const currentCategoryIds = computed(() => featuredCategories.value.map(c => c.id));

  const hasUnsavedOrderChanges = computed(() => {
    if (initialCategoryIds.value.length === 0 || currentCategoryIds.value.length !== initialCategoryIds.value.length) {
      return false;
    }
    return currentCategoryIds.value.some((id, index) => String(id) !== String(initialCategoryIds.value[index]));
  });

  // HTML5 Drag and Drop Event Handlers
  const handleDragStart = (event: DragEvent, cat: FeaturedCategory) => {
    draggedCategoryId.value = cat.id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(cat.id));
    }
  };

  const handleDragOver = (event: DragEvent, targetCat: FeaturedCategory) => {
    event.preventDefault();
    if (draggedCategoryId.value !== null && String(draggedCategoryId.value) !== String(targetCat.id)) {
      dragOverCategoryId.value = targetCat.id;
    }
  };

  const handleDragLeave = (_event: DragEvent, targetCat: FeaturedCategory) => {
    if (String(dragOverCategoryId.value) === String(targetCat.id)) {
      dragOverCategoryId.value = null;
    }
  };

  const handleDrop = (event: DragEvent, targetCat: FeaturedCategory) => {
    event.preventDefault();
    if (draggedCategoryId.value === null || String(draggedCategoryId.value) === String(targetCat.id)) {
      draggedCategoryId.value = null;
      dragOverCategoryId.value = null;
      return;
    }

    const srcIndex = featuredCategories.value.findIndex(c => String(c.id) === String(draggedCategoryId.value));
    const tgtIndex = featuredCategories.value.findIndex(c => String(c.id) === String(targetCat.id));

    if (srcIndex !== -1 && tgtIndex !== -1) {
      const list = [...featuredCategories.value];
      const [moved] = list.splice(srcIndex, 1);
      if (moved) {
        list.splice(tgtIndex, 0, moved);

        // Update local featured_display_order numbers sequentially
        list.forEach((item, index) => {
          item.featured_display_order = index + 1;
        });

        featuredCategories.value = list;
      }
    }

    draggedCategoryId.value = null;
    dragOverCategoryId.value = null;
  };

  const handleDragEnd = () => {
    draggedCategoryId.value = null;
    dragOverCategoryId.value = null;
  };

  // Keyboard & Button-based Reordering
  const moveCategoryUp = (index: number) => {
    if (index <= 0 || index >= featuredCategories.value.length) return;
    const list = [...featuredCategories.value];
    const [moved] = list.splice(index, 1);
    if (moved) {
      list.splice(index - 1, 0, moved);
      list.forEach((item, idx) => {
        item.featured_display_order = idx + 1;
      });
      featuredCategories.value = list;
    }
  };

  const moveCategoryDown = (index: number) => {
    if (index < 0 || index >= featuredCategories.value.length - 1) return;
    const list = [...featuredCategories.value];
    const [moved] = list.splice(index, 1);
    if (moved) {
      list.splice(index + 1, 0, moved);
      list.forEach((item, idx) => {
        item.featured_display_order = idx + 1;
      });
      featuredCategories.value = list;
    }
  };

  // Reset local order to initial
  const handleResetOrder = () => {
    if (!initialCategoryIds.value.length) return;
    const map = new Map(featuredCategories.value.map(c => [String(c.id), c]));
    const restored: FeaturedCategory[] = [];

    initialCategoryIds.value.forEach((id, idx) => {
      const cat = map.get(String(id));
      if (cat) {
        cat.featured_display_order = idx + 1;
        restored.push(cat);
      }
    });

    featuredCategories.value.forEach(cat => {
      if (!initialCategoryIds.value.map(String).includes(String(cat.id))) {
        restored.push(cat);
      }
    });

    featuredCategories.value = restored;
    toastInfo('Featured category order reset to initial state.');
  };

  // Save Order API call
  const handleSaveOrder = async () => {
    if (!hasUnsavedOrderChanges.value || isSavingOrder.value) return;

    isSavingOrder.value = true;
    const payloadIds = featuredCategories.value.map(c => c.id);

    try {
      const response = await reorderFeaturedCategories(payloadIds);
      toastSuccess('Featured category order saved successfully.');

      initialCategoryIds.value = [...payloadIds];

      if (Array.isArray(response) && response.length > 0) {
        featuredCategories.value = response as FeaturedCategory[];
      } else {
        await reload();
      }
    } catch (err: any) {
      toastError(extractErrorMessage(err, 'Failed to save featured category order.'));
    } finally {
      isSavingOrder.value = false;
    }
  };

  // Unsaved changes navigation guard
  onBeforeRouteLeave((to, from, next) => {
    if (hasUnsavedOrderChanges.value) {
      const confirmLeave = window.confirm('You have unsaved featured category order changes. Are you sure you want to leave without saving?');
      if (!confirmLeave) {
        next(false);
        return;
      }
    }
    next();
  });

  // Row attrs & class for UiTable
  const getRowAttrs = (item: FeaturedCategory) => {
    return {
      draggable: true,
      onDragstart: (e: DragEvent) => handleDragStart(e, item),
      onDragover: (e: DragEvent) => handleDragOver(e, item),
      onDragleave: (e: DragEvent) => handleDragLeave(e, item),
      onDrop: (e: DragEvent) => handleDrop(e, item),
      onDragend: handleDragEnd
    };
  };

  const getRowClass = (item: FeaturedCategory) => {
    const isDragged = String(draggedCategoryId.value) === String(item.id);
    const isDragOver = String(dragOverCategoryId.value) === String(item.id);
    return cn(
      'transition-all duration-150',
      isDragged && 'opacity-40 bg-amber-500/10 border-2 border-dashed border-amber-500 ring-2 ring-amber-500/20',
      isDragOver && 'border-t-2 border-t-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30'
    );
  };

  const isDragged = (id: string | number) => String(draggedCategoryId.value) === String(id);
  const isDragOver = (id: string | number) => String(dragOverCategoryId.value) === String(id);

  return {
    isSavingOrder,
    hasUnsavedOrderChanges,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
    moveCategoryUp,
    moveCategoryDown,
    handleResetOrder,
    handleSaveOrder,
    getRowAttrs,
    getRowClass,
    isDragged,
    isDragOver
  };
}
