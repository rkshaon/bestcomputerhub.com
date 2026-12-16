<!-- File: /features/admin/smart-builder/step-groups/components/StepGroupFormModal.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { AlertCircle, Loader2, X } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { SystemBuilder } from '@/types';
import type { GroupFieldErrors } from '../stepGroupForm';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  isOpen: boolean;
  isEdit: boolean;
  isCreate: boolean;
  isResolving: boolean;
  hasEntity: boolean;
  isSubmitting: boolean;
  formError: string | null;
  fieldErrors: GroupFieldErrors;
  builders: SystemBuilder[];
  getBuilderLabel: (builderId: number) => string;
}

defineProps<Props>();

defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'clear-field', field: keyof GroupFieldErrors): void;
}>();

const builderId = defineModel<string>('builderId', { required: true });
const name = defineModel<string>('name', { required: true });
const displayOrder = defineModel<string>('displayOrder', { required: true });
const isActive = defineModel<boolean>('isActive', { required: true });

const builderSelectRef = ref<HTMLSelectElement | null>(null);
const nameInputRef = ref<HTMLInputElement | null>(null);

defineExpose({ builderSelectRef, nameInputRef });
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !hasEntity"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading step group...</p>
    </div>

    <form
      v-else
      class="w-full relative overflow-hidden flex flex-col cursor-default"
      @submit.prevent="$emit('submit')"
    >
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Groups</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Step Group' : 'Create Step Group' }}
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
        <div
          v-if="formError"
          role="alert"
          class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div>
          <label for="step-group-builder" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Builder <span v-if="isCreate" class="text-destructive">*</span>
          </label>
          <div
            v-if="isEdit"
            class="w-full h-10 px-3.5 flex items-center justify-between bg-muted/30 border border-input rounded-xl text-sm font-medium text-foreground"
          >
            <span class="truncate">{{ getBuilderLabel(Number(builderId)) }}</span>
            <span class="text-[10px] text-muted-foreground">Immutable</span>
          </div>
          <select
            v-else
            id="step-group-builder"
            ref="builderSelectRef"
            v-model="builderId"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
              fieldErrors.builder ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @change="$emit('clear-field', 'builder')"
          >
            <option value="">Select a builder...</option>
            <option v-for="builder in builders" :key="builder.id" :value="String(builder.id)">
              {{ decodeHtmlEntities(builder.name) }}
            </option>
          </select>
          <p v-if="fieldErrors.builder" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.builder }}
          </p>
        </div>

        <div>
          <label for="step-group-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="step-group-name"
            ref="nameInputRef"
            v-model="name"
            type="text"
            placeholder="e.g. Core Components"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.name ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            required
            @input="$emit('clear-field', 'name')"
          />
          <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.name }}
          </p>
        </div>

        <div>
          <label for="step-group-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Display Order <span v-if="isEdit" class="text-destructive">*</span>
          </label>
          <input
            id="step-group-order"
            v-model="displayOrder"
            type="number"
            min="0"
            step="1"
            :placeholder="isEdit ? '1' : 'Auto'"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.display_order ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="$emit('clear-field', 'display_order')"
          />
          <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.display_order }}
          </p>
          <p v-else-if="isCreate" class="text-[11px] text-muted-foreground mt-1">
            Leave blank to place the group after the builder's existing groups.
          </p>
        </div>

        <div v-if="isEdit" class="pt-1">
          <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-foreground">Active Status</span>
              <span class="block text-[11px] text-muted-foreground">
                Steps of an inactive group are shown under "Other Components" on the storefront.
              </span>
            </div>
            <input
              id="step-group-is-active"
              v-model="isActive"
              type="checkbox"
              class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
              :disabled="isSubmitting"
              @change="$emit('clear-field', 'is_active')"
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
          @click="$emit('close')"
        >
          Cancel
        </UiButton>
        <UiButton
          type="submit"
          variant="primary"
          class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
          :disabled="isSubmitting || !name.trim() || (isCreate && !builderId)"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Group') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
