// File: /features/admin/categories/composables/useCategoryReorder.ts
import { ref, type Ref } from 'vue';
import { cn } from '@/utils';
import { toastSuccess, toastError, handleApiError } from '@/composables/useToast';
import type { Category } from '@/types';

// Drag and drop reordering for the categories page. Categories can only be
// moved within the same parent level; the list is reordered optimistically and
// reloaded through `reload` if the backend call fails.
export function useCategoryReorder(
  categories: Ref<Category[]>,
  reorderCategory: (slug: string, newDisplayOrder: number) => Promise<unknown>,
  reload: () => Promise<void>
) {
  const draggedCatId = ref<string | null>(null);
  const dragOverCatId = ref<string | null>(null);
  const isReordering = ref(false);

  const onCatDragStart = (e: DragEvent, cat: Category) => {
    draggedCatId.value = String(cat.id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(cat.id));
    }
  };

  const onCatDragOver = (e: DragEvent, cat: Category) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (draggedCatId.value && draggedCatId.value !== String(cat.id)) {
      dragOverCatId.value = String(cat.id);
    }
  };

  const onCatDragLeave = (_e: DragEvent, cat: Category) => {
    if (dragOverCatId.value === String(cat.id)) {
      dragOverCatId.value = null;
    }
  };

  const onCatDragEnd = (_e: DragEvent) => {
    draggedCatId.value = null;
    dragOverCatId.value = null;
  };

  const onCatDrop = async (e: DragEvent, targetCat: Category) => {
    e.preventDefault();
    const sourceId = draggedCatId.value;
    draggedCatId.value = null;
    dragOverCatId.value = null;

    if (!sourceId || sourceId === String(targetCat.id) || isReordering.value) return;

    const currentList = [...categories.value];
    const draggedIdx = currentList.findIndex(c => String(c.id) === sourceId);
    const targetIdx = currentList.findIndex(c => String(c.id) === String(targetCat.id));

    if (draggedIdx === -1 || targetIdx === -1) return;

    const draggedCat = currentList[draggedIdx];
    if (!draggedCat) return;

    if (draggedCat.parentCategoryId !== targetCat.parentCategoryId) {
      toastError('Categories can only be reordered within the same parent level.');
      return;
    }

    const [movedItem] = currentList.splice(draggedIdx, 1);
    if (!movedItem) return;
    currentList.splice(targetIdx, 0, movedItem);

    categories.value = currentList;

    const newDisplayOrder = targetIdx + 1;

    isReordering.value = true;
    try {
      await reorderCategory(movedItem.slug, newDisplayOrder);
      toastSuccess(`Category [${movedItem.name}] reordered successfully.`);
    } catch (err: any) {
      handleApiError(err, 'Failed to reorder category.');
      await reload();
    } finally {
      isReordering.value = false;
    }
  };

  const getTableRowAttrs = (cat: Category) => ({
    draggable: true,
    ondragstart: (e: DragEvent) => onCatDragStart(e, cat),
    ondragover: (e: DragEvent) => onCatDragOver(e, cat),
    ondragleave: (e: DragEvent) => onCatDragLeave(e, cat),
    ondrop: (e: DragEvent) => onCatDrop(e, cat),
    ondragend: (e: DragEvent) => onCatDragEnd(e),
    class: cn(
      'cursor-grab active:cursor-grabbing',
      draggedCatId.value === String(cat.id) && 'opacity-40 bg-muted/50',
      dragOverCatId.value === String(cat.id) && 'bg-primary/10 border-dashed border-primary'
    )
  });

  return {
    draggedCatId,
    dragOverCatId,
    isReordering,
    onCatDragStart,
    onCatDragOver,
    onCatDragLeave,
    onCatDragEnd,
    onCatDrop,
    getTableRowAttrs
  };
}
