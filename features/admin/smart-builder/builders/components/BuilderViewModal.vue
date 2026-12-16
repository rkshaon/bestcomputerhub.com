<!-- File: /features/admin/smart-builder/builders/components/BuilderViewModal.vue -->
<script setup lang="ts">
import { Loader2, X, FileText, Clock, Pencil, Trash2 } from 'lucide-vue-next';
import { cn, decodeHtmlEntities, formatDateTime } from '@/utils';
import type { SystemBuilder } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepsAccordion from '@/components/admin/BuilderStepsAccordion.vue';

/**
 * Builder Details modal. Presentational; the page owns the modal state and
 * permissions (emits `close`, `delete`, `edit` with the builder's slug).
 */
defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  builder: SystemBuilder | null;
  canEdit: boolean;
  canDelete: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'delete', slug: string): void;
  (e: 'edit', slug: string): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-3xl"
    :show-close-button="false"
    @close="emit('close')"
  >
    <div
      v-if="isResolving && !builder"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading builder details...</p>
    </div>

    <div v-else-if="builder" class="w-full relative overflow-hidden flex flex-col">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Builder Details</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ decodeHtmlEntities(builder.name) }}
          </h2>
        </div>
        <button
          type="button"
          class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
          title="Close"
          aria-label="Close"
          @click="emit('close')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="p-6 space-y-5 overflow-y-auto">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Slug:</span>
            <code class="font-mono text-xs text-foreground bg-muted px-2.5 py-1 rounded-md border border-border">
              {{ builder.slug }}
            </code>
          </div>

          <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-border bg-muted/30">
            <span
              :class="cn(
                'w-2 h-2 rounded-full',
                builder.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/40'
              )"
            />
            <span
              class="text-[10px] uppercase font-bold tracking-widest"
              :class="builder.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
            >
              {{ builder.is_active ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </div>

        <div class="p-4 rounded-xl border border-border bg-muted/20 space-y-1.5">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <FileText class="w-3.5 h-3.5" />
            <span>Description</span>
          </div>
          <p
            v-if="builder.description"
            class="text-sm text-foreground leading-relaxed whitespace-pre-line"
          >
            {{ decodeHtmlEntities(builder.description) }}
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
              {{ formatDateTime(builder.created_at) }}
            </p>
          </div>
          <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Clock class="w-3 h-3" />
              <span>Last Updated</span>
            </div>
            <p class="font-mono text-xs font-semibold text-foreground">
              {{ formatDateTime(builder.updated_at) }}
            </p>
          </div>
        </div>

        <div class="pt-2 border-t border-border">
          <BuilderStepsAccordion :builder-id="builder.id" />
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton
          type="button"
          variant="outline"
          class="rounded-xl h-9 px-4 font-bold text-xs"
          @click="emit('close')"
        >
          Close
        </UiButton>
        <UiButton
          v-if="canDelete"
          type="button"
          variant="destructive"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="emit('delete', builder.slug)"
        >
          <Trash2 class="w-3.5 h-3.5" />
          <span>Delete Builder</span>
        </UiButton>
        <UiButton
          v-if="canEdit"
          type="button"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="emit('edit', builder.slug)"
        >
          <Pencil class="w-3.5 h-3.5" />
          <span>Edit Builder</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
