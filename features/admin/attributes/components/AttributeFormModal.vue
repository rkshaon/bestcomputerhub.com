<!-- File: /features/admin/attributes/components/AttributeFormModal.vue -->
<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { AlertCircle, Loader2, X } from 'lucide-vue-next';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import type { Attribute, CreateAttributePayload, UpdateAttributePayload } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

const PERM_ADD = 'product_api.add_attribute';
const PERM_CHANGE = 'product_api.change_attribute';

interface AttributeFieldErrors {
  name?: string;
  group?: string;
  unit?: string;
  display_order?: string;
}

const props = defineProps<{
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  attribute: Attribute | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const extractFieldErrors = (err: unknown): AttributeFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};
  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);
  const parsed: AttributeFieldErrors = {};
  const keys: Array<keyof AttributeFieldErrors> = ['name', 'group', 'unit', 'display_order'];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) parsed[key] = val[0].trim();
    else if (typeof val === 'string' && val.trim()) parsed[key] = val.trim();
  }
  return parsed;
};

const attributeService = useAttributeService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const formName = ref('');
const formGroup = ref('');
const formUnit = ref('');
const formIsFilterable = ref(true);
const formDisplayOrder = ref('');
const formError = ref<string | null>(null);
const fieldErrors = ref<AttributeFieldErrors>({});
const isSubmitting = ref(false);
const nameInputRef = ref<HTMLInputElement | null>(null);

const resetForm = (entity?: Attribute | null) => {
  formName.value = entity?.name ?? '';
  formGroup.value = entity?.group ?? '';
  formUnit.value = entity?.unit ?? '';
  formIsFilterable.value = entity ? entity.is_filterable : true;
  formDisplayOrder.value = entity ? String(entity.display_order) : '';
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof AttributeFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  formError.value = null;
};

watch(
  () => props.isCreate,
  async (isOpen) => {
    if (!isOpen) return;
    resetForm();
    await nextTick();
    nameInputRef.value?.focus();
  },
  { immediate: true }
);

watch(
  [() => props.isEdit, () => props.attribute],
  async ([isEdit, entity]) => {
    if (!isEdit || !entity) return;
    resetForm(entity);
    await nextTick();
    nameInputRef.value?.focus();
  },
  { immediate: true }
);

const handleSubmit = async () => {
  const isEditing = props.isEdit;
  const entity = isEditing ? props.attribute : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${required} permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No attribute selected for editing.';
    return;
  }

  const name = formName.value.trim();
  const orderRaw = formDisplayOrder.value.trim();
  const nextErrors: AttributeFieldErrors = {};
  if (!name) nextErrors.name = 'Attribute name is required.';
  if (orderRaw && !/^\d+$/.test(orderRaw)) nextErrors.display_order = 'Order must be a whole number (0 or greater).';
  if (Object.keys(nextErrors).length > 0) {
    fieldErrors.value = nextErrors;
    formError.value = nextErrors.name || nextErrors.display_order || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};
  const fallback = isEditing ? 'Failed to update attribute.' : 'Failed to create attribute.';

  try {
    if (isEditing && entity) {
      // Minimal PATCH: send only changed fields.
      const payload: UpdateAttributePayload = {};
      if (name !== entity.name) payload.name = name;
      if (formGroup.value.trim() !== entity.group) payload.group = formGroup.value.trim();
      if (formUnit.value.trim() !== entity.unit) payload.unit = formUnit.value.trim();
      if (formIsFilterable.value !== entity.is_filterable) payload.is_filterable = formIsFilterable.value;
      if (orderRaw && Number(orderRaw) !== entity.display_order) payload.display_order = Number(orderRaw);
      if (Object.keys(payload).length > 0) {
        await attributeService.updateAttribute(entity.id, payload);
      }
      toastSuccess('Attribute updated.');
    } else {
      const payload: CreateAttributePayload = {
        name,
        group: formGroup.value.trim(),
        unit: formUnit.value.trim(),
        is_filterable: formIsFilterable.value
      };
      if (orderRaw) payload.display_order = Number(orderRaw);
      await attributeService.createAttribute(payload);
      toastSuccess('Attribute created.');
    }
    emit('saved');
  } catch (err: unknown) {
    fieldErrors.value = extractFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
    <!-- Create / Edit Attribute Modal -->
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !attribute"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading attribute...</p>
    </div>

    <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Attributes</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Attribute' : 'Create Attribute' }}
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
        <div v-if="formError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div>
          <label for="attribute-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="attribute-name"
            ref="nameInputRef"
            v-model="formName"
            type="text"
            placeholder="e.g. RAM Type"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.name ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            required
            @input="clearFieldError('name')"
          />
          <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.name }}</p>
          <p v-else-if="isEdit && attribute" class="text-[11px] text-muted-foreground mt-1">
            Filter URL key stays <span class="font-mono">attr_{{ attribute.slug }}</span> after a rename.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="attribute-group" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Specification Group
            </label>
            <input
              id="attribute-group"
              v-model="formGroup"
              type="text"
              placeholder="e.g. Memory"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.group ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('group')"
            />
            <p v-if="fieldErrors.group" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.group }}</p>
          </div>
          <div>
            <label for="attribute-unit" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Unit
            </label>
            <input
              id="attribute-unit"
              v-model="formUnit"
              type="text"
              placeholder="e.g. GB, MHz"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.unit ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('unit')"
            />
            <p v-if="fieldErrors.unit" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.unit }}</p>
          </div>
        </div>

        <div>
          <label for="attribute-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Display Order
          </label>
          <input
            id="attribute-order"
            v-model="formDisplayOrder"
            type="number"
            min="0"
            step="1"
            placeholder="1"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.display_order ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="clearFieldError('display_order')"
          />
          <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.display_order }}</p>
          <p v-else class="text-[11px] text-muted-foreground mt-1">Lower numbers appear first in filters and specification tables.</p>
        </div>

        <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
          <div>
            <span class="block text-xs font-bold text-foreground">Storefront Filter</span>
            <span class="block text-[11px] text-muted-foreground">
              Offer this attribute as a filter on category pages. Turn off for specification-only details.
            </span>
          </div>
          <input
            v-model="formIsFilterable"
            type="checkbox"
            class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
            :disabled="isSubmitting"
          />
        </label>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="$emit('close')">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting || !formName.trim()">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Attribute') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
