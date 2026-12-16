<!-- File: /features/admin/smart-builder/components/StepCategoryViewModal.vue -->
<script setup lang="ts">
import { X, Clock, Pencil, Trash2, Loader2 } from 'lucide-vue-next';
import { decodeHtmlEntities, formatDateTime } from '@/utils';
import type { BuilderStepCategory } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  entity: BuilderStepCategory | null;
  canDeleteMapping: boolean;
  canEditMapping: boolean;
  getStepDisplayLabel: (stepId: number | null | undefined) => string;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
}>();
</script>

<template>
<UiAdminModal
  :is-open="isOpen"
  max-width="max-w-lg"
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

  <div v-else-if="entity" class="w-full relative overflow-hidden flex flex-col">
    <div class="p-6 border-b border-border flex items-center justify-between">
      <div>
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Category Details</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
          {{ decodeHtmlEntities(entity.category?.name || `Mapping #${entity.id}`) }}
        </h2>
      </div>
      <button
        type="button"
        class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
        title="Close"
        aria-label="Close"
        @click="$emit('close')"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <div class="p-6 space-y-4 overflow-y-auto">
      <div class="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-muted-foreground font-semibold">Parent Builder Step</span>
          <span class="font-bold text-foreground">{{ getStepDisplayLabel(entity.builder_step) }}</span>
        </div>
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-muted-foreground font-semibold">Category ID</span>
          <span class="font-mono font-bold text-foreground">#{{ entity.category?.id }}</span>
        </div>
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-muted-foreground font-semibold">Category Slug</span>
          <code class="font-mono text-xs text-foreground bg-muted px-2 py-0.5 rounded-md border border-border">
            {{ entity.category?.slug }}
          </code>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="p-3.5 rounded-xl border border-border bg-card">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Display Order</p>
          <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-1">
            {{ entity.display_order }}
          </p>
        </div>
        <div class="p-3.5 rounded-xl border border-border bg-card">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Descendant Categories</p>
          <p
            class="text-xs font-bold mt-1"
            :class="entity.include_descendants ? 'text-primary' : 'text-muted-foreground'"
          >
            {{
              entity.include_descendants
                ? 'Included (includes subcategories)'
                : 'Direct only (excludes subcategories)'
            }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <Clock class="w-3 h-3" />
            <span>Created</span>
          </div>
          <p class="font-mono text-xs font-semibold text-foreground">
            {{ formatDateTime(entity.created_at) }}
          </p>
        </div>
        <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <Clock class="w-3 h-3" />
            <span>Last Updated</span>
          </div>
          <p class="font-mono text-xs font-semibold text-foreground">
            {{ formatDateTime(entity.updated_at) }}
          </p>
        </div>
      </div>
    </div>

    <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
      <UiButton
        type="button"
        variant="outline"
        class="rounded-xl h-9 px-4 font-bold text-xs"
        @click="$emit('close')"
      >
        Close
      </UiButton>
      <UiButton
        v-if="canDeleteMapping"
        type="button"
        variant="destructive"
        class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
        @click="$emit('delete', entity.id)"
      >
        <Trash2 class="w-3.5 h-3.5" />
        <span>Delete Mapping</span>
      </UiButton>
      <UiButton
        v-if="canEditMapping"
        type="button"
        variant="primary"
        class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
        @click="$emit('edit', entity.id)"
      >
        <Pencil class="w-3.5 h-3.5" />
        <span>Edit Mapping</span>
      </UiButton>
    </div>
  </div>
</UiAdminModal>
</template>
