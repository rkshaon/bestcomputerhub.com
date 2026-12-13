<!-- File: /components/admin/sms/AdminSmsMessageField.vue -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { AlertTriangle } from 'lucide-vue-next';
import { describeSms, renderSampleSms, SMS_PLACEHOLDERS } from '@/utils/smsSize';

/**
 * The message box of a template or a campaign: placeholder buttons and an
 * estimated SMS size (a Unicode character such as an em dash doubles the cost).
 */
const props = defineProps<{ modelValue: string; id: string; label?: string; rows?: number }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const textarea = ref<HTMLTextAreaElement | null>(null);

const size = computed(() => describeSms(renderSampleSms(props.modelValue)));

const insert = (placeholder: string) => {
  const el = textarea.value;
  const value = props.modelValue;
  const start = el?.selectionStart ?? value.length;
  const end = el?.selectionEnd ?? value.length;
  emit('update:modelValue', value.slice(0, start) + placeholder + value.slice(end));
  requestAnimationFrame(() => {
    el?.focus();
    el?.setSelectionRange(start + placeholder.length, start + placeholder.length);
  });
};
</script>

<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between gap-2">
      <label :for="id" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{{ label || 'Message' }}</label>
      <span class="text-[10px] tabular-nums text-muted-foreground" aria-live="polite">
        {{ size.characters }} characters · {{ size.encoding }} · about {{ size.parts }} SMS
      </span>
    </div>
    <textarea
      :id="id"
      ref="textarea"
      :value="modelValue"
      :rows="rows || 5"
      class="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30 resize-y"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="text-[10px] text-muted-foreground">Insert:</span>
      <button
        v-for="placeholder in SMS_PLACEHOLDERS"
        :key="placeholder"
        type="button"
        class="px-2 py-0.5 rounded-md border border-border bg-muted/40 text-[11px] font-mono text-foreground hover:bg-muted"
        @click="insert(placeholder)"
      >
        {{ placeholder }}
      </button>
    </div>
    <p v-if="size.encoding === 'Unicode'" class="text-[11px] text-warning flex items-start gap-1.5">
      <AlertTriangle class="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
      <span>
        This message has a character outside the standard SMS alphabet (for example an em dash or Bangla), so it is sent as
        Unicode: 70 characters per SMS instead of 160, which costs more per customer.
      </span>
    </p>
  </div>
</template>
