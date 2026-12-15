<!-- File: /components/admin/ui/AdminEmptyState.vue -->
<script setup lang="ts">
/** The muted "nothing here" message for a panel with no records. */
defineProps<{ text: string }>();
</script>

<template>
  <p class="py-12 text-center text-sm text-muted-foreground">{{ text }}</p>
</template>
