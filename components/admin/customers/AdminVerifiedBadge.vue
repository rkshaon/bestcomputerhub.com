<!-- File: /components/admin/customers/AdminVerifiedBadge.vue -->
<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next';

/**
 * A green "verified" check. The parent renders it only when the value is
 * verified; a customer that is not verified (or whose check is still
 * loading or failed) shows nothing.
 */
defineProps<{
  /** What is verified, for the tooltip, e.g. "Email". */
  label: string;
}>();
</script>

<template>
  <span class="inline-flex items-center shrink-0 text-emerald-500" :title="`${label} verified`" :aria-label="`${label} verified`" role="img">
    <ShieldCheck class="w-3.5 h-3.5" />
  </span>
</template>
