<!-- File: /features/admin/categories/featured/components/FeaturedEditModal.vue -->
<script setup lang="ts">
import { Edit2, AlertCircle, Sparkles, Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { FeaturedCategory } from '@/types';
import type { FeaturedEditForm } from '@/features/admin/categories/featured/composables/useFeaturedCategoryEdit';

defineProps<{
  isOpen: boolean;
  category: FeaturedCategory | null;
  error: string | null;
  isSubmitting: boolean;
  iconPreviewUrl: string | null;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'icon-select', event: Event): void;
}>();

const form = defineModel<FeaturedEditForm>('form', { required: true });
</script>

<template>
  <UiAdminModal
    :is-open="isOpen && !!category"
    max-width="max-w-xl"
    @close="$emit('close')"
  >
    <div v-if="category" class="p-6 space-y-5">
      <div class="flex items-center justify-between pb-3 border-b border-border">
        <h3 class="text-base font-bold text-foreground flex items-center gap-2">
          <Edit2 class="w-4 h-4 text-primary" />
          <span>Edit Featured Category</span>
        </h3>
      </div>

      <div v-if="error" class="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ error }}</span>
      </div>

      <form @submit.prevent="$emit('submit')" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-bold text-foreground">Category Name *</label>
            <input
              v-model="form.name"
              type="text"
              required
              class="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-foreground">Slug *</label>
            <input
              v-model="form.slug"
              type="text"
              required
              class="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-mono focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Featured Icon Asset</label>
          <div class="flex items-center gap-4 p-3 bg-muted/40 rounded-xl border border-border">
            <div class="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center overflow-hidden shrink-0">
              <img v-if="iconPreviewUrl" :src="iconPreviewUrl" alt="Icon Preview" class="w-full h-full object-cover" />
              <Sparkles v-else class="w-5 h-5 text-muted-foreground" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-xs font-bold text-foreground">Upload Custom Icon</p>
              <p class="text-[10px] text-muted-foreground mt-0.5">PNG, SVG, WEBP up to 2MB</p>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                class="mt-1.5 text-xs text-muted-foreground file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                @change="$emit('icon-select', $event)"
              />
            </div>
          </div>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Short Description Title</label>
          <input
            v-model="form.short_description_title"
            type="text"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none"
          />
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Short Description</label>
          <textarea
            v-model="form.short_description"
            rows="2"
            class="w-full p-3 rounded-xl border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none resize-none"
          ></textarea>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">Description</label>
          <textarea
            v-model="form.description"
            rows="3"
            class="w-full p-3 rounded-xl border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none resize-none"
          ></textarea>
        </div>

        <div class="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <UiButton
            type="button"
            variant="outline"
            class="rounded-xl h-10 px-4 text-xs font-bold cursor-pointer"
            @click="$emit('close')"
            :disabled="isSubmitting"
          >
            Cancel
          </UiButton>

          <UiButton
            type="submit"
            class="rounded-xl h-10 px-5 text-xs font-bold gap-2 cursor-pointer"
            :disabled="isSubmitting"
          >
            <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
            <span>Save Changes</span>
          </UiButton>
        </div>
      </form>
    </div>
  </UiAdminModal>
</template>
