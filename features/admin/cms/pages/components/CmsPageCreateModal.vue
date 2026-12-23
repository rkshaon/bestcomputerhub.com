<!-- File: /features/admin/cms/pages/components/CmsPageCreateModal.vue -->
<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { AlertCircle, Plus, Edit2, Copy, Trash2, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { CreatePagePayload } from '@/types/cms';
import type { VisualCreateSection } from '../types';

defineProps<{
  isOpen: boolean;
  form: CreatePagePayload;
  sections: VisualCreateSection[];
  formError: string | null;
  isSubmitting: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'add-section'): void;
  (e: 'edit-section', index: number): void;
  (e: 'duplicate-section', index: number): void;
  (e: 'remove-section', index: number): void;
  (e: 'move-section', index: number, direction: 'up' | 'down'): void;
}>();

const createModalBodyRef = ref<HTMLElement | null>(null);

const scrollToTop = () => {
  nextTick(() => {
    createModalBodyRef.value?.scrollTo({ top: 0, behavior: 'smooth' });
  });
};

defineExpose({ scrollToTop });
</script>

<template>
  <!-- Create Page Modal -->
  <UiAdminModal
    :is-open="isOpen"
    title="Create New CMS Page"
    subtitle="Configure basic metadata and slug for the new page."
    @close="$emit('close')"
  >
    <div class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div ref="createModalBodyRef" class="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
        <div v-if="formError" class="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-xs text-destructive flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Page Title *</label>
          <input 
            v-model="form.title" 
            type="text" 
            placeholder="e.g. About Us" 
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">URL Slug *</label>
          <input 
            v-model="form.slug" 
            type="text" 
            placeholder="e.g. about-us" 
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Template</label>
          <select
            v-model="form.template_key"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="blank">Blank</option>
            <option value="landing">Landing</option>
            <option value="about">About</option>
            <option value="contact">Contact</option>
            <option value="campaign">Campaign</option>
          </select>
          <p class="text-[11px] text-muted-foreground">Seeds initial sections only; ignored if you add sections below. New pages are created as drafts — publish from the page list once ready.</p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">SEO Title</label>
          <input
            v-model="form.seo_title"
            type="text"
            placeholder="SEO Title"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">SEO Description</label>
          <textarea
            v-model="form.seo_description"
            rows="2"
            placeholder="SEO Description"
            class="w-full p-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          ></textarea>
        </div>

        <div class="flex items-center h-10">
          <input id="create_page_noindex" v-model="form.seo_noindex" type="checkbox" class="rounded border-input text-primary focus:ring-primary/20 w-4 h-4 mr-2" />
          <label for="create_page_noindex" class="text-xs font-semibold text-foreground select-none cursor-pointer">Noindex (hide from search engines)</label>
        </div>

        <!-- Page-Specific Content Sections Builder -->
        <div class="space-y-3 pt-3 border-t border-border">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-foreground">Page Content Sections</h3>
              <p class="text-[11px] text-muted-foreground">Add custom sections to compose this page layout (leaves template empty).</p>
            </div>
            <UiButton type="button" size="sm" class="h-8 px-3 gap-1.5 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm" @click="$emit('add-section')">
              <Plus class="w-3.5 h-3.5" />
              <span>Add Content Section</span>
            </UiButton>
          </div>

          <div v-if="sections.length === 0" class="p-4 text-center bg-muted/30 border border-dashed border-border rounded-xl">
            <p class="text-xs text-muted-foreground">No custom sections added. The selected template default sections will be used.</p>
          </div>

          <div v-else class="space-y-2 max-h-48 overflow-y-auto pr-1">
            <div v-for="(sec, idx) in sections" :key="sec.id" class="p-2.5 bg-card border border-border rounded-xl flex items-center justify-between gap-2 shadow-xs">
              <div class="flex items-center gap-2 min-w-0">
                <div class="flex flex-col gap-0.5 shrink-0 text-[10px]">
                  <button type="button" :disabled="idx === 0" class="hover:text-foreground disabled:opacity-30" @click="$emit('move-section', idx, 'up')">▲</button>
                  <button type="button" :disabled="idx === sections.length - 1" class="hover:text-foreground disabled:opacity-30" @click="$emit('move-section', idx, 'down')">▼</button>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="font-bold text-xs text-foreground truncate">{{ sec.name }}</span>
                    <span class="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-primary/10 text-primary border border-primary/20">{{ sec.section_type }}</span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <UiButton type="button" variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg" title="Edit Section" @click="$emit('edit-section', idx)">
                  <Edit2 class="w-3 h-3" />
                </UiButton>
                <UiButton type="button" variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg" title="Duplicate Section" @click="$emit('duplicate-section', idx)">
                  <Copy class="w-3 h-3" />
                </UiButton>
                <UiButton type="button" variant="ghost" size="sm" class="h-7 w-7 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-lg" title="Remove Section" @click="$emit('remove-section', idx)">
                  <Trash2 class="w-3 h-3" />
                </UiButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 px-6 py-4 border-t border-border bg-card shrink-0">
        <UiButton variant="outline" class="h-10 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')" :disabled="isSubmitting">Cancel</UiButton>
        <UiButton class="h-10 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm" @click="$emit('submit')" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin mr-1.5" />
          <span>Create Page</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
