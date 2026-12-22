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
}

/**
 * Drag-and-drop display-order reordering shared by the grid cards and the
 * list table rows. The list is permuted locally first, then the changed
 * display orders are persisted; on failure the view is refreshed.
 */
export function useBrandReorder(options: Options) {
  const { brandService, viewMode, gridBrands, brandsList, isLoading, refreshActiveView, canEdit } = options;

  const draggedBrandId = ref<BrandId | null>(null);
  const dragOverBrandId = ref<BrandId | null>(null);

  const onDragStart = (event: DragEvent, id: BrandId) => {
    if (!canEdit.value) return;
    draggedBrandId.value = id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(id));
    }
  };

  const onDragOver = (event: DragEvent, id: BrandId) => {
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

    // Extract and sort current display_order values
    const sortedOrders = currentList
      .map((b, idx) => b.display_order !== undefined ? b.display_order : idx + 1)
      .sort((a, b) => a - b);

    // Match the new visual layout with the display order list
    const updates: { id: BrandId; display_order: number; name: string; slug: string; description: string }[] = [];

    for (let i = 0; i < currentList.length; i++) {
      const newOrder = sortedOrders[i];
      const brand = currentList[i];
      if (!brand || newOrder === undefined) continue;
      if (brand.display_order !== newOrder) {
        brand.display_order = newOrder;
        updates.push({
          id: brand.id,
          display_order: newOrder,
          name: brand.name,
          slug: brand.slug,
          description: brand.description || ''
        });
      }
    }

    // Update local reactive list immediately
    if (viewMode.value === 'grid') {
      gridBrands.value = currentList;
    } else {
      brandsList.value = currentList;
    }

    // Persist modifications to backend service
    if (updates.length > 0) {
      isLoading.value = true;
      try {
        await Promise.all(updates.map(item => 
          brandService.updateBrand(item.id, {
            name: item.name,
            slug: item.slug,
            description: item.description,
            display_order: item.display_order
          })
        ));
        toastSuccess('Brand hierarchy reordered successfully.');
      } catch (err: any) {
        const msg = extractErrorMessage(err, 'Failed to save updated brand order.');
        toastError(msg);
        await refreshActiveView(); // Revert to database truth on failure
      } finally {
        isLoading.value = false;
      }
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
      'cursor-grab active:cursor-grabbing',
      draggedBrandId.value === brand.id ? 'opacity-40' : '',
      dragOverBrandId.value === brand.id ? 'bg-primary/5 border-y-2 border-dashed border-primary/40' : ''
    );
  };

  const getTableRowAttrs = (brand: Brand) => ({
    draggable: canEdit.value,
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
