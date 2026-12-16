<!-- File: /components/admin/ui/AdminHeaderActions.vue -->
<script setup lang="ts">
// The action bar on the right of the admin header row, next to the breadcrumb.
// Order inside: extra actions, then <AdminRefreshButton>, then the primary
// create button (<AdminHeaderButton> with variant="primary") on the far right.
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <slot />
  </div>
</template>
