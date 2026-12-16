<!-- File: /components/admin/ui/AdminRefreshButton.vue -->
<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  loading?: boolean;
  // Defaults to the loading state; pass it when more conditions block a refresh.
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  disabled: undefined,
});
</script>

<template>
  <UiButton
    variant="outline"
    :disabled="props.disabled ?? props.loading"
    class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
  >
    <RefreshCw :class="['w-3.5 h-3.5', loading && 'animate-spin']" />
    <span><slot>Refresh</slot></span>
  </UiButton>
</template>
