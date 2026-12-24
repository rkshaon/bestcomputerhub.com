<!-- File: /features/admin/products/components/ProductBulkWarrantyModal.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { Check, Loader2, ArrowLeft } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import { MAX_WARRANTY_LENGTH, describeBulkWarrantyPreview } from '@/utils/productBulkWarranty';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { ProductBulkWarrantyResult } from '@/types';

/**
 * "Change warranty" dialog of /admin/products. Step 1: type the warranty
 * text (or clear it); the page then asks the server for a dry-run preview.
 * Step 2: the preview is shown and nothing is written until the admin
 * confirms. Display only: the page calls the API and owns the selection.
 */
const props = defineProps<{
  isOpen: boolean;
  selectedCount: number;
  /** Dry-run result for the chosen text; null while typing. */
  preview: ProductBulkWarrantyResult | null;
  isPreviewing: boolean;
  isApplying: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'preview', warranty: string): void;
  (e: 'back'): void;
  (e: 'apply'): void;
}>();

const draft = ref('');
const inputRef = ref<HTMLInputElement | null>(null);
const applyButtonRef = ref<HTMLButtonElement | null>(null);
const backButtonRef = ref<HTMLButtonElement | null>(null);
// The control that opened the dialog, so focus can go back to it on close.
let opener: HTMLElement | null = null;

const showPreview = computed(() => props.preview !== null);
const nothingToChange = computed(() => !!props.preview && props.preview.to_change.length === 0);
const previewText = computed(() => (props.preview ? describeBulkWarrantyPreview(props.preview) : ''));
const sampleNames = computed(() => (props.preview?.to_change ?? []).slice(0, 8));
const moreCount = computed(() => Math.max(0, (props.preview?.to_change.length ?? 0) - sampleNames.value.length));

watch(() => props.isOpen, async (open) => {
  if (open) {
    opener = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    draft.value = '';
    await nextTick();
    inputRef.value?.focus();
  } else {
    const target = opener;
    opener = null;
    await nextTick();
    if (target && target.isConnected) target.focus();
  }
});

// Step 1 focuses the input; step 2 focuses Apply, or Back when there is
// nothing to apply.
watch(showPreview, async () => {
  if (!props.isOpen) return;
  await nextTick();
  if (showPreview.value) {
    (nothingToChange.value ? backButtonRef.value : applyButtonRef.value)?.focus();
  } else {
    inputRef.value?.focus();
  }
});

const submit = () => {
  if (props.isPreviewing) return;
  const value = draft.value.trim();
  if (!value) return;
  emit('preview', value);
};

// An empty string is the server's way of clearing the warranty.
const clearWarranty = () => {
  if (props.isPreviewing) return;
  emit('preview', '');
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    title="Change warranty"
    :subtitle="`${selectedCount} selected ${selectedCount === 1 ? 'product' : 'products'}`"
    max-width="max-w-md"
    @close="emit('close')"
  >
    <div class="p-5 space-y-4">
      <p v-if="error" class="text-xs font-medium text-destructive" role="alert">{{ error }}</p>

      <template v-if="!showPreview">
        <div class="space-y-1.5">
          <label for="bulk-warranty-input" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Warranty</label>
          <input
            id="bulk-warranty-input"
            ref="inputRef"
            v-model="draft"
            type="text"
            :maxlength="MAX_WARRANTY_LENGTH"
            placeholder="e.g. 1 Year"
            class="w-full h-9 px-2.5 text-xs font-semibold bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
            @keydown.enter.prevent="submit"
          />
        </div>

        <div class="flex items-center justify-between gap-3">
          <button
            type="button"
            class="h-9 px-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isPreviewing"
            @click="clearWarranty"
          >
            Clear warranty
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isPreviewing || !draft.trim()"
            @click="submit"
          >
            <Loader2 v-if="isPreviewing" class="w-3.5 h-3.5 animate-spin" />
            Preview
          </button>
        </div>
      </template>

      <template v-else>
        <p class="text-sm font-medium text-foreground">{{ previewText }}</p>
        <ul v-if="sampleNames.length" class="text-xs text-muted-foreground space-y-1 max-h-40 overflow-y-auto">
          <li v-for="item in sampleNames" :key="item.id" class="truncate">
            {{ decodeHtmlEntities(item.name) }}
            <span class="text-muted-foreground/70">
              ({{ item.current_warranty ? decodeHtmlEntities(item.current_warranty) : 'no warranty' }} →
              {{ preview?.warranty ? decodeHtmlEntities(preview.warranty) : 'no warranty' }})
            </span>
          </li>
          <li v-if="moreCount > 0" class="italic">and {{ moreCount }} more</li>
        </ul>

        <div class="flex items-center justify-between gap-3 pt-1">
          <button
            ref="backButtonRef"
            type="button"
            class="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer"
            :disabled="isApplying"
            @click="emit('back')"
          >
            <ArrowLeft class="w-3.5 h-3.5" /> Back
          </button>
          <button
            ref="applyButtonRef"
            type="button"
            class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isApplying || nothingToChange"
            @click="emit('apply')"
          >
            <Loader2 v-if="isApplying" class="w-3.5 h-3.5 animate-spin" />
            <Check v-else class="w-3.5 h-3.5" />
            Apply
          </button>
        </div>
      </template>
    </div>
  </UiAdminModal>
</template>
