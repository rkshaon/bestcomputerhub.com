<!-- File: /features/admin/cms/pages/components/CmsCreateSectionModal.vue -->
<script setup lang="ts">
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { SectionTypeKey } from '@/types/cms';
import type { CreateSectionDraft } from '../types';
import CmsSectionConfigFields from './CmsSectionConfigFields.vue';

defineProps<{
  isOpen: boolean;
  isEditing: boolean;
  section: CreateSectionDraft;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'save'): void;
  (e: 'type-change', type: SectionTypeKey): void;
}>();
</script>

<template>
  <!-- Add/Edit Visual Create Section Sub-Modal -->
  <UiAdminModal
    :is-open="isOpen"
    :title="isEditing ? 'Configure Section' : 'Add Content Section'"
    subtitle="Select section type and fill in the visual form fields."
    @close="$emit('close')"
  >
    <div class="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Section Name *</label>
        <input v-model="section.name" type="text" placeholder="e.g. Hero Banner" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Section Type *</label>
        <select v-model="section.section_type" @change="$emit('type-change', section.section_type)" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="hero_banner">Hero Banner</option>
          <option value="rich_text">Rich Text</option>
          <option value="product_collection">Product Collection</option>
          <option value="brand_collection">Brand Collection</option>
          <option value="faq">FAQ</option>
          <option value="image_gallery">Image Gallery</option>
          <option value="cta">CTA</option>
          <option value="features">Features</option>
          <option value="announcement_marquee">Announcement Marquee</option>
        </select>
      </div>

      <div class="space-y-3 pt-2 border-t border-border">
        <h4 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Section Configuration</h4>

        <CmsSectionConfigFields
          v-model:rich-text-content="section.value.body"
          v-model:rich-text-alignment="section.value.alignment"
          :section-type="section.section_type"
          :value="section.value"
        />
      </div>

      <div class="flex items-center justify-end gap-2 pt-4 border-t border-border">
        <UiButton type="button" variant="outline" class="h-10 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')">Cancel</UiButton>
        <UiButton type="button" class="h-10 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm" @click="$emit('save')">
          <span>{{ isEditing ? 'Save Section' : 'Add Section' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
