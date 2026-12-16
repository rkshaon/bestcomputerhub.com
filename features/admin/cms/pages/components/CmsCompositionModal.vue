<!-- File: /features/admin/cms/pages/components/CmsCompositionModal.vue -->
<script setup lang="ts">
import { AlertCircle, Plus, Edit2, Copy, Trash2, FileCode } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { CmsPageDetail, PageSectionItem } from '@/types/cms';

defineProps<{
  isOpen: boolean;
  page: CmsPageDetail | null;
  sections: PageSectionItem[];
  error: string | null;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'refresh'): void;
  (e: 'add-section'): void;
  (e: 'edit-section', section: PageSectionItem): void;
  (e: 'duplicate-section', section: PageSectionItem): void;
  (e: 'delete-section', section: PageSectionItem): void;
  (e: 'move-section', index: number, direction: 'up' | 'down'): void;
}>();
</script>

<template>
  <!-- Page Composition / Sections Manager Modal -->
  <UiAdminModal
    :is-open="isOpen"
    :title="page ? `Manage Sections: ${page.title}` : 'Page Composition'"
    subtitle="Configure, order, and edit sections assigned to this CMS page."
    @close="$emit('close')"
  >
    <div class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
      <div v-if="error" class="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-xs text-destructive flex items-center justify-between">
        <div class="flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ error }}</span>
        </div>
        <UiButton v-if="error.includes('409')" size="sm" variant="outline" class="h-7 text-xs border-destructive/30" @click="$emit('refresh')">Refresh</UiButton>
      </div>

      <div class="flex items-center justify-between">
        <h3 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Assigned Sections ({{ sections.length }})</h3>
        <UiButton class="h-8 px-3 gap-1.5 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm" @click="$emit('add-section')">
          <Plus class="w-3.5 h-3.5" />
          <span>Add Section</span>
        </UiButton>
      </div>

      <div v-if="sections.length === 0" class="p-8 text-center bg-muted/30 border border-dashed border-border rounded-2xl">
        <FileCode class="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
        <p class="text-sm font-semibold text-foreground">No sections assigned yet</p>
        <p class="text-xs text-muted-foreground mt-0.5">Add page-specific sections to compose this page layout.</p>
      </div>

      <div v-else class="space-y-2.5">
        <div v-for="(sec, idx) in sections" :key="sec.id" class="p-3.5 bg-card border border-border rounded-xl flex items-center justify-between gap-3 shadow-xs">
          <div class="flex items-center gap-3 min-w-0">
            <div class="flex flex-col gap-0.5 shrink-0">
              <button :disabled="idx === 0" class="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground disabled:opacity-30" title="Move Up" @click="$emit('move-section', idx, 'up')">▲</button>
              <button :disabled="idx === sections.length - 1" class="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground disabled:opacity-30" title="Move Down" @click="$emit('move-section', idx, 'down')">▼</button>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-bold text-xs text-foreground truncate">{{ sec.title || `Section #${sec.id}` }}</span>
                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">{{ sec.section_type }}</span>
                <span v-if="sec.archived_at" class="px-1.5 py-0.5 rounded text-[10px] bg-muted text-muted-foreground">Inactive</span>
              </div>
              <p class="text-[11px] text-muted-foreground font-mono mt-0.5">Order: {{ sec.sort_order ?? sec.display_order }}</p>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <UiButton variant="ghost" size="sm" class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg" title="Edit Section" @click="$emit('edit-section', sec)">
              <Edit2 class="w-3.5 h-3.5" />
            </UiButton>
            <UiButton variant="ghost" size="sm" class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg" title="Duplicate Section" @click="$emit('duplicate-section', sec)">
              <Copy class="w-3.5 h-3.5" />
            </UiButton>
            <UiButton variant="ghost" size="sm" class="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-lg" title="Remove Section" @click="$emit('delete-section', sec)">
              <Trash2 class="w-3.5 h-3.5" />
            </UiButton>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end pt-4 border-t border-border">
        <UiButton variant="outline" class="h-9 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')">Close</UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
