<!-- File: /components/admin/customers/AdminCustomerPhoneModal.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiPhoneInput from '@/components/ui/UiPhoneInput.vue';
import Button from '@/components/ui/Button.vue';
import { useCustomerService } from '@/composables/useCustomerService';
import { extractErrorMessage } from '@/composables/useToast';
import { isValidLocalPhone, toLocalPhone, toStoredPhone, LOCAL_PHONE_MESSAGE } from '@/utils/phone';
import type { CustomerDetail } from '@/types';

/**
 * Change a customer's phone (User.phone) through
 * PATCH /api/v1/customers/{id}/phone/. The server checks the number again
 * (format, a number another user has) and its message is shown inline.
 */
const props = defineProps<{
  isOpen: boolean;
  customerId: number | string;
  /** The phone now on the account, or null. */
  currentPhone: string | null;
}>();
const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved', customer: CustomerDetail): void;
}>();

const customerService = useCustomerService();
const local = ref('');
const error = ref<string | null>(null);
const isSaving = ref(false);

// Start from the current number each time the dialog opens.
watch(
  () => props.isOpen,
  (open) => {
    if (!open) return;
    local.value = toLocalPhone(props.currentPhone);
    error.value = null;
  },
  { immediate: true }
);

const save = async () => {
  if (isSaving.value) return;
  if (!isValidLocalPhone(local.value)) {
    error.value = LOCAL_PHONE_MESSAGE;
    return;
  }
  isSaving.value = true;
  error.value = null;
  try {
    emit('saved', await customerService.changeCustomerPhone(props.customerId, toStoredPhone(local.value)));
  } catch (err) {
    error.value = extractErrorMessage(err, "The phone number could not be changed.");
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-md" :show-close-button="false" @close="emit('close')">
    <form class="p-6 space-y-5" novalidate @submit.prevent="save">
      <div>
        <h3 class="text-lg font-bold text-foreground">{{ currentPhone ? 'Edit phone number' : 'Add phone number' }}</h3>
        <p class="text-xs text-muted-foreground mt-1 leading-relaxed">
          This is the customer's account phone. It is also used to sign in, so check it before saving.
          The new number starts unverified; no code is sent.
        </p>
      </div>
      <div class="space-y-1.5">
        <label for="customer-phone-input" class="text-xs font-semibold text-foreground">Phone number</label>
        <UiPhoneInput id="customer-phone-input" v-model="local" required :disabled="isSaving" />
        <p v-if="currentPhone" class="text-[11px] text-muted-foreground">Now: <span class="font-mono">{{ currentPhone }}</span></p>
        <p v-if="error" class="text-xs font-medium text-destructive" role="alert">{{ error }}</p>
      </div>
      <div class="flex items-center justify-end gap-3 pt-1">
        <Button type="button" variant="outline" size="sm" :disabled="isSaving" @click="emit('close')">Cancel</Button>
        <Button type="submit" variant="primary" size="sm" class="gap-2" :disabled="isSaving">
          <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>{{ isSaving ? 'Saving...' : 'Save phone' }}</span>
        </Button>
      </div>
    </form>
  </UiAdminModal>
</template>
