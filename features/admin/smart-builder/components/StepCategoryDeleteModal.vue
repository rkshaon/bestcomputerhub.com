<!-- File: /features/admin/smart-builder/components/StepCategoryDeleteModal.vue -->
<script setup lang="ts">
import { Trash2, Loader2, AlertCircle } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import type { BuilderStepCategory } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  entity: BuilderStepCategory | null;
  deleteError: string | null;
  isDeleting: boolean;
  getStepDisplayLabel: (stepId: number | null | undefined) => string;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();
</script>

<template>
<UiAdminModal
  :is-open="isOpen"
  max-width="max-w-md"
  :show-close-button="false"
  @close="$emit('close')"
>
  <div
    v-if="isResolving && !entity"
    class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
  >
    <Loader2 class="w-6 h-6 animate-spin text-primary" />
    <p class="text-xs font-semibold">Loading step category details...</p>
  </div>

  <div v-else-if="entity" class="p-6 space-y-5">
    <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
      <Trash2 class="w-6 h-6" />
    </div>

    <div>
      <h2 class="text-[18px] font-bold text-foreground">Delete Step Category</h2>
      <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
        Are you sure you want to remove
        <span class="font-bold text-foreground">"{{ decodeHtmlEntities(entity.category?.name || `Category #${entity.category?.id}`) }}"</span>
        from <span class="font-semibold text-foreground">{{ getStepDisplayLabel(entity.builder_step) }}</span>?
      </p>
      <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
        This performs a <span class="font-semibold text-foreground">soft delete</span> of the mapping between this builder step and product category without deleting the underlying category itself.
      </p>
    </div>

    <div
      v-if="deleteError"
      role="alert"
      class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
    >
      <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
      <p class="text-xs font-semibold leading-relaxed">{{ deleteError }}</p>
    </div>

    <div class="flex items-center justify-end gap-3 pt-1">
      <UiButton
        type="button"
        variant="outline"
        class="rounded-xl h-9 px-4 font-bold text-xs"
        :disabled="isDeleting"
        @click="$emit('close')"
      >
        Cancel
      </UiButton>
      <UiButton
        type="button"
        variant="destructive"
        class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
        :disabled="isDeleting"
        @click="$emit('confirm')"
      >
        <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
        <span>{{ isDeleting ? 'Deleting...' : 'Delete Mapping' }}</span>
      </UiButton>
    </div>
  </div>
</UiAdminModal>
</template>
