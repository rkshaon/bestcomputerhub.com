<!-- File: /features/admin/products/components/ProductDiscountSection.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Loader2, Percent } from 'lucide-vue-next';
import { useProductService } from '@/composables/useProductService';
import { toastSuccess, extractErrorMessage } from '@/composables/useToast';
import { formatCurrency } from '@/utils';
import {
  buildDiscountPayload,
  describeDiscountAmount,
  emptyDiscountForm,
  isoToLocalInput,
  type DiscountFormState
} from '@/utils/productDiscount';
import type { Product } from '@/types';

/**
 * Discount of one product, shown in the product edit form to users who can
 * set discounts. It saves on its own (set / remove), separately from the
 * rest of the product form. The regular price is never changed here.
 */
const props = defineProps<{
  product: Product;
}>();

const emit = defineEmits<{ (e: 'changed'): void }>();

const productService = useProductService();

// The product as last returned by the server, so the section stays current
// after a save without reloading the whole form.
const current = ref<Product>(props.product);
const form = ref<DiscountFormState>(emptyDiscountForm());
const errors = ref<Partial<Record<'value' | 'startsAt' | 'endsAt', string>>>({});
const serverError = ref<string | null>(null);
const isSaving = ref(false);

const regularPrice = computed(() => Number(current.value.current_selling_price ?? current.value.price ?? 0));
const hasDiscountSet = computed(() => !!current.value.discount_type);
const blockedReason = computed(() => {
  if (current.value.is_upcoming) return 'An upcoming product cannot have a discount.';
  if (current.value.is_out_of_stock) return 'An out-of-stock product cannot have a discount.';
  return null;
});

const loadForm = () => {
  const p = current.value;
  form.value = p.discount_type
    ? {
        type: p.discount_type,
        value: p.discount_value ? String(Number(p.discount_value)) : '',
        scheduled: !!(p.discount_starts_at && p.discount_ends_at),
        startsAt: isoToLocalInput(p.discount_starts_at),
        endsAt: isoToLocalInput(p.discount_ends_at)
      }
    : emptyDiscountForm();
  errors.value = {};
  serverError.value = null;
};

watch(() => props.product, (p) => { current.value = p; loadForm(); }, { immediate: true });

const status = computed(() => {
  const p = current.value;
  if (!p.discount_type) return 'No discount.';
  const amount = describeDiscountAmount(p.discount_type, p.discount_value);
  if (p.is_on_sale) {
    return `${amount} is live now: customers pay ${formatCurrency(Number(p.effective_price ?? p.price))}.`;
  }
  return `${amount} is set but not applying now (scheduled, ended, or the price would not drop).`;
});

const save = async () => {
  if (isSaving.value) return;
  const { payload, errors: found } = buildDiscountPayload(
    form.value,
    form.value.type === 'FLAT' ? regularPrice.value : undefined
  );
  errors.value = found;
  if (!payload) return;
  isSaving.value = true;
  serverError.value = null;
  try {
    current.value = await productService.setProductDiscount(current.value.id, payload);
    toastSuccess('Discount saved.');
    emit('changed');
  } catch (err) {
    serverError.value = extractErrorMessage(err, 'The discount could not be saved.');
  } finally {
    isSaving.value = false;
  }
};

const remove = async () => {
  if (isSaving.value) return;
  isSaving.value = true;
  serverError.value = null;
  try {
    current.value = await productService.removeProductDiscount(current.value.id);
    loadForm();
    toastSuccess('Discount removed.');
    emit('changed');
  } catch (err) {
    serverError.value = extractErrorMessage(err, 'The discount could not be removed.');
  } finally {
    isSaving.value = false;
  }
};

const inputClass = 'w-full h-9 px-2.5 text-xs font-semibold bg-muted/50 border border-input rounded-lg text-foreground outline-none focus:ring-2 focus:ring-primary/30';
</script>

<template>
  <section class="space-y-3 p-3.5 bg-muted/20 border border-border rounded-xl" aria-labelledby="product-discount-heading">
    <div class="flex items-center gap-2">
      <Percent class="w-3.5 h-3.5 text-muted-foreground" />
      <h3 id="product-discount-heading" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Discount</h3>
    </div>

    <p class="text-xs text-muted-foreground" data-testid="discount-status">{{ status }}</p>
    <p v-if="blockedReason" class="text-xs font-medium text-amber-600 dark:text-amber-400">{{ blockedReason }}</p>

    <fieldset v-else class="space-y-3" :disabled="isSaving">
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <label for="discount-type" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Type</label>
          <select id="discount-type" v-model="form.type" :class="inputClass">
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat amount (Tk)</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <label for="discount-value" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {{ form.type === 'PERCENTAGE' ? 'Percent off' : 'Amount off' }}
          </label>
          <input id="discount-value" v-model="form.value" type="number" min="0" step="0.01" inputmode="decimal" :class="inputClass" />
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
          <label for="discount-starts" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Starts</label>
          <input id="discount-starts" v-model="form.startsAt" type="datetime-local" :class="inputClass" />
          <p v-if="errors.startsAt" class="text-[11px] text-destructive" role="alert">{{ errors.startsAt }}</p>
        </div>
        <div class="space-y-1.5">
          <label for="discount-ends" class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Ends</label>
          <input id="discount-ends" v-model="form.endsAt" type="datetime-local" :class="inputClass" />
          <p v-if="errors.endsAt" class="text-[11px] text-destructive" role="alert">{{ errors.endsAt }}</p>
        </div>
      </div>

      <p v-if="serverError" class="text-xs font-medium text-destructive" role="alert">{{ serverError }}</p>

      <div class="flex items-center justify-between gap-3">
        <button
          v-if="hasDiscountSet"
          type="button"
          class="h-9 px-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer disabled:opacity-60"
          @click="remove"
        >
          Remove discount
        </button>
        <span v-else />
        <button
          type="button"
          class="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer disabled:opacity-60"
          @click="save"
        >
          <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
          {{ hasDiscountSet ? 'Update discount' : 'Set discount' }}
        </button>
      </div>
      <p class="text-[11px] text-muted-foreground">Times use your browser's time zone. The regular price is not changed.</p>
    </fieldset>
  </section>
</template>
