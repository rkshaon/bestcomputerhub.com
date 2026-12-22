<!-- File: /features/admin/purchases/components/PurchaseFormModal.vue -->
<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { AlertCircle, Loader2, X, Plus, Trash2 } from 'lucide-vue-next';
import { usePurchaseService } from '@/composables/usePurchaseService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import type { ProductVariant } from '@/types/productVariant';
import type { Purchase, PurchasePayload, PurchaseItemPayload, PurchaseAccountSummary } from '@/types/purchase';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import PurchaseSupplierPicker from './PurchaseSupplierPicker.vue';
import PurchaseVariantPicker from './PurchaseVariantPicker.vue';
import ChartOfAccountPicker from '@/features/admin/chart-of-accounts/components/ChartOfAccountPicker.vue';

const PERM_ADD = ['purchase_api.add_purchase', 'add_purchase'];
const PERM_CHANGE = ['purchase_api.change_purchase', 'change_purchase'];

interface ItemRow {
  key: number;
  variantId: string;
  variantLabel: ProductVariant | null;
  quantity: string;
  unitCost: string;
  error: string | null;
}

let rowKeySeq = 0;
const makeEmptyRow = (): ItemRow => ({ key: rowKeySeq++, variantId: '', variantLabel: null, quantity: '1', unitCost: '', error: null });

