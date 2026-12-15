<!-- File: /components/admin/ui/AdminLoadingState.vue -->
<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next';

/** A centred spinner with a message, for a panel that is still loading. */
defineProps<{ text: string }>();
</script>

<template>
  <div class="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
    <Loader2 class="w-4 h-4 animate-spin text-primary" aria-hidden="true" /> {{ text }}
  </div>
</template>
