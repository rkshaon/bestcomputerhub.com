<!-- File: /features/admin/smart-builder/steps/components/BuilderStepViewModal.vue -->
<script setup lang="ts">
import { X, Loader2, FileText, Clock, FolderTree, Trash2, Pencil } from 'lucide-vue-next';
import { decodeHtmlEntities, formatDateTime } from '@/utils';
import type { BuilderStep } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepCategoriesPanel from '@/components/admin/BuilderStepCategoriesPanel.vue';

interface Props {
  isOpen: boolean;
  step: BuilderStep | null;
  isResolving: boolean;
  builderLabel: string;
  groupLabel: string;
  canViewGroups: boolean;
  canEditStep: boolean;
  canDeleteStep: boolean;
  togglingRequiredStepId: number | null;
  isSavingOrder: boolean;
}

defineProps<Props>();

defineEmits<{
  (e: 'close'): void;
  (e: 'toggle-required', step: BuilderStep): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-3xl"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isResolving && !step"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading step details...</p>
    </div>

    <div v-else-if="step" class="w-full relative overflow-hidden flex flex-col">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Details</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ decodeHtmlEntities(step.name) }}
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
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="text-muted-foreground font-semibold">Builder:</span>
            <span class="font-bold text-foreground">{{ builderLabel }}</span>
            <template v-if="canViewGroups">
              <span class="text-muted-foreground/50">·</span>
              <span class="text-muted-foreground font-semibold">Group:</span>
              <span class="font-bold text-foreground">{{ groupLabel }}</span>
            </template>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <button
              v-if="canEditStep"
              type="button"
              role="switch"
              :aria-checked="step.is_required"
              :aria-label="step.is_required ? 'Make step optional' : 'Make step required'"
              :title="step.is_required ? 'Make step optional' : 'Make step required'"
              :disabled="togglingRequiredStepId !== null || isSavingOrder"
              class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              :class="step.is_required ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
              @click="$emit('toggle-required', step)"
            >
              <Loader2 v-if="togglingRequiredStepId === step.id" class="w-3.5 h-3.5 animate-spin" />
              <span>{{ step.is_required ? 'Required' : 'Optional' }}</span>
            </button>
            <span
              v-else
              class="font-semibold"
              :class="step.is_required ? 'text-primary' : 'text-muted-foreground'"
            >
              {{ step.is_required ? 'Required' : 'Optional' }}
            </span>
            <span class="text-muted-foreground/50">·</span>
            <span
              class="font-semibold"
              :class="step.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
            >
              {{ step.is_active ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="text-muted-foreground font-semibold">Slug:</span>
          <code class="font-mono text-xs text-foreground bg-muted px-2 py-0.5 rounded-md border border-border">
            {{ step.slug }}
          </code>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="p-3 rounded-xl border border-border bg-card">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Display Order</p>
            <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
              {{ step.display_order }}
            </p>
          </div>
          <div class="p-3 rounded-xl border border-border bg-card">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Min Quantity</p>
            <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
              {{ step.minimum_quantity }}
            </p>
          </div>
          <div class="p-3 rounded-xl border border-border bg-card">
            <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Max Quantity</p>
            <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
              {{ step.maximum_quantity }}
            </p>
          </div>
        </div>

        <div class="p-4 rounded-xl border border-border bg-muted/20 space-y-1.5">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <FileText class="w-3.5 h-3.5" />
            <span>Description</span>
          </div>
          <p
            v-if="step.description"
            class="text-sm text-foreground leading-relaxed whitespace-pre-line"
          >
            {{ decodeHtmlEntities(step.description) }}
          </p>
          <p v-else class="text-xs text-muted-foreground italic">
            No description provided.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Clock class="w-3 h-3" />
              <span>Created</span>
            </div>
            <p class="font-mono text-xs font-semibold text-foreground">
              {{ formatDateTime(step.created_at) }}
            </p>
          </div>
          <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Clock class="w-3 h-3" />
              <span>Last Updated</span>
            </div>
            <p class="font-mono text-xs font-semibold text-foreground">
              {{ formatDateTime(step.updated_at) }}
            </p>
          </div>
        </div>

        <!-- Same inline categories section as each step in the builder details modal -->
        <div class="pt-3 border-t border-border space-y-2">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <FolderTree class="w-3.5 h-3.5" />
            <span>Product Categories</span>
          </div>
          <BuilderStepCategoriesPanel
            :key="step.id"
            :step="step"
          />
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
          v-if="canDeleteStep"
          type="button"
          variant="destructive"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('delete', step.id)"
        >
          <Trash2 class="w-3.5 h-3.5" />
          <span>Delete Step</span>
        </UiButton>
        <UiButton
          v-if="canEditStep"
          type="button"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('edit', step.id)"
        >
          <Pencil class="w-3.5 h-3.5" />
          <span>Edit Step</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
