<!-- File: /features/admin/chart-of-accounts/components/ChartOfAccountFormModal.vue -->
<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { AlertCircle, Loader2, X } from 'lucide-vue-next';
import { useChartOfAccountService } from '@/composables/useChartOfAccountService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import { ACCOUNT_TYPES } from '@/types/chartOfAccount';
import type { AccountType, ChartOfAccount, ChartOfAccountPayload, UpdateChartOfAccountPayload } from '@/types/chartOfAccount';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import AccountParentPicker from './AccountParentPicker.vue';

const PERM_ADD = ['account_api.add_chartofaccount', 'add_chartofaccount'];
const PERM_CHANGE = ['account_api.change_chartofaccount', 'change_chartofaccount'];

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  ASSET: 'Asset',
  LIABILITY: 'Liability',
  EQUITY: 'Equity',
  REVENUE: 'Revenue',
  EXPENSE: 'Expense'
};

interface AccountFieldErrors {
  name?: string;
  account_type?: string;
  parent?: string;
}

const props = defineProps<{
  isOpen: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isResolving: boolean;
  account: ChartOfAccount | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const extractFieldErrors = (err: unknown): AccountFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};
  const source = payload.errors && typeof payload.errors === 'object' ? (payload.errors as Record<string, unknown>) : (payload as Record<string, unknown>);
  const parsed: AccountFieldErrors = {};
  const keys: Array<keyof AccountFieldErrors> = ['name', 'account_type', 'parent'];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) parsed[key] = val[0].trim();
    else if (typeof val === 'string' && val.trim()) parsed[key] = val.trim();
  }
  return parsed;
};

const accountService = useChartOfAccountService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const formName = ref('');
const formDescription = ref('');
const formAccountType = ref<AccountType>('ASSET');
const formParentId = ref<string>('');
const formIsActive = ref(true);
const formError = ref<string | null>(null);
const fieldErrors = ref<AccountFieldErrors>({});
const isSubmitting = ref(false);
const nameInputRef = ref<HTMLInputElement | null>(null);

const resetForm = (entity?: ChartOfAccount | null) => {
  formName.value = entity?.name ?? '';
  formDescription.value = entity?.description ?? '';
  formAccountType.value = entity?.account_type ?? 'ASSET';
  formParentId.value = '';
  formIsActive.value = entity?.is_active ?? true;
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof AccountFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  formError.value = null;
};

// A new account type invalidates a parent chosen under the previous type.
watch(formAccountType, () => {
  if (props.isCreate) formParentId.value = '';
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
  [() => props.isEdit, () => props.account],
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
  const entity = isEditing ? props.account : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${isEditing ? 'change' : 'add'} account permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No account selected for editing.';
    return;
  }

  const name = formName.value.trim();
  const nextErrors: AccountFieldErrors = {};
  if (!name) nextErrors.name = 'Account name is required.';
  if (Object.keys(nextErrors).length > 0) {
    fieldErrors.value = nextErrors;
    formError.value = nextErrors.name || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};
  const fallback = isEditing ? 'Failed to update account.' : 'Failed to create account.';

  try {
    if (isEditing && entity) {
      const changed: UpdateChartOfAccountPayload = {};
      if (name !== entity.name) changed.name = name;
      if (formDescription.value.trim() !== (entity.description ?? '')) changed.description = formDescription.value.trim();
      if (formIsActive.value !== entity.is_active) changed.is_active = formIsActive.value;
      if (Object.keys(changed).length > 0) {
        await accountService.updateAccount(entity.id, changed);
      }
      toastSuccess('Account updated.');
    } else {
      const payload: ChartOfAccountPayload = {
        name,
        account_type: formAccountType.value,
        description: formDescription.value.trim(),
        parent: formParentId.value ? Number(formParentId.value) : null,
        is_active: formIsActive.value
      };
      await accountService.createAccount(payload);
      toastSuccess('Account created.');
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
      v-if="isEdit && isResolving && !account"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading account...</p>
    </div>

    <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Accounting</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Account' : 'Create Account' }}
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

        <div v-if="isEdit" class="p-3 bg-muted/40 border border-border rounded-xl text-xs text-muted-foreground">
          <span class="font-mono font-bold text-foreground">{{ account?.code }}</span> &middot;
          {{ ACCOUNT_TYPE_LABEL[formAccountType] }} &middot;
          Parent: {{ account?.parent || 'None (top-level)' }}
          <p class="mt-1">Type and parent are set at creation and can't be changed here.</p>
        </div>

        <div>
          <label for="account-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="account-name"
            ref="nameInputRef"
            v-model="formName"
            type="text"
            placeholder="e.g. Cash in Hand"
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

        <div v-if="isCreate" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="account-type" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Account Type <span class="text-destructive">*</span>
            </label>
            <select
              id="account-type"
              v-model="formAccountType"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
                fieldErrors.account_type ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @change="clearFieldError('account_type')"
            >
              <option v-for="type in ACCOUNT_TYPES" :key="type" :value="type">{{ ACCOUNT_TYPE_LABEL[type] }}</option>
            </select>
            <p v-if="fieldErrors.account_type" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.account_type }}</p>
          </div>
          <div>
            <label for="account-parent" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Parent Account
            </label>
            <AccountParentPicker
              v-model="formParentId"
              :account-type="formAccountType"
            />
            <p v-if="fieldErrors.parent" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.parent }}</p>
          </div>
        </div>

        <div>
          <label for="account-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Description
          </label>
          <textarea
            id="account-description"
            v-model="formDescription"
            rows="2"
            class="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
            :disabled="isSubmitting"
          />
        </div>

        <label class="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            v-model="formIsActive"
            type="checkbox"
            class="w-4 h-4 rounded border-input text-primary focus:ring-2 focus:ring-ring/20 cursor-pointer"
            :disabled="isSubmitting"
          />
          <span class="text-xs font-bold text-foreground">Active</span>
        </label>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="$emit('close')">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting || !formName.trim()">
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Account') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
