<!-- File: /features/admin/brands/components/BrandFormModal.vue -->
<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { X, AlertCircle, Upload } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { BrandFormPayload } from '@/types';

interface Props {
  isOpen: boolean;
  mode: 'create' | 'edit';
  formError: string | null;
  isSubmitPending: boolean;
  selectedLogoFile: File | null;
  logoPreviewUrl: string | null;
}

const props = defineProps<Props>();

const form = defineModel<BrandFormPayload>('form', { required: true });
const isLogoDragActive = defineModel<boolean>('isLogoDragActive', { required: true });

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'logo-select', event: Event): void;
  (e: 'logo-drop', event: DragEvent): void;
  (e: 'logo-remove'): void;
}>();

const brandNameInput = ref<HTMLInputElement | null>(null);
const logoFileInput = ref<HTMLInputElement | null>(null);

watch(() => props.isOpen, (open) => {
  if (open) {
    nextTick(() => {
      brandNameInput.value?.focus();
    });
  }
});

// Auto slug generator (create mode only; the slug is read-only when editing)
const autoSlugify = () => {
  if (props.mode === 'create') {
    form.value.slug = form.value.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove non-word/non-space
      .replace(/[\s_]+/g, '-') // Replace spaces/underscores with hyphen
      .replace(/^-+|-+$/g, ''); // Trim leading/trailing hyphens
  }
};

const handleLogoRemove = () => {
  emit('logo-remove');
  if (logoFileInput.value) {
    logoFileInput.value.value = '';
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-xl" :show-close-button="false" @close="$emit('close')">
    <form @submit.prevent="$emit('submit')" class="w-full relative overflow-hidden flex flex-col cursor-default">
      
      <!-- Header Banner -->
      <div class="p-8 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
        <div>
          <span v-if="mode === 'create'" class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">New Brand Partnership</span>
          <span v-else class="text-[10px] uppercase font-bold tracking-[0.2em] text-amber-500">Admin Controls</span>
          <h3 class="text-2xl font-display font-black tracking-tight mt-0.5">{{ mode === 'create' ? 'Add New Brand' : 'Edit Brand' }}</h3>
        </div>
        <button type="button" @click="$emit('close')" class="w-10 h-10 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Scrollable content -->
      <div class="p-8 space-y-6 overflow-y-auto max-h-[60vh]">
        
        <div v-if="formError" class="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 flex items-start gap-3 rounded-2xl text-rose-600 dark:text-rose-400">
          <AlertCircle class="w-5 h-5 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <!-- Fields -->
        <div class="space-y-4">
          <div class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Brand Name</label>
            <input 
              ref="brandNameInput"
              v-model="form.name" 
              @input="autoSlugify"
              type="text" 
              :placeholder="mode === 'create' ? 'e.g. Corsair' : undefined" 
              class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-bold text-slate-950 dark:text-slate-50"
            />
          </div>

          <div v-if="mode === 'create'" class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Brand Slug</label>
            <input 
              v-model="form.slug" 
              type="text" 
              placeholder="e.g. corsair" 
              class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-semibold text-slate-950 dark:text-slate-50 font-mono"
            />
            <p class="text-[10px] text-slate-400 ml-1">Unique identifier. Alphanumeric characters and hyphens allowed.</p>
          </div>
          <div v-else class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Brand Slug (Read-only)</label>
            <input 
              v-model="form.slug" 
              type="text" 
              readonly
              class="w-full h-14 px-5 bg-slate-100 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-sm font-semibold text-slate-400 dark:text-slate-505 font-mono cursor-not-allowed"
            />
          </div>

          <!-- Logo Upload Field -->
          <div class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Brand Logo (Optional Image)</label>
            <div 
              @dragover.prevent="isLogoDragActive = true"
              @dragleave.prevent="isLogoDragActive = false"
              @drop.prevent="$emit('logo-drop', $event)"
              :class="cn(
                'border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center transition-all cursor-pointer text-center space-y-2 min-h-[120px]',
                isLogoDragActive ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50'
              )"
              @click="logoFileInput?.click()"
            >
              <input 
                ref="logoFileInput"
                type="file" 
                accept="image/*"
                class="hidden" 
                @change="$emit('logo-select', $event)" 
              />

              <div v-if="mode === 'create' ? (selectedLogoFile && logoPreviewUrl) : logoPreviewUrl" class="flex items-center gap-4 w-full p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div class="w-12 h-12 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0">
                  <img :src="logoPreviewUrl!" alt="Logo Preview" class="w-full h-full object-contain p-1" />
                </div>
                <div class="flex-1 text-left min-w-0">
                  <p class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {{ selectedLogoFile ? selectedLogoFile.name : 'Current Brand Logo' }}
                  </p>
                  <p v-if="selectedLogoFile" class="text-[10px] text-slate-400 font-mono">{{ (selectedLogoFile.size / 1024).toFixed(1) }} KB</p>
                  <p v-else class="text-[10px] text-slate-400 font-mono">Active Logo URL</p>
                </div>
                <button 
                  type="button" 
                  @click.stop="handleLogoRemove" 
                  class="p-2 text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Remove logo"
                >
                  <X class="w-4 h-4" />
                </button>
              </div>

              <template v-else>
                <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Upload class="w-5 h-5" />
                </div>
                <div class="space-y-0.5">
                  <p class="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Drag & drop logo image, or <span class="text-primary hover:underline">browse files</span>
                  </p>
                  <p class="text-[10px] text-slate-400 font-mono">PNG, JPG, WEBP, SVG up to 5MB</p>
                </div>
              </template>
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Description</label>
            <textarea 
              v-model="form.description" 
              rows="4" 
              :placeholder="mode === 'create' ? 'e.g. High-performance gaming gear, PC components, and enthusiast equipment...' : undefined" 
              class="w-full p-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-medium leading-relaxed"
            ></textarea>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Display Order</label>
            <input 
              v-model="form.display_order" 
              type="number" 
              min="1"
              step="1"
              placeholder="e.g. 1" 
              class="w-full h-14 px-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary/25 transition-all text-sm font-bold text-slate-950 dark:text-slate-50"
            />
            <p class="text-[10px] text-slate-400 ml-1" :class="{ 'font-medium': mode === 'edit' }">A positive integer determining the visual sequencing order of brands.</p>
          </div>
        </div>
      </div>

      <!-- Control Action bar -->
      <div class="p-8 border-t border-slate-100 dark:border-slate-900 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-900/50">
        <button 
          type="button"
          @click="$emit('close')" 
          class="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          :disabled="isSubmitPending"
          class="bg-primary text-primary-foreground hover:bg-primary/95 px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50 transition-all cursor-pointer"
        >
          <span v-if="isSubmitPending" class="animate-spin border-2 border-white/35 border-t-white rounded-full w-4 h-4 mr-1"></span>
          {{ isSubmitPending ? (mode === 'create' ? 'Saving Record...' : 'Saving...') : (mode === 'create' ? 'Create Brand' : 'Save Changes') }}
        </button>
      </div>
    </form>
  </UiAdminModal>
</template>
