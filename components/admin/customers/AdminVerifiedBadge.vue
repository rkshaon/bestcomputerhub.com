<!-- File: /components/admin/customers/AdminVerifiedBadge.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { ShieldCheck, ShieldAlert } from 'lucide-vue-next';
import { cn } from '@/utils';

/**
 * A small verified / not verified mark. `verified` is `true`, `false`, or
 * `undefined` while the answer is loading or could not be loaded (a neutral
 * mark, never a wrong one).
 */
const props = defineProps<{
  /** What is verified, for the tooltip, e.g. "Email". */
  label: string;
  verified?: boolean;
  loading?: boolean;
  failed?: boolean;
}>();

const title = computed(() => {
  if (props.failed) return `${props.label} verification could not be loaded`;
  if (props.loading || props.verified === undefined) return `Checking ${props.label.toLowerCase()} verification…`;
  return props.verified ? `${props.label} verified` : `${props.label} not verified`;
});
</script>

<template>
  <span
    :class="cn(
      'inline-flex items-center shrink-0',
      verified === true && 'text-emerald-500',
      verified === false && 'text-amber-500',
      verified === undefined && 'text-muted-foreground/50',
      loading && 'animate-pulse'
    )"
    :title="title"
    :aria-label="title"
    role="img"
  >
    <ShieldCheck v-if="verified === true" class="w-3.5 h-3.5" />
    <ShieldAlert v-else-if="verified === false" class="w-3.5 h-3.5" />
    <span v-else class="w-3.5 h-3.5 rounded-full border border-current" />
  </span>
</template>