const props = defineProps<{
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  purchase: Purchase | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const today = () => new Date().toISOString().slice(0, 10);

const purchaseService = usePurchaseService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const formSupplierId = ref('');
const formSupplierLabel = ref<{ id: number; name: string } | null>(null);
const formAccountId = ref('');
const formAccountLabel = ref<PurchaseAccountSummary | null>(null);
const formDate = ref(today());
const formInvoiceNumber = ref('');
const formDiscount = ref('0');
const formTax = ref('0');
const formNotes = ref('');
const items = ref<ItemRow[]>([makeEmptyRow()]);
const formError = ref<string | null>(null);
const isSubmitting = ref(false);
const dateInputRef = ref<HTMLInputElement | null>(null);

const subtotalPreview = computed(() => {
  let subtotal = 0;
  for (const row of items.value) {
    const qty = parseFloat(row.quantity);
    const cost = parseFloat(row.unitCost);
    if (Number.isFinite(qty) && Number.isFinite(cost)) subtotal += qty * cost;
  }
  return Math.round(subtotal * 100) / 100;
});

const totalPreview = computed(() => {
  const discount = parseFloat(formDiscount.value) || 0;
  const tax = parseFloat(formTax.value) || 0;
  return Math.round((subtotalPreview.value - discount + tax) * 100) / 100;
});

const resetForm = (entity?: Purchase | null) => {
  formError.value = null;
  if (entity) {
    formSupplierId.value = String(entity.supplier.id);
    formSupplierLabel.value = { id: entity.supplier.id, name: entity.supplier.name };
    formAccountId.value = entity.account ? String(entity.account.id) : '';
    formAccountLabel.value = entity.account;
    formDate.value = entity.purchase_date;
    formInvoiceNumber.value = entity.invoice_number ?? '';
    formDiscount.value = String(Number(entity.discount_amount));
    formTax.value = String(Number(entity.tax_amount));
    formNotes.value = entity.notes ?? '';
    items.value = entity.items.map((item) => ({
      key: rowKeySeq++,
      variantId: String(item.product_variant.id),
      variantLabel: item.product_variant,
      quantity: String(item.quantity),
      unitCost: String(Number(item.unit_cost)),
      error: null
    }));
    if (items.value.length === 0) items.value = [makeEmptyRow()];
  } else {
    formSupplierId.value = '';
    formSupplierLabel.value = null;
    formAccountId.value = '';
    formAccountLabel.value = null;
    formDate.value = today();
    formInvoiceNumber.value = '';
    formDiscount.value = '0';
    formTax.value = '0';
    formNotes.value = '';
    items.value = [makeEmptyRow()];
  }
};

const addItem = () => {
  items.value.push(makeEmptyRow());
};

const removeItem = (key: number) => {
  if (items.value.length <= 1) return;
  items.value = items.value.filter((row) => row.key !== key);
};

const onVariantSelected = (row: ItemRow, variant: ProductVariant) => {
  row.variantLabel = variant;
};

watch(
  () => props.isCreate,
  async (isOpen) => {
    if (!isOpen) return;
    resetForm();
    await nextTick();
    dateInputRef.value?.focus();
  },
  { immediate: true }
);

watch(
  [() => props.isEdit, () => props.purchase],
  async ([isEdit, entity]) => {
    if (!isEdit || !entity) return;
    resetForm(entity);
  },
  { immediate: true }
);

const handleSubmit = async () => {
  const isEditing = props.isEdit;
  const entity = isEditing ? props.purchase : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${isEditing ? 'change' : 'add'} purchase permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No purchase selected for editing.';
    return;
  }
  if (!formSupplierId.value) {
    formError.value = 'A supplier is required.';
    return;
  }

  items.value.forEach((row) => (row.error = null));
  let hasRowError = false;
  for (const row of items.value) {
    if (!row.variantId) {
      row.error = 'A product variant is required.';
      hasRowError = true;
    } else if (!(parseFloat(row.quantity) > 0)) {
      row.error = 'Quantity must be greater than zero.';
      hasRowError = true;
    } else if (!(parseFloat(row.unitCost) >= 0)) {
      row.error = 'Unit cost must be zero or greater.';
      hasRowError = true;
    }
  }
  if (hasRowError) {
    formError.value = 'Please correct the highlighted items.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  const fallback = isEditing ? 'Failed to update purchase.' : 'Failed to create purchase.';

  const itemPayloads: PurchaseItemPayload[] = items.value.map((row) => ({
    product_variant_id: Number(row.variantId),
    quantity: parseFloat(row.quantity),
    unit_cost: parseFloat(row.unitCost)
  }));

  const payload: PurchasePayload = {
    supplier: Number(formSupplierId.value),
    account_id: formAccountId.value ? Number(formAccountId.value) : null,
    purchase_date: formDate.value,
    invoice_number: formInvoiceNumber.value.trim() || undefined,
    discount_amount: parseFloat(formDiscount.value) || 0,
    tax_amount: parseFloat(formTax.value) || 0,
    notes: formNotes.value.trim() || undefined,
    items: itemPayloads
  };

  try {
    if (isEditing && entity) {
      await purchaseService.updatePurchase(entity.id, payload);
      toastSuccess('Purchase updated.');
    } else {
      await purchaseService.createPurchase(payload);
      toastSuccess('Purchase created as a draft.');
    }
    emit('saved');
  } catch (err: unknown) {
    formError.value = handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-2xl"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !purchase"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading purchase...</p>
    </div>

    <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Purchase' : 'New Purchase' }}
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

      <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
        <div v-if="formError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Supplier <span class="text-destructive">*</span>
            </label>
            <PurchaseSupplierPicker v-model="formSupplierId" :label="formSupplierLabel" />
          </div>
          <div>
            <label for="purchase-date" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Date <span class="text-destructive">*</span>
            </label>
            <input
              id="purchase-date"
              ref="dateInputRef"
              v-model="formDate"
              type="date"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
              required
            />
          </div>
          <div>
            <label for="purchase-invoice" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Invoice Number
            </label>
            <input
              id="purchase-invoice"
              v-model="formInvoiceNumber"
              type="text"
              placeholder="Auto-generated if left blank"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Funding Account
            </label>
            <ChartOfAccountPicker v-model="formAccountId" :label="formAccountLabel" placeholder="Can be set later, at confirm" />
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Items <span class="text-destructive">*</span>
            </label>
            <UiButton type="button" variant="outline" class="rounded-lg h-7 px-2.5 gap-1 text-[11px] font-bold" :disabled="isSubmitting" @click="addItem">
              <Plus class="w-3 h-3" /> Add Item
            </UiButton>
          </div>

          <div class="space-y-2">
            <div
              v-for="row in items"
              :key="row.key"
              class="p-2.5 bg-muted/30 border border-border rounded-xl space-y-1.5"
            >
              <div class="flex items-center gap-2">
                <div class="flex-1 min-w-0">
                  <PurchaseVariantPicker v-model="row.variantId" :label="row.variantLabel" @select="(v) => onVariantSelected(row, v)" />
                </div>
                <input
                  v-model="row.quantity"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Qty"
                  aria-label="Quantity"
                  class="w-20 h-10 px-2.5 bg-background border border-input rounded-lg text-xs font-mono font-bold text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all shrink-0"
                  :disabled="isSubmitting"
                />
                <input
                  v-model="row.unitCost"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Unit cost"
                  aria-label="Unit cost"
                  class="w-28 h-10 px-2.5 bg-background border border-input rounded-lg text-xs font-mono font-bold text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all shrink-0"
                  :disabled="isSubmitting"
                />
                <button
                  type="button"
                  class="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-30 disabled:pointer-events-none"
                  title="Remove item"
                  aria-label="Remove item"
                  :disabled="items.length <= 1 || isSubmitting"
                  @click="removeItem(row.key)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
              <p v-if="row.error" class="text-[11px] font-medium text-destructive">{{ row.error }}</p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="purchase-discount" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Discount
            </label>
            <input
              id="purchase-discount"
              v-model="formDiscount"
              type="number"
              min="0"
              step="0.01"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-mono font-bold text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
          <div>
            <label for="purchase-tax" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Tax
            </label>
            <input
              id="purchase-tax"
              v-model="formTax"
              type="number"
              min="0"
              step="0.01"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-mono font-bold text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
        </div>

        <div>
          <label for="purchase-notes" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Notes
          </label>
          <textarea
            id="purchase-notes"
            v-model="formNotes"
            rows="2"
            class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
            :disabled="isSubmitting"
          />
        </div>

        <div :class="cn('flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold bg-muted/40 text-foreground')">
          <span>Subtotal (preview): {{ subtotalPreview.toFixed(2) }}</span>
          <span>Total (preview): {{ totalPreview.toFixed(2) }}</span>
        </div>
        <p class="text-[11px] text-muted-foreground -mt-2">
          Preview only — the backend computes and stores the authoritative subtotal/total from the saved items.
        </p>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="$emit('close')">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Draft') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
