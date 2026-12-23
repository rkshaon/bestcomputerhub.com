<!-- File: /features/admin/cms/pages/components/CmsSectionFormModal.vue -->
<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { SectionTypeKey } from '@/types/cms';
import type { SectionFormState } from '../types';
import CmsSectionConfigFields from './CmsSectionConfigFields.vue';

defineProps<{
  isOpen: boolean;
  isEditing: boolean;
  isSubmitting: boolean;
  form: SectionFormState;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'save'): void;
  (e: 'type-change', type: SectionTypeKey): void;
}>();

const richTextContent = defineModel<string>('richTextContent', { required: true });
const richTextAlignment = defineModel<string>('richTextAlignment', { required: true });
</script>

<template>
  <!-- Section Add/Edit Form Modal -->
  <UiAdminModal
    :is-open="isOpen"
    :title="isEditing ? 'Edit Page Section' : 'Add Page Section'"
    subtitle="Configure section type, title, ordering, and content JSON."
    @close="$emit('close')"
  >
    <div class="p-6 space-y-4">
      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Section Type *</label>
        <select v-model="form.section_type" @change="$emit('type-change', form.section_type)" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20">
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

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">Section Title</label>
        <input v-model="form.title" type="text" placeholder="e.g. Summer Promo Banner" class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>

      <div class="flex items-center h-10">
        <input id="sec_active" v-model="form.is_active" type="checkbox" class="rounded border-input text-primary focus:ring-primary/20 w-4 h-4 mr-2" />
        <label for="sec_active" class="text-xs font-semibold text-foreground select-none cursor-pointer">Active</label>
      </div>

      <div class="space-y-3 pt-2 border-t border-border max-h-[50vh] overflow-y-auto pr-1">
        <h4 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Section Configuration</h4>

        <CmsSectionConfigFields
          v-model:rich-text-content="richTextContent"
          v-model:rich-text-alignment="richTextAlignment"
          :section-type="form.section_type"
          :value="form.value"
        />
      </div>

      <div class="flex items-center justify-end gap-2 pt-4 border-t border-border">
        <UiButton variant="outline" class="h-10 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')" :disabled="isSubmitting">Cancel</UiButton>
        <UiButton class="h-10 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm" @click="$emit('save')" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin mr-1.5" />
          <span>{{ isEditing ? 'Save Changes' : 'Add Section' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
