<!-- File: /components/admin/ui/AdminErrorState.vue -->
<script setup lang="ts">
/** An error box with a "Try again" button; the page handles `retry`. */
defineProps<{ message: string }>();
const emit = defineEmits<{ (e: 'retry'): void }>();
</script>

<template>
  <div class="m-5 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-sm" role="alert">
    <p class="font-medium">{{ message }}</p>
    <button type="button" class="mt-2 text-xs font-bold text-primary hover:underline" @click="emit('retry')">Try again</button>
  </div>
</template>
