<script setup lang="ts">
/**
 * Phone box with a fixed `+880`: the person types the remaining 10 digits.
 * `v-model` holds only those digits (see `toStoredPhone` for the full value).
 */
import { PHONE_PREFIX, PHONE_LOCAL_LENGTH, toLocalPhone } from '@/utils/phone';

const props = withDefaults(defineProps<{
  modelValue: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  compact?: boolean;
}>(), { id: undefined, disabled: false, required: false, placeholder: '1XXXXXXXXX', compact: false });

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const onInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const local = toLocalPhone(input.value);
  // Keep the box in step when characters were dropped (letters, a pasted 0).
  if (input.value !== local) input.value = local;
  emit('update:modelValue', local);
};
</script>

<template>
  <div
    :class="[
      'flex items-stretch w-full border border-input bg-background dark:bg-input text-foreground overflow-hidden transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20',
      compact ? 'rounded-xl text-xs' : 'h-11 rounded-xl text-sm',
      disabled ? 'opacity-75 bg-muted/30' : ''
    ]"
  >
    <span
      :class="['flex items-center bg-muted/40 text-muted-foreground font-semibold border-r border-input select-none', compact ? 'px-3' : 'px-3.5']"
      aria-hidden="true"
    >{{ PHONE_PREFIX }}</span>
    <input
      :id="props.id"
      :value="modelValue"
      type="tel"
      inputmode="numeric"
      autocomplete="tel-national"
      :maxlength="PHONE_LOCAL_LENGTH + 4"
      :required="required"
      :disabled="disabled"
      :placeholder="placeholder"
      :aria-label="`Phone number after ${PHONE_PREFIX}`"
      :class="['flex-1 min-w-0 bg-transparent outline-none placeholder:text-muted-foreground', compact ? 'px-3.5 py-2.5' : 'px-3.5']"
      @input="onInput"
    />
  </div>
</template>
