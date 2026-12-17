<!-- File: /pages/unsubscribe.vue -->
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MailX, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-vue-next';
import { useEmailService } from '@/composables/useEmailService';

useSeoMeta({ title: 'Unsubscribe', robots: 'noindex, nofollow' });

const route = useRoute();
const emailService = useEmailService();

const token = typeof route.query.token === 'string' ? route.query.token : '';

const isLoading = ref(true);
const email = ref('');
const loadError = ref('');

const isConfirming = ref(false);
const isDone = ref(false);
const confirmError = ref('');

onMounted(async () => {
  if (!token) {
    loadError.value = 'This link is missing its token.';
    isLoading.value = false;
    return;
  }
  try {
    const res = await emailService.getEmailUnsubscribeStatus(token);
    email.value = res.email;
  } catch (err: unknown) {
    const data = (err as { data?: { errors?: { token?: string[] } } })?.data;
    loadError.value = data?.errors?.token?.[0] || 'This link has expired or is invalid.';
  } finally {
    isLoading.value = false;
  }
});

const confirm = async () => {
  if (isConfirming.value) return;
  isConfirming.value = true;
  confirmError.value = '';
  try {
    await emailService.confirmEmailUnsubscribe(token);
    isDone.value = true;
  } catch (err: unknown) {
    const data = (err as { data?: { errors?: { token?: string[] } } })?.data;
    confirmError.value = data?.errors?.token?.[0] || 'This link has expired or is invalid.';
  } finally {
    isConfirming.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen pt-20 pb-12 flex flex-col justify-center bg-muted/20 relative overflow-hidden">
    <div class="container mx-auto px-4 relative z-10">
      <div class="max-w-md mx-auto bg-background/80 backdrop-blur-xl border border-border/50 rounded-[2.5rem] shadow-2xl p-8 md:p-10">
        <!-- Loading -->
        <div v-if="isLoading" class="text-center space-y-6">
          <Loader2 class="w-10 h-10 animate-spin mx-auto text-primary" />
          <p class="text-muted-foreground text-sm">Checking your link...</p>
        </div>

        <!-- Invalid / expired token -->
        <div v-else-if="loadError" class="text-center space-y-6">
          <div class="w-20 h-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle class="w-10 h-10" />
          </div>
          <h1 class="text-2xl font-display font-bold">Link expired</h1>
          <p class="text-muted-foreground text-sm">{{ loadError }} If you still want to stop these emails, open the unsubscribe link from a more recent message, or contact us.</p>
        </div>

        <!-- Done -->
        <div v-else-if="isDone" class="text-center space-y-6">
          <div class="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 class="w-10 h-10" />
          </div>
          <h1 class="text-2xl font-display font-bold">Unsubscribed</h1>
          <p class="text-muted-foreground text-sm">
            <span class="font-semibold text-foreground">{{ email }}</span> will no longer receive promotional emails or SMS from us.
            You'll still get order and account messages.
          </p>
        </div>

        <!-- Confirm -->
        <div v-else class="text-center space-y-6">
          <div class="w-20 h-20 bg-muted text-muted-foreground rounded-full flex items-center justify-center mx-auto">
            <MailX class="w-10 h-10" />
          </div>
          <h1 class="text-2xl font-display font-bold">Stop promotional emails?</h1>
          <p class="text-muted-foreground text-sm">
            <span class="font-semibold text-foreground">{{ email }}</span> will stop receiving promotional emails and SMS from us (the two share one setting).
            Order and account messages are not affected.
          </p>
          <div v-if="confirmError" class="bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold p-3 rounded-xl">
            {{ confirmError }}
          </div>
          <UiButton class="w-full h-14 rounded-2xl font-bold" :disabled="isConfirming" @click="confirm">
            <Loader2 v-if="isConfirming" class="w-4 h-4 animate-spin mr-2" />
            <span>Unsubscribe me</span>
          </UiButton>
        </div>
      </div>
    </div>
  </div>
</template>
