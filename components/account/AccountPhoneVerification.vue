<script setup lang="ts">
/**
 * Verified / Not verified badge for the account phone, with the SMS code
 * flow: "Verify phone" sends a code, the person types it, the backend
 * confirms. Emits `verified` so the page can reload the profile.
 */
import { ref, computed, onBeforeUnmount } from 'vue';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-vue-next';
import { useToast } from '@/composables/useToast';
import {
  usePhoneVerification,
  PHONE_CODE_LENGTH,
  PHONE_CODE_RESEND_SECONDS
} from '@/composables/usePhoneVerification';

const props = defineProps<{
  phone?: string | null;
  verified?: boolean | null;
  /**
   * Account-header style: only while unverified, shown like the email notice
   * ("Phone Not Verified" + "Verify Phone"). Its elements join the parent's
   * flex row; the code box and errors take a full line beneath it.
   */
  notice?: boolean;
}>();

const emit = defineEmits<{ (e: 'verified'): void }>();

const { toastSuccess } = useToast();
const { isSending, isConfirming, errorMessage, requestCode, confirmCode } = usePhoneVerification();

const codeSent = ref(false);
const code = ref('');
const secondsLeft = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

const canResend = computed(() => secondsLeft.value === 0 && !isSending.value);

const startCountdown = () => {
  secondsLeft.value = PHONE_CODE_RESEND_SECONDS;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    secondsLeft.value = Math.max(0, secondsLeft.value - 1);
    if (secondsLeft.value === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
};

const sendCode = async () => {
  try {
    await requestCode();
    codeSent.value = true;
    code.value = '';
    startCountdown();
    toastSuccess(`A verification code was sent to ${props.phone}.`);
  } catch {
    // The backend's message is in `errorMessage` and shown below.
  }
};

const onCodeInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  code.value = input.value.replace(/\D/g, '').slice(0, PHONE_CODE_LENGTH);
  if (input.value !== code.value) input.value = code.value;
};

const submitCode = async () => {
  if (code.value.length !== PHONE_CODE_LENGTH || isConfirming.value) return;
  try {
    await confirmCode(code.value);
    codeSent.value = false;
    code.value = '';
    toastSuccess('Your phone number is verified.');
    emit('verified');
  } catch {
    // Shown below (wrong code, attempts left, expired...).
  }
};

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div v-if="phone && notice" class="contents">
    <template v-if="verified === false">
      <UiBadge variant="warning">Phone Not Verified</UiBadge>
      <UiButton
        v-if="!codeSent"
        type="button"
        variant="outline"
        size="sm"
        class="rounded-full text-xs font-bold"
        :disabled="isSending"
        @click="sendCode"
      >
        {{ isSending ? 'Sending...' : 'Verify Phone' }}
      </UiButton>
    </template>
    <form v-if="verified === false && codeSent" class="basis-full space-y-2 pt-1" novalidate @submit.prevent="submitCode">
      <label for="phone-code" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Enter the {{ PHONE_CODE_LENGTH }}-digit code sent to {{ phone }}
      </label>
      <div class="flex flex-wrap items-center justify-center md:justify-start gap-2">
        <input
          id="phone-code"
          :value="code"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          :maxlength="PHONE_CODE_LENGTH"
          :disabled="isConfirming"
          placeholder="------"
          class="w-36 h-11 bg-background border border-input rounded-xl px-4 text-base font-mono tracking-[0.3em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          @input="onCodeInput"
        />
        <UiButton type="submit" size="sm" class="rounded-full text-xs font-bold" :disabled="code.length !== PHONE_CODE_LENGTH || isConfirming">
          {{ isConfirming ? 'Checking...' : 'Verify' }}
        </UiButton>
        <UiButton type="button" variant="ghost" size="sm" class="rounded-full text-xs" :disabled="!canResend" @click="sendCode">
          {{ canResend ? 'Resend code' : `Resend in ${secondsLeft}s` }}
        </UiButton>
      </div>
    </form>
    <p v-if="errorMessage" class="basis-full text-xs font-medium text-destructive text-center md:text-left" role="alert">{{ errorMessage }}</p>
  </div>

  <div v-else-if="phone" class="space-y-3">
    <div class="flex flex-wrap items-center gap-3">
      <UiBadge v-if="verified === true" variant="success" size="sm" class="gap-1">
        <CheckCircle2 class="w-3.5 h-3.5" aria-hidden="true" />
        Verified
      </UiBadge>
      <template v-else-if="verified === false">
        <UiBadge variant="warning" size="sm" class="gap-1">
          <AlertCircle class="w-3.5 h-3.5" aria-hidden="true" />
          Not Verified
        </UiBadge>
        <UiButton
          v-if="!codeSent"
          type="button"
          variant="outline"
          size="sm"
          class="rounded-full font-bold"
          :disabled="isSending"
          @click="sendCode"
        >
          <Loader2 v-if="isSending" class="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
          {{ isSending ? 'Sending...' : 'Verify phone' }}
        </UiButton>
      </template>
    </div>

    <form v-if="verified === false && codeSent" class="space-y-2" novalidate @submit.prevent="submitCode">
      <label for="phone-code" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Enter the {{ PHONE_CODE_LENGTH }}-digit code sent to {{ phone }}
      </label>
      <div class="flex flex-wrap items-center gap-2">
        <input
          id="phone-code"
          :value="code"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          :maxlength="PHONE_CODE_LENGTH"
          :disabled="isConfirming"
          placeholder="------"
          class="w-36 h-11 bg-background border border-input rounded-xl px-4 text-base font-mono tracking-[0.3em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          @input="onCodeInput"
        />
        <UiButton type="submit" size="sm" class="rounded-full font-bold" :disabled="code.length !== PHONE_CODE_LENGTH || isConfirming">
          <Loader2 v-if="isConfirming" class="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
          {{ isConfirming ? 'Checking...' : 'Verify' }}
        </UiButton>
        <UiButton type="button" variant="ghost" size="sm" class="rounded-full" :disabled="!canResend" @click="sendCode">
          {{ canResend ? 'Resend code' : `Resend in ${secondsLeft}s` }}
        </UiButton>
      </div>
    </form>

    <p v-if="errorMessage" class="text-xs font-medium text-destructive" role="alert">{{ errorMessage }}</p>
  </div>
</template>
