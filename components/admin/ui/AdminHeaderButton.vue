<!-- File: /components/admin/ui/AdminHeaderButton.vue -->
<script setup lang="ts">
import type { Component } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import { cn } from '@/utils';

interface Props {
  variant?: 'primary' | 'outline' | 'warning' | 'warning-outline' | 'danger-outline';
  icon?: Component;
  loading?: boolean;
  to?: string;
  disabled?: boolean;
}

withDefaults(defineProps<Props>(), {
  variant: 'outline',
  loading: false,
  disabled: false,
});

const variantClasses = {
  primary: 'shadow-md shadow-primary/10',
  outline: 'border-border',
  warning: 'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 shadow-xs',
  'warning-outline': 'border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30',
  'danger-outline': 'border-border text-destructive hover:bg-destructive/10',
} as const;
</script>

<template>
  <UiButton
    :variant="variant === 'primary' ? 'primary' : variant === 'warning' ? 'primary' : 'outline'"
    :to="to"
    :disabled="disabled"
    :class="cn('rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs', variantClasses[variant])"
  >
    <Loader2 v-if="loading" class="w-3.5 h-3.5 animate-spin" />
    <component :is="icon" v-else-if="icon" class="w-3.5 h-3.5" />
    <span><slot /></span>
  </UiButton>
</template>
