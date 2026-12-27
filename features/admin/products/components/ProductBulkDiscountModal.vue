<!-- File: /features/admin/products/components/ProductBulkDiscountModal.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Check, Loader2, ArrowLeft } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import {
  buildDiscountPayload,
  describeBlockedItem,
  describeBulkRemovePreview,
  describeBulkSetPreview,
  emptyDiscountForm,
  type DiscountFormState
} from '@/utils/productDiscount';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type {
  ProductBulkDiscountBlockedItem,
  ProductBulkDiscountRemoveResult,
  ProductBulkDiscountResult,
  ProductDiscountPayload
} from '@/types';

/**
 * "Set discount" / "Remove discount" dialog of /admin/products. Set: step 1
 * is the discount form, step 2 the server's dry-run preview. Remove: the
 * preview is the only step. Nothing is written until Apply. Display only:
 * the page calls the API and owns the selection.
 */
const props = defineProps<{
  isOpen: boolean;
  mode: 'set' | 'remove';
  selectedCount: number;
  setPreview: ProductBulkDiscountResult | null;
  removePreview: ProductBulkDiscountRemoveResult | null;
  /** Products the server refused when applying (all-or-nothing). */
  blocked: ProductBulkDiscountBlockedItem[];
  isPreviewing: boolean;
  isApplying: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'preview', payload: ProductDiscountPayload): void;
  (e: 'back'): void;
  (e: 'apply'): void;
}>();

const form = ref<DiscountFormState>(emptyDiscountForm());
const errors = ref<Partial<Record<'value' | 'startsAt' | 'endsAt', string>>>({});

watch(() => props.isOpen, (open) => {
  if (open) {
    form.value = emptyDiscountForm();
    errors.value = {};
  }
});

const preview = computed(() => (props.mode === 'set' ? props.setPreview : props.removePreview));
const showPreview = computed(() => props.mode === 'remove' || preview.value !== null);
const blockedItems = computed<ProductBulkDiscountBlockedItem[]>(() =>
  props.blocked.length ? props.blocked : (props.setPreview?.blocked ?? [])
);
const previewText = computed(() => {
  if (props.mode === 'set' && props.setPreview) return describeBulkSetPreview(props.setPreview);
  if (props.mode === 'remove' && props.removePreview) return describeBulkRemovePreview(props.removePreview);
  return '';
});
const sampleNames = computed(() => (preview.value?.to_change ?? []).slice(0, 8));
const moreCount = computed(() => Math.max(0, (preview.value?.to_change.length ?? 0) - sampleNames.value.length));
const cannotApply = computed(() =>
  !preview.value || preview.value.to_change.length === 0 || blockedItems.value.length > 0
);

const submit = () => {
  if (props.isPreviewing) return;
  const { payload, errors: found } = buildDiscountPayload(form.value);
  errors.value = found;
  if (payload) emit('preview', payload);
};

const inputClass = 'w-full h-9 px-2.5 text-xs font-semibold bg-muted/50 border border-input rounded-lg text-foreground outline-none focus:ring-2 focus:ring-primary/30';
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="mode === 'set' ? 'Set discount' : 'Remove discount'"
    :subtitle="`${selectedCount} selected ${selectedCount === 1 ? 'product' : 'products'}`"
    max-width="max-w-md"
    @close="emit('close')"
  >
    <div class="p-5 space-y-4">
      <p v-if="error" class="text-xs font-medium text-destructive" role="alert">{{ error }}</p>

      <template v-if="!showPreview">
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <label for="bulk-discount-type" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Type</label>
            <select id="bulk-discount-type" v-model="form.type" :class="inputClass">
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FLAT">Flat amount (Tk)</option>
            </select>
          </div>
          <div class="space-y-1.5">
            <label for="bulk-discount-value" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {{ form.type === 'PERCENTAGE' ? 'Percent off' : 'Amount off' }}
            </label>
            <input id="bulk-discount-value" v-model="form.value" type="number" min="0" step="0.01" inputmode="decimal" :class="inputClass" @keydown.enter.prevent="submit" />
            <p v-if="errors.value" class="text-[11px] text-destructive" role="alert">{{ errors.value }}</p>
          </div>
        </div>

        <div class="flex items-center gap-4 text-xs font-semibold">
          <label class="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="radio" :value="false" v-model="form.scheduled" /> Permanent
          </label>
          <label class="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="radio" :value="true" v-model="form.scheduled" /> Scheduled
          </label>
        </div>

        <div v-if="form.scheduled" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <label for="bulk-discount-starts" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Starts</label>
            <input id="bulk-discount-starts" v-model="form.startsAt" type="datetime-local" :class="inputClass" />
            <p v-if="errors.startsAt" class="text-[11px] text-destructive" role="alert">{{ errors.startsAt }}</p>
          </div>
          <div class="space-y-1.5">
            <label for="bulk-discount-ends" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Ends</label>
            <input id="bulk-discount-ends" v-model="form.endsAt" type="datetime-local" :class="inputClass" />
            <p v-if="errors.endsAt" class="text-[11px] text-destructive" role="alert">{{ errors.endsAt }}</p>
          </div>
        </div>
        <p class="text-[11px] text-muted-foreground">Times use your browser's time zone. Upcoming and out-of-stock products cannot have a discount.</p>

        <div class="flex justify-end">
          <button
            type="button"
            class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isPreviewing"
            @click="submit"
          >
            <Loader2 v-if="isPreviewing" class="w-3.5 h-3.5 animate-spin" />
            Preview
          </button>
        </div>
      </template>

      <template v-else>
        <div v-if="mode === 'remove' && !removePreview" class="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 class="w-3.5 h-3.5 animate-spin" /> Checking the selection…
        </div>
        <p v-else class="text-sm font-medium text-foreground">{{ previewText }}</p>

        <ul v-if="blockedItems.length" class="text-xs space-y-1 max-h-40 overflow-y-auto" aria-label="Blocked products">
          <li v-for="item in blockedItems" :key="item.id" class="text-destructive">
            <span class="font-semibold">{{ decodeHtmlEntities(item.name) }}</span>: {{ describeBlockedItem(item) }}
          </li>
        </ul>
        <ul v-else-if="sampleNames.length" class="text-xs text-muted-foreground space-y-1 max-h-40 overflow-y-auto">
          <li v-for="item in sampleNames" :key="item.id" class="truncate">{{ decodeHtmlEntities(item.name) }}</li>
          <li v-if="moreCount > 0" class="italic">and {{ moreCount }} more</li>
        </ul>

        <div class="flex items-center justify-between gap-3 pt-1">
          <button
            v-if="mode === 'set'"
            type="button"
            class="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer"
            :disabled="isApplying"
            @click="emit('back')"
          >
            <ArrowLeft class="w-3.5 h-3.5" /> Back
          </button>
          <span v-else />
          <button
            type="button"
            class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="isApplying || cannotApply"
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
