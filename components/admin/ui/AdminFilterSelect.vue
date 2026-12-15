<!-- File: /components/admin/ui/AdminFilterSelect.vue -->
<script setup lang="ts">
/**
 * The compact select used in admin list toolbars. Pass the <option>s as the
 * default slot; `v-model` keeps the option's own value type (string or
 * number). `aria-label` and other attributes fall through to the select.
 */
const model = defineModel<string | number>();
</script>

<template>
  <select
    v-model="model"
    class="h-9 px-3 bg-card border border-border rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
  >
    <slot />
  </select>
</template>
