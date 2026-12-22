<!-- File: /features/admin/suppliers/components/SupplierFormModal.vue -->
<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { AlertCircle, Loader2, X } from 'lucide-vue-next';
import { useSupplierService } from '@/composables/useSupplierService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import type { Supplier, SupplierPayload, UpdateSupplierPayload, SupplierPaymentType, SupplierCreditDays } from '@/types/supplier';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

const PERM_ADD = ['supplier_api.add_supplier', 'add_supplier'];
const PERM_CHANGE = ['supplier_api.change_supplier', 'change_supplier'];
const CREDIT_DAYS_OPTIONS: SupplierCreditDays[] = [15, 30, 45];

interface SupplierFieldErrors {
  name?: string;
  payment_type?: string;
  credit_days?: string;
  email?: string;
}

const props = defineProps<{
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  supplier: Supplier | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const extractFieldErrors = (err: unknown): SupplierFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};
  const source = payload.errors && typeof payload.errors === 'object' ? (payload.errors as Record<string, unknown>) : (payload as Record<string, unknown>);
  const parsed: SupplierFieldErrors = {};
  const keys: Array<keyof SupplierFieldErrors> = ['name', 'payment_type', 'credit_days', 'email'];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) parsed[key] = val[0].trim();
    else if (typeof val === 'string' && val.trim()) parsed[key] = val.trim();
  }
  return parsed;
};

const supplierService = useSupplierService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const formName = ref('');
const formContactPerson = ref('');
const formPhone = ref('');
const formEmail = ref('');
const formAddress = ref('');
const formNotes = ref('');
const formPaymentType = ref<SupplierPaymentType>('cod');
const formCreditDays = ref<SupplierCreditDays | ''>('');
const formError = ref<string | null>(null);
const fieldErrors = ref<SupplierFieldErrors>({});
const isSubmitting = ref(false);
const nameInputRef = ref<HTMLInputElement | null>(null);

const resetForm = (entity?: Supplier | null) => {
  formName.value = entity?.name ?? '';
  formContactPerson.value = entity?.contact_person ?? '';
  formPhone.value = entity?.phone ?? '';
  formEmail.value = entity?.email ?? '';
  formAddress.value = entity?.address ?? '';
  formNotes.value = entity?.notes ?? '';
  formPaymentType.value = entity?.payment_type ?? 'cod';
  formCreditDays.value = entity?.credit_days ?? '';
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof SupplierFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  formError.value = null;
};

watch(formPaymentType, (type) => {
  if (type !== 'credit') formCreditDays.value = '';
});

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
  [() => props.isEdit, () => props.supplier],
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
  const entity = isEditing ? props.supplier : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${isEditing ? 'change' : 'add'} supplier permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No supplier selected for editing.';
    return;
  }

  const name = formName.value.trim();
  const nextErrors: SupplierFieldErrors = {};
  if (!name) nextErrors.name = 'Supplier name is required.';
  if (formPaymentType.value === 'credit' && !formCreditDays.value) nextErrors.credit_days = 'Credit days is required for Credit payment terms.';
  if (Object.keys(nextErrors).length > 0) {
    fieldErrors.value = nextErrors;
    formError.value = nextErrors.name || nextErrors.credit_days || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};
  const fallback = isEditing ? 'Failed to update supplier.' : 'Failed to create supplier.';

  try {
    const payload: SupplierPayload = {
      name,
      contact_person: formContactPerson.value.trim(),
      phone: formPhone.value.trim(),
      email: formEmail.value.trim(),
      address: formAddress.value.trim(),
      notes: formNotes.value.trim(),
      payment_type: formPaymentType.value,
      credit_days: formPaymentType.value === 'credit' ? (formCreditDays.value as SupplierCreditDays) : null
    };
    if (isEditing && entity) {
      const changed: UpdateSupplierPayload = {};
      if (payload.name !== entity.name) changed.name = payload.name;
      if (payload.contact_person !== (entity.contact_person ?? '')) changed.contact_person = payload.contact_person;
      if (payload.phone !== (entity.phone ?? '')) changed.phone = payload.phone;
      if (payload.email !== (entity.email ?? '')) changed.email = payload.email;
      if (payload.address !== (entity.address ?? '')) changed.address = payload.address;
      if (payload.notes !== (entity.notes ?? '')) changed.notes = payload.notes;
      if (payload.payment_type !== entity.payment_type) changed.payment_type = payload.payment_type;
      if (payload.credit_days !== entity.credit_days) changed.credit_days = payload.credit_days;
      if (Object.keys(changed).length > 0) {
        await supplierService.updateSupplier(entity.id, changed);
      }
      toastSuccess('Supplier updated.');
    } else {
      await supplierService.createSupplier(payload);
      toastSuccess('Supplier created.');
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
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !supplier"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading supplier...</p>
    </div>

    <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Supplier' : 'Create Supplier' }}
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

        <div>
          <label for="supplier-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="supplier-name"
            ref="nameInputRef"
            v-model="formName"
            type="text"
            placeholder="e.g. Tech Distribution Ltd."
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.name ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            required
            @input="clearFieldError('name')"
          />
          <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.name }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="supplier-contact" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Contact Person
            </label>
            <input
              id="supplier-contact"
              v-model="formContactPerson"
              type="text"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
          <div>
            <label for="supplier-phone" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Phone
            </label>
            <input
              id="supplier-phone"
              v-model="formPhone"
              type="text"
              class="w-full h-10 px-3.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
              :disabled="isSubmitting"
            />
          </div>
        </div>

        <div>
          <label for="supplier-email" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Email
          </label>
          <input
            id="supplier-email"
            v-model="formEmail"
            type="email"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.email ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="clearFieldError('email')"
          />
          <p v-if="fieldErrors.email" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.email }}</p>
        </div>

        <div>
          <label for="supplier-address" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Address
          </label>
          <textarea
            id="supplier-address"
            v-model="formAddress"
            rows="2"
            class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
            :disabled="isSubmitting"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="supplier-payment-type" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Payment Terms <span class="text-destructive">*</span>
            </label>
            <select
              id="supplier-payment-type"
              v-model="formPaymentType"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
                fieldErrors.payment_type ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @change="clearFieldError('payment_type')"
            >
              <option value="cod">Cash on Delivery</option>
              <option value="credit">Credit</option>
              <option value="prepaid">Prepaid</option>
            </select>
            <p v-if="fieldErrors.payment_type" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.payment_type }}</p>
          </div>
          <div v-if="formPaymentType === 'credit'">
            <label for="supplier-credit-days" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Credit Days <span class="text-destructive">*</span>
            </label>
            <select
              id="supplier-credit-days"
              v-model="formCreditDays"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
                fieldErrors.credit_days ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @change="clearFieldError('credit_days')"
            >
              <option value="" disabled>Select...</option>
              <option v-for="days in CREDIT_DAYS_OPTIONS" :key="days" :value="days">{{ days }} days</option>
            </select>
            <p v-if="fieldErrors.credit_days" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.credit_days }}</p>
          </div>
        </div>

        <div>
          <label for="supplier-notes" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Notes
          </label>
          <textarea
            id="supplier-notes"
            v-model="formNotes"
            rows="2"
            class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
            :disabled="isSubmitting"
          />
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="$emit('close')">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting || !formName.trim()">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Supplier') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
