// File: /features/admin/smart-builder/steps/composables/useBuilderStepReorder.ts
import { ref, computed, type Ref } from 'vue';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useToast } from '@/composables/useToast';
import type { BuilderStep } from '@/types';

export const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;
export type StepStatusFilter = 'all' | 'active' | 'inactive';

export interface StepOrderSnapshotItem {
  id: number;
  display_order: number;
}

interface UseBuilderStepReorderOptions {
  steps: Ref<BuilderStep[]>;
  initialStepsSnapshot: Ref<StepOrderSnapshotItem[]>;
  selectedBuilderId: Ref<number | null>;
  statusFilter: Ref<StepStatusFilter>;
  currentPage: Ref<number>;
  itemsPerPage: Ref<number>;
  totalCount: Ref<number>;
  totalPages: Ref<number>;
  canEditStep: Ref<boolean>;
  refetch: () => Promise<void> | void;
}

/**
 * Safe sibling reordering for the Builder Steps list: drag & drop, accessible
 * Up/Down moves, unsaved-change tracking, discard and save.
 */
export function useBuilderStepReorder(options: UseBuilderStepReorderOptions) {
  const {
    steps,
    initialStepsSnapshot,
    selectedBuilderId,
    statusFilter,
    currentPage,
    itemsPerPage,
    totalCount,
    totalPages,
    canEditStep,
    refetch
  } = options;

  const builderService = useSystemBuilderService();
  const { toastSuccess, toastError, handleApiError } = useToast();

  const draggedStepId = ref<number | null>(null);
  const dragOverStepId = ref<number | null>(null);
  const isSavingOrder = ref(false);

  const canReorderSteps = computed(() => {
    if (!canEditStep.value) return false;
    if (selectedBuilderId.value === null) return false;
    if (statusFilter.value !== 'all') return false;
    if (currentPage.value !== 1) return false;
    if (totalPages.value > 1) return false;
    if (steps.value.length < 2) return false;
    if (steps.value.length !== totalCount.value) return false;
    return true;
  });

  const hasUnsavedOrderChanges = computed(() => {
    if (!canReorderSteps.value) return false;
    if (initialStepsSnapshot.value.length === 0 || steps.value.length !== initialStepsSnapshot.value.length) {
      return false;
    }
    return steps.value.some((step, idx) => step.id !== initialStepsSnapshot.value[idx]?.id);
  });

  const reorderDisabledReason = computed<string | null>(() => {
    if (!canEditStep.value || selectedBuilderId.value === null || totalCount.value <= 1) return null;
    if (canReorderSteps.value) return null;
    if (statusFilter.value !== 'all') {
      return 'Clear the active/inactive status filter to safely reorder all sibling steps for this builder.';
    }
    if (currentPage.value !== 1 || totalPages.value > 1 || steps.value.length !== totalCount.value) {
      return 'Reordering is disabled while steps span multiple pages so an incomplete sibling sequence is never saved.';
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

  // Drag & drop + accessible Up/Down Reordering handlers
  const applyLocalStepReorder = (fromIndex: number, toIndex: number) => {
    if (!canReorderSteps.value || isSavingOrder.value) return;
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= steps.value.length || toIndex >= steps.value.length) return;
    if (fromIndex === toIndex) return;

    const list = [...steps.value];
    const [moved] = list.splice(fromIndex, 1);
    if (!moved) return;

    list.splice(toIndex, 0, moved);
    steps.value = list.map((item, idx) => ({
      ...item,
      display_order: idx + 1
    }));
  };

  const moveStepUp = (index: number) => {
    applyLocalStepReorder(index, index - 1);
  };

  const moveStepDown = (index: number) => {
    applyLocalStepReorder(index, index + 1);
  };

  const handleDragStart = (event: DragEvent, step: BuilderStep) => {
    if (!canReorderSteps.value || isSavingOrder.value) return;
    draggedStepId.value = step.id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(step.id));
    }
  };

  const handleDragOver = (event: DragEvent, targetStep: BuilderStep) => {
    event.preventDefault();
    if (!canReorderSteps.value || isSavingOrder.value) return;
    if (draggedStepId.value !== null && draggedStepId.value !== targetStep.id) {
      dragOverStepId.value = targetStep.id;
    }
  };

  const handleDragLeave = (_event: DragEvent, targetStep: BuilderStep) => {
    if (dragOverStepId.value === targetStep.id) {
      dragOverStepId.value = null;
    }
  };

  const handleDrop = (event: DragEvent, targetStep: BuilderStep) => {
    event.preventDefault();
    if (!canReorderSteps.value || isSavingOrder.value) return;
    if (draggedStepId.value === null || draggedStepId.value === targetStep.id) {
      draggedStepId.value = null;
      dragOverStepId.value = null;
      return;
    }

    const srcIndex = steps.value.findIndex((s) => s.id === draggedStepId.value);
    const tgtIndex = steps.value.findIndex((s) => s.id === targetStep.id);

    if (srcIndex !== -1 && tgtIndex !== -1) {
      applyLocalStepReorder(srcIndex, tgtIndex);
    }

    draggedStepId.value = null;
    dragOverStepId.value = null;
  };

  const handleDragEnd = () => {
    draggedStepId.value = null;
    dragOverStepId.value = null;
  };

  const handleDiscardOrder = () => {
    if (!initialStepsSnapshot.value.length || isSavingOrder.value) return;
    const map = new Map(steps.value.map((s) => [s.id, s]));
    const restored: BuilderStep[] = [];

    for (const snap of initialStepsSnapshot.value) {
      const existing = map.get(snap.id);
      if (existing) {
        restored.push({
          ...existing,
          display_order: snap.display_order
        });
      }
    }

    for (const step of steps.value) {
      if (!initialStepsSnapshot.value.some((snap) => snap.id === step.id)) {
        restored.push(step);
      }
    }

    steps.value = restored;
    toastSuccess('Step display order changes discarded.');
  };

  const handleSaveOrder = async () => {
    if (!canReorderSteps.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

    if (!canEditStep.value) {
      toastError('You do not have permission to reorder builder steps.');
      return;
    }

    // Defensive sibling-builder integrity check
    const activeBuilder = selectedBuilderId.value;
    if (activeBuilder === null || steps.value.some((s) => Number(s.builder) !== activeBuilder)) {
      toastError('Steps can only be reordered within a single Builder.');
      await refetch();
      return;
    }

    let firstChangedIdx = -1;
    let lastChangedIdx = -1;
    for (let i = 0; i < steps.value.length; i++) {
      const step = steps.value[i];
      const snap = initialStepsSnapshot.value[i];
      if (!step) continue;
      const isChanged = !snap || step.id !== snap.id || snap.display_order !== i + 1;
      if (isChanged) {
        if (firstChangedIdx === -1) firstChangedIdx = i;
        lastChangedIdx = i;
      }
    }

    if (firstChangedIdx === -1) return;

    isSavingOrder.value = true;
    try {
      for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
        const targetStep = steps.value[i];
        if (!targetStep) continue;
        await builderService.reorderBuilderStep(targetStep.id, { display_order: i + 1 });
      }
      toastSuccess('Step display order saved successfully.');
      await refetch();
    } catch (err: unknown) {
      handleApiError(err, 'Failed to save step display order.');
      await refetch();
    } finally {
      isSavingOrder.value = false;
    }
  };

  const getRowAttrs = (item: BuilderStep) => {
    if (!canReorderSteps.value || isSavingOrder.value) {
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

  const getRowClass = (item: BuilderStep) => {
    if (draggedStepId.value !== null && draggedStepId.value === item.id) {
      return 'opacity-40 bg-muted/60 dark:bg-muted/40';
    }
    if (dragOverStepId.value !== null && dragOverStepId.value === item.id) {
      return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
    }
    return '';
  };

  return {
    isSavingOrder,
    canReorderSteps,
    hasUnsavedOrderChanges,
    reorderDisabledReason,
    suggestedAllInOnePageSize,
    handleShowAllForReorder,
    moveStepUp,
    moveStepDown,
    handleDiscardOrder,
    handleSaveOrder,
    getRowAttrs,
    getRowClass
  };
}
