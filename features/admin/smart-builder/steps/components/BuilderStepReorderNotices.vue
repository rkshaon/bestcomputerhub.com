<!-- File: /features/admin/smart-builder/steps/components/BuilderStepReorderNotices.vue -->
<script setup lang="ts">
import { AlertCircle, Loader2, RotateCcw, Save } from 'lucide-vue-next';
import type { StepStatusFilter } from '../composables/useBuilderStepReorder';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  reorderDisabledReason: string | null;
  isLoading: boolean;
  errorMsg: string | null;
  statusFilter: StepStatusFilter;
  suggestedAllInOnePageSize: number | null;
  hasUnsavedOrderChanges: boolean;
  isSavingOrder: boolean;
  builderLabel: string;
}

defineProps<Props>();

defineEmits<{
  (e: 'show-all-statuses'): void;
  (e: 'show-all-on-page'): void;
  (e: 'discard'): void;
  (e: 'save'): void;
}>();
</script>

<template>
  <div
    v-if="reorderDisabledReason && !isLoading && !errorMsg"
    class="px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
  >
    <span>{{ reorderDisabledReason }}</span>
    <div class="flex items-center gap-2">
      <UiButton
        v-if="statusFilter !== 'all'"
        type="button"
        variant="outline"
        size="sm"
        class="h-8 px-3 rounded-lg text-xs font-bold"
        @click="$emit('show-all-statuses')"
      >
        Show All Statuses
      </UiButton>
      <UiButton
        v-else-if="suggestedAllInOnePageSize"
        type="button"
        variant="outline"
        size="sm"
        class="h-8 px-3 rounded-lg text-xs font-bold"
        @click="$emit('show-all-on-page')"
      >
        Show All on 1 Page ({{ suggestedAllInOnePageSize }})
      </UiButton>
    </div>
  </div>

  <!-- Unsaved Reorder Changes Banner (mirrors Banners reorder UX) -->
  <div
    v-if="hasUnsavedOrderChanges"
    class="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-wrap items-center justify-between gap-3 text-amber-800 dark:text-amber-300 shadow-xs"
  >
    <div class="flex items-center gap-2.5">
      <AlertCircle class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
      <span class="text-xs font-bold">
        You have unsaved step display order changes for {{ builderLabel }}.
      </span>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <UiButton
        type="button"
        variant="outline"
        size="sm"
        class="h-8 px-3 text-xs border-amber-500/30 hover:bg-amber-500/10 text-amber-800 dark:text-amber-200 font-bold"
        :disabled="isSavingOrder"
        @click="$emit('discard')"
      >
        <RotateCcw class="w-3.5 h-3.5 mr-1" />
        <span>Discard</span>
      </UiButton>
      <UiButton
        type="button"
        size="sm"
        class="h-8 px-3 text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs"
        :disabled="isSavingOrder"
        @click="$emit('save')"
      >
        <Loader2 v-if="isSavingOrder" class="w-3.5 h-3.5 mr-1 animate-spin" />
        <Save v-else class="w-3.5 h-3.5 mr-1" />
        <span>{{ isSavingOrder ? 'Saving...' : 'Save Order' }}</span>
      </UiButton>
    </div>
  </div>
</template>
