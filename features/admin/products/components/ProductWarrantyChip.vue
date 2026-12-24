<!-- File: /features/admin/products/components/ProductWarrantyChip.vue -->
<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { Edit2, Check, X, Loader2 } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';

/**
 * Warranty chip of the storefront product page ("Warranty: 1 Year").
 * Visitors see it only when the product has a warranty; authorized editors
 * always see it and edit the short text inline (Enter saves, Escape
 * cancels). Display only: the page sends the PATCH.
 */
const props = defineProps<{
  warranty: string;
  editable: boolean;
  saving: boolean;
}>();

const emit = defineEmits<{
  (e: 'save', value: string): void;
}>();

const MAX_LENGTH = 100;
const isEditing = ref(false);
const draft = ref('');
const inputRef = ref<HTMLInputElement | null>(null);

const startEditing = async () => {
  if (!props.editable || props.saving) return;
  draft.value = props.warranty;
  isEditing.value = true;
  await nextTick();
  inputRef.value?.focus();
};

const cancel = () => {
  isEditing.value = false;
};

const save = () => {
  if (props.saving) return;
  const value = draft.value.trim();
  isEditing.value = false;
  if (value !== props.warranty.trim()) emit('save', value);
};
</script>

<template>
  <div
    v-if="warranty || editable"
    class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs"
  >
    <span class="text-muted-foreground font-medium">Warranty:</span>

    <template v-if="isEditing">
      <input
        ref="inputRef"
        v-model="draft"
        type="text"
        :maxlength="MAX_LENGTH"
        placeholder="e.g. 1 Year"
        aria-label="Warranty"
        class="h-5 w-32 px-1.5 bg-background border border-input rounded text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20"
        @keydown.enter.prevent="save"
        @keydown.esc.prevent="cancel"
      />
      <button type="button" class="p-0.5 rounded hover:bg-muted text-primary cursor-pointer" title="Save warranty" @click="save">
        <Check class="w-3.5 h-3.5" />
      </button>
      <button type="button" class="p-0.5 rounded hover:bg-muted text-muted-foreground cursor-pointer" title="Cancel" @click="cancel">
        <X class="w-3.5 h-3.5" />
      </button>
    </template>

    <template v-else>
      <Loader2 v-if="saving" class="w-3 h-3 animate-spin text-muted-foreground" />
      <span v-if="warranty" class="font-semibold text-foreground">{{ decodeHtmlEntities(warranty) }}</span>
      <span v-else class="font-semibold text-muted-foreground/60">Add warranty</span>
      <button
        v-if="editable"
        type="button"
        class="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
        title="Edit warranty"
        :disabled="saving"
        @click="startEditing"
      >
        <Edit2 class="w-3 h-3" />
      </button>
    </template>
  </div>
</template>
