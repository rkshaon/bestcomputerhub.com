<!-- File: /features/admin/smart-builder/step-groups/components/StepGroupViewModal.vue -->
<script setup lang="ts">
import { Pencil, Trash2, Loader2, X, Clock, Layers } from 'lucide-vue-next';
import { cn, decodeHtmlEntities, formatDateTime } from '@/utils';
import type { BuilderStep, BuilderStepGroup } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  isOpen: boolean;
  group: BuilderStepGroup | null;
  isResolving: boolean;
  steps: BuilderStep[];
  isLoadingSteps: boolean;
  canViewSteps: boolean;
  canEdit: boolean;
  canDelete: boolean;
  getBuilderLabel: (builderId: number) => string;
}

defineProps<Props>();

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
      v-if="isResolving && !group"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading step group...</p>
    </div>

    <div v-else-if="group" class="w-full relative overflow-hidden flex flex-col">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Group Details</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ decodeHtmlEntities(group.name) }}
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

      <div class="p-6 space-y-5 overflow-y-auto">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Builder:</span>
            <span class="font-semibold text-foreground">{{ getBuilderLabel(group.builder) }}</span>
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-2">Order:</span>
            <span class="font-mono text-foreground">#{{ group.display_order }}</span>
          </div>

          <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-border bg-muted/30">
            <span
              :class="cn(
                'w-2 h-2 rounded-full',
                group.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/40'
              )"
            />
            <span
              class="text-[10px] uppercase font-bold tracking-widest"
              :class="group.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
            >
              {{ group.is_active ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </div>

        <div v-if="canViewSteps" class="space-y-2">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <Layers class="w-3.5 h-3.5" />
            <span>Steps in this group</span>
          </div>
          <div v-if="isLoadingSteps" class="flex items-center gap-2 text-xs text-muted-foreground p-3">
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
            <span>Loading steps...</span>
          </div>
          <p v-else-if="steps.length === 0" class="text-xs text-muted-foreground p-3 border border-dashed border-border rounded-xl">
            No steps in this group yet. Pick this group on a step to add it.
          </p>
          <ul v-else class="rounded-xl border border-border/70 divide-y divide-border/70 bg-card overflow-hidden">
            <li v-for="step in steps" :key="step.id" class="px-3 py-2 flex items-center gap-2">
              <span class="w-6 text-[10px] font-mono text-muted-foreground shrink-0">#{{ step.display_order }}</span>
              <NuxtLink
                :to="{ path: '/admin/smart-builder/steps', query: { modal: 'view', id: step.id } }"
                class="flex-1 min-w-0 text-xs font-bold text-foreground hover:text-primary truncate"
              >
                {{ decodeHtmlEntities(step.name) }}
              </NuxtLink>
              <span v-if="!step.is_active" class="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Inactive</span>
            </li>
          </ul>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Clock class="w-3 h-3" />
              <span>Created</span>
            </div>
            <p class="font-mono text-xs font-semibold text-foreground">
              {{ group.created_at ? formatDateTime(group.created_at) : 'N/A' }}
            </p>
          </div>
          <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Clock class="w-3 h-3" />
              <span>Last Updated</span>
            </div>
            <p class="font-mono text-xs font-semibold text-foreground">
              {{ group.updated_at ? formatDateTime(group.updated_at) : 'N/A' }}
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
          v-if="canDelete"
          type="button"
          variant="destructive"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('delete', group.id)"
        >
          <Trash2 class="w-3.5 h-3.5" />
          <span>Delete Group</span>
        </UiButton>
        <UiButton
          v-if="canEdit"
          type="button"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('edit', group.id)"
        >
          <Pencil class="w-3.5 h-3.5" />
          <span>Edit Group</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
