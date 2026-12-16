<!-- File: /features/admin/smart-builder/builders/components/BuilderFormModal.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Loader2, X, AlertCircle } from 'lucide-vue-next';
import { cn, getSlugValidationError, lowercaseInputValue } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { BuilderFieldErrors } from '../builderForm';

/**
 * Create / Edit Builder modal. Presentational: the page owns the form values
 * (`v-model:name|slug|description|is-active`), validation errors, submission
 * and the modal state; emits `close`, `submit` and `clear-field`.
 */
const props = defineProps<{
  isOpen: boolean;
  isEdit: boolean;
  isCreate: boolean;
  isResolving: boolean;
  hasEntity: boolean;
  formError: string | null;
  fieldErrors: BuilderFieldErrors;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'clear-field', field: keyof BuilderFieldErrors): void;
}>();

const formName = defineModel<string>('name', { required: true });
const formSlug = defineModel<string>('slug', { required: true });
const formDescription = defineModel<string>('description', { required: true });
const formIsActive = defineModel<boolean>('isActive', { required: true });

const liveSlugError = computed(() => props.fieldErrors.slug || getSlugValidationError(formSlug.value));

const nameInputRef = ref<HTMLInputElement | null>(null);

// Put the cursor in Name; the page calls this once the modal has rendered.
const focus = () => {
  nameInputRef.value?.focus();
};

defineExpose({ focus });
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !hasEntity"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading builder details...</p>
    </div>

    <form
      v-else
      class="w-full relative overflow-hidden flex flex-col cursor-default"
      @submit.prevent="emit('submit')"
    >
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Smart Builder</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Builder' : 'Create Builder' }}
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

      <div class="p-6 space-y-4 overflow-y-auto">
        <div
          v-if="formError"
          role="alert"
          class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div>
          <label for="builder-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="builder-name"
            ref="nameInputRef"
            v-model="formName"
            type="text"
            placeholder="e.g. Custom Gaming PC"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.name ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            required
            @input="emit('clear-field', 'name')"
          />
          <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.name }}
          </p>
        </div>

        <div>
          <label for="builder-slug" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Slug <span v-if="isEdit" class="text-destructive">*</span>
          </label>
          <input
            id="builder-slug"
            :value="formSlug"
            type="text"
            :placeholder="isEdit ? 'e.g. custom-gaming-pc' : 'Optional — auto-generated from name if omitted'"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              liveSlugError ? 'border-destructive' : 'border-input'
            )"
            :aria-invalid="liveSlugError ? 'true' : 'false'"
            :disabled="isSubmitting"
            :required="isEdit"
            @input="formSlug = lowercaseInputValue($event); emit('clear-field', 'slug')"
          />
          <p v-if="liveSlugError" class="text-[11px] font-medium text-destructive mt-1">
            {{ liveSlugError }}
          </p>
          <p v-else-if="isCreate" class="text-[11px] text-muted-foreground mt-1">
            Leave blank to let the backend generate a unique slug from the builder name.
          </p>
        </div>

        <div>
          <label for="builder-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Description
          </label>
          <textarea
            id="builder-description"
            v-model="formDescription"
            rows="3"
            placeholder="Brief overview of this smart builder workflow..."
            :class="cn(
              'w-full px-3.5 py-2.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-y',
              fieldErrors.description ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="emit('clear-field', 'description')"
          />
          <p v-if="fieldErrors.description" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.description }}
          </p>
        </div>

        <div v-if="isEdit" class="pt-1">
          <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-foreground">Active Status</span>
              <span class="block text-[11px] text-muted-foreground">
                Controls whether this builder is active.
              </span>
            </div>
            <input
              id="builder-is-active"
              v-model="formIsActive"
              type="checkbox"
              class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
              :disabled="isSubmitting"
              @change="emit('clear-field', 'is_active')"
            />
          </label>
          <p v-if="fieldErrors.is_active" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.is_active }}
          </p>
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton
          type="button"
          variant="outline"
          class="rounded-xl h-9 px-4 font-bold text-xs"
          :disabled="isSubmitting"
          @click="emit('close')"
        >
          Cancel
        </UiButton>
        <UiButton
          type="submit"
          variant="primary"
          class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
          :disabled="isSubmitting || !formName.trim() || getSlugValidationError(formSlug) !== null"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Builder') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
