// File: /features/admin/brands/composables/useBrandReorder.ts
import { ref, type Ref } from 'vue';
import { cn } from '@/utils';
import type { useBrandService } from '@/composables/useBrandService';
import { toastSuccess, toastError, extractErrorMessage } from '@/composables/useToast';
import type { Brand } from '@/types';

type BrandId = string | number;

interface Options {
  // The page's own service instance, so a failed save still surfaces in its error state.
  brandService: ReturnType<typeof useBrandService>;
  viewMode: Ref<'grid' | 'list'>;
  gridBrands: Ref<Brand[]>;
  brandsList: Ref<Brand[]>;
  isLoading: Ref<boolean>;
  refreshActiveView: () => Promise<void>;
  canEdit: Ref<boolean>;
  // Re-ordering is only meaningful in Display order; another sort would save a meaningless order.
  canReorder: Ref<boolean>;
}

/**
 * Drag-and-drop display-order reordering shared by the grid cards and the
 * list table rows. The list is permuted locally first, then the new order is
 * saved with one atomic request; on failure the view is refreshed.
 */
export function useBrandReorder(options: Options) {
  const { brandService, viewMode, gridBrands, brandsList, isLoading, refreshActiveView, canEdit, canReorder } = options;

  const isInactive = (id: BrandId) =>
    [...gridBrands.value, ...brandsList.value].some(b => b.id === id && b.is_active === false);

  const draggedBrandId = ref<BrandId | null>(null);
  const dragOverBrandId = ref<BrandId | null>(null);

  const onDragStart = (event: DragEvent, id: BrandId) => {
    if (!canEdit.value || !canReorder.value) {
      event.preventDefault();
      return;
    }
    // An inactive brand holds no place in the order.
    if (isInactive(id)) {
      event.preventDefault();
      return;
    }
    draggedBrandId.value = id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(id));
    }
  };

  const onDragOver = (event: DragEvent, id: BrandId) => {
    // A browser fires `drop` only on a target whose `dragover` was cancelled.
    if (draggedBrandId.value === null) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    if (draggedBrandId.value !== id) {
      dragOverBrandId.value = id;
    }
  };

  const onDragLeave = (event: DragEvent, id: BrandId) => {
    if (dragOverBrandId.value === id) {
      dragOverBrandId.value = null;
    }
  };

  const onDragEnd = (event: DragEvent) => {
    draggedBrandId.value = null;
    dragOverBrandId.value = null;
  };

  const handleReorder = async (draggedId: BrandId, targetId: BrandId) => {
    if (draggedId === targetId) return;

    const currentList = viewMode.value === 'grid' ? [...gridBrands.value] : [...brandsList.value];

    const draggedIdx = currentList.findIndex(b => b.id === draggedId);
    const targetIdx = currentList.findIndex(b => b.id === targetId);

    if (draggedIdx === -1 || targetIdx === -1) return;

    // Permute array locally first for zero-latency UI response
    const movedItems = currentList.splice(draggedIdx, 1);
    const movedItem = movedItems[0];
    if (!movedItem) return;
    currentList.splice(targetIdx, 0, movedItem);

    // Update local reactive list immediately
    if (viewMode.value === 'grid') {
      gridBrands.value = currentList;
    } else {
      brandsList.value = currentList;
    }

    // Persist the new order in one atomic request; the server numbers the brands
    isLoading.value = true;
    try {
      const saved = await brandService.reorderBrands(currentList.filter(b => b.is_active !== false).map(b => b.id));
      const orders = new Map(saved.map(r => [Number(r.id), r.display_order]));
      currentList.forEach(b => {
        const order = orders.get(Number(b.id));
        if (order !== undefined) b.display_order = order;
      });
      toastSuccess('Brand hierarchy reordered successfully.');
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to save updated brand order.');
      toastError(msg);
      await refreshActiveView(); // Revert to database truth on failure
    } finally {
      isLoading.value = false;
    }
  };

  const onDrop = async (event: DragEvent, id: BrandId) => {
    dragOverBrandId.value = null;
    const draggedId = draggedBrandId.value;
    draggedBrandId.value = null;
    if (draggedId !== null && draggedId !== id) {
      await handleReorder(draggedId, id);
    }
  };

  const getTableRowClass = (brand: Brand) => {
    return cn(
      canReorder.value ? 'cursor-grab active:cursor-grabbing' : '',
      draggedBrandId.value === brand.id ? 'opacity-40' : '',
      dragOverBrandId.value === brand.id ? 'bg-primary/5 border-y-2 border-dashed border-primary/40' : ''
    );
  };

  const getTableRowAttrs = (brand: Brand) => ({
    draggable: canReorder.value && brand.is_active !== false,
    onDragstart: (e: DragEvent) => onDragStart(e, brand.id),
    onDragover: (e: DragEvent) => onDragOver(e, brand.id),
    onDragleave: (e: DragEvent) => onDragLeave(e, brand.id),
    onDrop: (e: DragEvent) => onDrop(e, brand.id),
    onDragend: (e: DragEvent) => onDragEnd(e),
  });

  return {
    draggedBrandId,
    dragOverBrandId,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDragEnd,
    onDrop,
    getTableRowClass,
    getTableRowAttrs
  };
}
