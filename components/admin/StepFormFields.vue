<!-- File: /components/admin/StepFormFields.vue -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { cn, decodeHtmlEntities, getSlugValidationError, lowercaseInputValue } from '@/utils';
import type { BuilderStepGroup } from '@/types';
import StepGroupQuickAdd from '@/components/admin/StepGroupQuickAdd.vue';

interface StepFieldErrors {
  group?: string;
  name?: string;
  slug?: string;
  description?: string;
  display_order?: string;
  is_required?: string;
  minimum_quantity?: string;
  maximum_quantity?: string;
  is_active?: string;
}

const props = defineProps<{
  name: string;
  slug: string;
  description: string;
  displayOrder: string;
  isRequired: boolean;
  minQty: string;
  maxQty: string;
  isActive?: boolean;
  /** Selected group id as a string ('' = no group). Only used when `groups` is given. */
  groupId?: string;
  /** The builder's step groups; the Group select is shown only when this is provided. */
  groups?: BuilderStepGroup[];
  /** The step's builder; enables "New group" under the Group select. */
  builderId?: number;
  mode: 'create' | 'edit';
  fieldErrors: StepFieldErrors;
  formError: string | null;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  'update:name': [value: string];
  'update:slug': [value: string];
  'update:description': [value: string];
  'update:displayOrder': [value: string];
  'update:isRequired': [value: boolean];
  'update:minQty': [value: string];
  'update:maxQty': [value: string];
  'update:isActive': [value: boolean];
  'update:groupId': [value: string];
  /** Emitted before `update:groupId`, so the parent can add the group to `groups` first. */
  'group-created': [group: BuilderStepGroup];
  'clear-field-error': [field: keyof StepFieldErrors];
}>();

// Live client-side slug check (mirrors the backend SlugField rule) so an
// invalid slug is reported while typing instead of after a 400 response.
const slugError = computed(() => props.fieldErrors.slug || getSlugValidationError(props.slug));

const nameInputRef = ref<HTMLInputElement | null>(null);

const handleGroupCreated = (group: BuilderStepGroup) => {
  emit('group-created', group);
  emit('update:groupId', String(group.id));
  emit('clear-field-error', 'group');
};

// Lets the parent focus the Name input when it opens the form.
const focusName = () => nameInputRef.value?.focus();

defineExpose({ focusName });
</script>

