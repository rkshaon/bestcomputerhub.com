// File: /composables/useStepCategoryReorder.ts
import { ref, computed } from 'vue';
import type { Ref } from 'vue';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useToast } from '@/composables/useToast';
import type { BuilderStepCategory } from '@/types';
import { ALLOWED_PAGE_SIZES } from '@/features/admin/smart-builder/stepCategoryHelpers';
import type { StatusFilter } from '@/features/admin/smart-builder/stepCategoryHelpers';

interface UseStepCategoryReorderOptions {
  mappings: Ref<BuilderStepCategory[]>;
  totalCount: Ref<number>;
  currentPage: Ref<number>;
  itemsPerPage: Ref<number>;
  statusFilter: Ref<StatusFilter>;
  selectedStepId: Ref<number | null>;
  canEditMapping: Ref<boolean>;
  fetchMappings: () => Promise<void>;
}

export const useStepCategoryReorder = ({
  mappings,
  totalCount,
  currentPage,
  itemsPerPage,
  statusFilter,
  selectedStepId,
  canEditMapping,
  fetchMappings
}: UseStepCategoryReorderOptions) => {
  const builderService = useSystemBuilderService();
  const { toastSuccess, toastError, handleApiError } = useToast();

  // Reordering state (safe sibling-step sequence guards)
  interface CategoryOrderSnapshotItem {
    id: number;
    display_order: number;
  }

  const initialMappingsSnapshot = ref<CategoryOrderSnapshotItem[]>([]);
  const draggedMappingId = ref<number | null>(null);
  const dragOverMappingId = ref<number | null>(null);
  const isSavingOrder = ref(false);

  const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

  const canReorderMappings = computed(() => {
    if (!canEditMapping.value) return false;
    if (selectedStepId.value === null) return false;
    if (statusFilter.value !== 'all') return false;
    if (currentPage.value !== 1) return false;
    if (totalPages.value > 1) return false;
    if (mappings.value.length < 2) return false;
    if (mappings.value.length !== totalCount.value) return false;
    return true;
  });

  const hasUnsavedOrderChanges = computed(() => {
    if (!canReorderMappings.value) return false;
    if (
      initialMappingsSnapshot.value.length === 0 ||
      mappings.value.length !== initialMappingsSnapshot.value.length
    ) {
      return false;
    }
    return mappings.value.some((item, idx) => item.id !== initialMappingsSnapshot.value[idx]?.id);
  });

  const reorderDisabledReason = computed<string | null>(() => {
    if (!canEditMapping.value || selectedStepId.value === null || totalCount.value <= 1) return null;
    if (canReorderMappings.value) return null;
    if (statusFilter.value !== 'all') {
      return 'Clear the active/inactive status filter to safely reorder all category mappings for this step.';
    }
    if (currentPage.value !== 1 || totalPages.value > 1 || mappings.value.length !== totalCount.value) {
      return 'Reordering is disabled while step categories span multiple pages so an incomplete sequence is never saved.';
    }
    return null;
  });

  const suggestedAllInOnePageSize = computed<number | null>(() => {
    if (totalCount.value <= 1 || totalCount.value > 1000) return null;
    return ALLOWED_PAGE_SIZES.find((size) => size >= totalCount.value) ?? null;
  });

  const handleShowAllForReorder = () => {
    if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
    const targetSize = suggestedAllInOnePageSize.value;
    if (!targetSize) return;
    itemsPerPage.value = targetSize;
    currentPage.value = 1;
  };

  const applyLocalMappingReorder = (fromIndex: number, toIndex: number) => {
    if (!canReorderMappings.value || isSavingOrder.value) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= mappings.value.length ||
      toIndex >= mappings.value.length
    ) {
      return;
    }
    if (fromIndex === toIndex) return;

    const list = [...mappings.value];
    const [moved] = list.splice(fromIndex, 1);
    if (!moved) return;

    list.splice(toIndex, 0, moved);
    mappings.value = list.map((item, idx) => ({
      ...item,
      display_order: idx + 1
    }));
  };

  const moveMappingUp = (index: number) => {
    applyLocalMappingReorder(index, index - 1);
  };

  const moveMappingDown = (index: number) => {
    applyLocalMappingReorder(index, index + 1);
  };

  const handleDragStart = (event: DragEvent, item: BuilderStepCategory) => {
    if (!canReorderMappings.value || isSavingOrder.value) return;
    draggedMappingId.value = item.id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(item.id));
    }
  };

  const handleDragOver = (event: DragEvent, targetItem: BuilderStepCategory) => {
    event.preventDefault();
    if (!canReorderMappings.value || isSavingOrder.value) return;
    if (draggedMappingId.value !== null && draggedMappingId.value !== targetItem.id) {
      dragOverMappingId.value = targetItem.id;
    }
  };

  const handleDragLeave = (_event: DragEvent, targetItem: BuilderStepCategory) => {
    if (dragOverMappingId.value === targetItem.id) {
      dragOverMappingId.value = null;
    }
  };

  const handleDrop = (event: DragEvent, targetItem: BuilderStepCategory) => {
    event.preventDefault();
    if (!canReorderMappings.value || isSavingOrder.value) return;
    if (draggedMappingId.value === null || draggedMappingId.value === targetItem.id) {
      draggedMappingId.value = null;
      dragOverMappingId.value = null;
      return;
    }

    const srcIndex = mappings.value.findIndex((m) => m.id === draggedMappingId.value);
    const tgtIndex = mappings.value.findIndex((m) => m.id === targetItem.id);

    if (srcIndex !== -1 && tgtIndex !== -1) {
      applyLocalMappingReorder(srcIndex, tgtIndex);
    }

    draggedMappingId.value = null;
    dragOverMappingId.value = null;
  };

  const handleDragEnd = () => {
    draggedMappingId.value = null;
    dragOverMappingId.value = null;
  };

  const handleDiscardOrder = () => {
    if (!initialMappingsSnapshot.value.length || isSavingOrder.value) return;
    const map = new Map(mappings.value.map((m) => [m.id, m]));
    const restored: BuilderStepCategory[] = [];

    for (const snap of initialMappingsSnapshot.value) {
      const existing = map.get(snap.id);
      if (existing) {
        restored.push({
          ...existing,
          display_order: snap.display_order
        });
      }
    }

    for (const item of mappings.value) {
      if (!initialMappingsSnapshot.value.some((snap) => snap.id === item.id)) {
        restored.push(item);
      }
    }

    mappings.value = restored;
    toastSuccess('Category display order changes discarded.');
  };

  const handleSaveOrder = async () => {
    if (!canReorderMappings.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

    if (!canEditMapping.value) {
      toastError('You do not have permission to reorder step categories.');
      return;
    }

    // Defensive sibling-step integrity check
    const activeStep = selectedStepId.value;
    if (activeStep === null || mappings.value.some((m) => Number(m.builder_step) !== activeStep)) {
      toastError('Categories can only be reordered within a single Builder Step.');
      await fetchMappings();
      return;
    }

    let firstChangedIdx = -1;
    let lastChangedIdx = -1;
    for (let i = 0; i < mappings.value.length; i++) {
      const item = mappings.value[i];
      const snap = initialMappingsSnapshot.value[i];
      if (!item) continue;
      const isChanged = !snap || item.id !== snap.id || snap.display_order !== i + 1;
      if (isChanged) {
        if (firstChangedIdx === -1) firstChangedIdx = i;
        lastChangedIdx = i;
      }
    }

    if (firstChangedIdx === -1) return;

    isSavingOrder.value = true;
    try {
      for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
        const targetItem = mappings.value[i];
        if (!targetItem) continue;
        await builderService.reorderBuilderStepCategory(targetItem.id, { display_order: i + 1 });
      }
      toastSuccess('Step category order saved successfully.');
      await fetchMappings();
    } catch (err: unknown) {
      handleApiError(err, 'Failed to save step category order.');
      await fetchMappings();
    } finally {
      isSavingOrder.value = false;
    }
  };

  const getRowAttrs = (item: BuilderStepCategory) => {
    if (!canReorderMappings.value || isSavingOrder.value) {
      return {};
    }
    return {
      draggable: true,
      onDragstart: (e: DragEvent) => handleDragStart(e, item),
      onDragover: (e: DragEvent) => handleDragOver(e, item),
      onDragleave: (e: DragEvent) => handleDragLeave(e, item),
      onDrop: (e: DragEvent) => handleDrop(e, item),
      onDragend: handleDragEnd
    };
  };

  const getRowClass = (item: BuilderStepCategory) => {
    if (draggedMappingId.value !== null && draggedMappingId.value === item.id) {
      return 'opacity-40 bg-muted/60 dark:bg-muted/40';
    }
    if (dragOverMappingId.value !== null && dragOverMappingId.value === item.id) {
      return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
    }
    return '';
  };

  return {
    initialMappingsSnapshot,
    isSavingOrder,
    totalPages,
    canReorderMappings,
    hasUnsavedOrderChanges,
    reorderDisabledReason,
    suggestedAllInOnePageSize,
    handleShowAllForReorder,
    moveMappingUp,
    moveMappingDown,
    handleDiscardOrder,
    handleSaveOrder,
    getRowAttrs,
    getRowClass
  };
};
