<script setup lang="ts">
/**
 * Promotional messages switch on the profile card: one flag for offers and
 * greetings by both SMS and email (the backend shares it across channels).
 * Saved immediately. Order updates and verification codes are always sent.
 * GET/PATCH /api/v1/customers/me/sms-preferences/
 */
import { ref, onMounted } from 'vue';
import { useCustomerService } from '@/composables/useCustomerService';
import { useToast } from '@/composables/useToast';

const customerService = useCustomerService();
const { toastSuccess, handleApiError } = useToast();

const isLoading = ref(true);
const isSaving = ref(false);
const optedOut = ref(false);
const unavailable = ref(false);

onMounted(async () => {
  try {
    optedOut.value = (await customerService.getMySmsPreferences()).sms_marketing_opt_out;
  } catch {
    // No customer profile (e.g. a staff account): nothing to show.
    unavailable.value = true;
  } finally {
    isLoading.value = false;
  }
});

const toggle = async () => {
  if (isSaving.value || isLoading.value) return;
  isSaving.value = true;
  const next = !optedOut.value;
  try {
    const saved = await customerService.updateMySmsPreferences(next);
    optedOut.value = saved.sms_marketing_opt_out;
    toastSuccess(optedOut.value ? 'You will no longer get offers by SMS or email.' : 'You will get offers and greetings by SMS and email.');
  } catch (err) {
    handleApiError(err, 'Your SMS preference could not be saved.');
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div v-if="!unavailable" class="space-y-1.5">
    <dt class="text-xs font-bold uppercase tracking-widest text-muted-foreground">Promotional messages</dt>
    <dd class="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        :aria-checked="!optedOut"
        aria-label="Receive offers and greetings by SMS and email"
        :disabled="isLoading || isSaving"
        :class="[
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed',
          optedOut ? 'bg-muted' : 'bg-primary'
        ]"
        @click="toggle"
      >
        <span
          :class="[
            'inline-block h-5 w-5 rounded-full bg-background shadow transition-transform',
            optedOut ? 'translate-x-0.5' : 'translate-x-[1.375rem]'
          ]"
        ></span>
      </button>
      <span class="text-sm text-muted-foreground">
        <span class="font-medium text-foreground">{{ optedOut ? 'Off' : 'On' }}</span>
        - offers and greetings by SMS and email. Order updates and verification codes are always sent.
      </span>
    </dd>
  </div>
</template>