<template>
  <div class="space-y-3">
    <div v-if="formError" role="alert" class="p-2.5 bg-destructive/10 border border-destructive/20 flex items-start gap-2.5 rounded-lg text-destructive">
      <p class="text-[11px] font-semibold leading-relaxed">{{ formError }}</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
          Name <span class="text-destructive">*</span>
        </label>
        <input
          ref="nameInputRef"
          :value="name"
          type="text"
          placeholder="e.g. Processor"
          :class="cn(
            'w-full h-9 px-3 bg-background border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.name ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('update:name', ($event.target as HTMLInputElement).value); $emit('clear-field-error', 'name')"
        />
        <p v-if="fieldErrors.name" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.name }}</p>
      </div>

      <div>
        <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
          Slug <span v-if="mode === 'edit'" class="text-destructive">*</span>
        </label>
        <input
          :value="slug"
          type="text"
          :placeholder="mode === 'edit' ? 'e.g. processor' : 'Auto-generated if omitted'"
          :class="cn(
            'w-full h-9 px-3 bg-background border rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            slugError ? 'border-destructive' : 'border-input'
          )"
          :aria-invalid="slugError ? 'true' : 'false'"
          :disabled="isSubmitting"
          @input="$emit('update:slug', lowercaseInputValue($event)); $emit('clear-field-error', 'slug')"
        />
        <p v-if="slugError" class="text-[10px] font-medium text-destructive mt-1">{{ slugError }}</p>
      </div>
    </div>

    <div v-if="groups">
      <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Group</label>
      <select
        :value="groupId ?? ''"
        :class="cn(
          'w-full h-9 px-3 bg-background border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
          fieldErrors.group ? 'border-destructive' : 'border-input'
        )"
        :disabled="isSubmitting"
        @change="$emit('update:groupId', ($event.target as HTMLSelectElement).value); $emit('clear-field-error', 'group')"
      >
        <option value="">No group</option>
        <option v-for="group in groups" :key="group.id" :value="String(group.id)">
          {{ decodeHtmlEntities(group.name) }}{{ group.is_active ? '' : ' (inactive)' }}
        </option>
      </select>
      <p v-if="fieldErrors.group" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.group }}</p>
      <StepGroupQuickAdd :builder-id="builderId ?? null" :disabled="isSubmitting" @created="handleGroupCreated" />
    </div>

    <div>
      <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Description</label>
      <textarea
        :value="description"
        rows="2"
        placeholder="Instructions or component guidance for this step..."
        :class="cn(
          'w-full px-3 py-2 bg-background border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-y',
          fieldErrors.description ? 'border-destructive' : 'border-input'
        )"
        :disabled="isSubmitting"
        @input="$emit('update:description', ($event.target as HTMLTextAreaElement).value); $emit('clear-field-error', 'description')"
      />
      <p v-if="fieldErrors.description" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.description }}</p>
    </div>

    <div class="grid grid-cols-3 gap-2.5">
      <div>
        <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Order</label>
        <input
          :value="displayOrder"
          type="number"
          min="0"
          step="1"
          :placeholder="mode === 'create' ? 'Auto' : '1'"
          :class="cn(
            'w-full h-9 px-2.5 bg-background border rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.display_order ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('update:displayOrder', ($event.target as HTMLInputElement).value); $emit('clear-field-error', 'display_order')"
        />
        <p v-if="fieldErrors.display_order" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.display_order }}</p>
      </div>

      <div>
        <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Min Qty</label>
        <input
          :value="minQty"
          type="number"
          min="0"
          step="1"
          placeholder="1"
          :class="cn(
            'w-full h-9 px-2.5 bg-background border rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.minimum_quantity ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('update:minQty', ($event.target as HTMLInputElement).value); $emit('clear-field-error', 'minimum_quantity')"
        />
        <p v-if="fieldErrors.minimum_quantity" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.minimum_quantity }}</p>
      </div>

      <div>
        <label class="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Max Qty</label>
        <input
          :value="maxQty"
          type="number"
          min="0"
          step="1"
          placeholder="1"
          :class="cn(
            'w-full h-9 px-2.5 bg-background border rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
            fieldErrors.maximum_quantity ? 'border-destructive' : 'border-input'
          )"
          :disabled="isSubmitting"
          @input="$emit('update:maxQty', ($event.target as HTMLInputElement).value); $emit('clear-field-error', 'maximum_quantity')"
        />
        <p v-if="fieldErrors.maximum_quantity" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.maximum_quantity }}</p>
      </div>
    </div>

    <label class="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-background cursor-pointer">
      <span class="text-[11px] font-semibold text-foreground">Required Step</span>
      <input
        :checked="isRequired"
        type="checkbox"
        class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
        :disabled="isSubmitting"
        @change="$emit('update:isRequired', ($event.target as HTMLInputElement).checked); $emit('clear-field-error', 'is_required')"
      />
    </label>

    <label v-if="mode === 'edit'" class="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-background cursor-pointer">
      <span class="text-[11px] font-semibold text-foreground">Active Status</span>
      <input
        :checked="isActive"
        type="checkbox"
        class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
        :disabled="isSubmitting"
        @change="$emit('update:isActive', ($event.target as HTMLInputElement).checked); $emit('clear-field-error', 'is_active')"
      />
    </label>
    <p v-if="mode === 'edit' && fieldErrors.is_active" class="text-[10px] font-medium text-destructive mt-1">{{ fieldErrors.is_active }}</p>
  </div>
</template>
