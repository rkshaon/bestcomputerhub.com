<!-- File: /components/admin/ui/AdminFilterToggle.vue -->
<script setup lang="ts">
/**
 * A pressed / not pressed filter chip used in admin list toolbars.
 * Display only: the page owns the state and handles `click`.
 * Attributes such as `id` and `title` fall through to the button.
 */
defineProps<{
  label: string;
  pressed: boolean;
}>();
</script>

<template>
  <button
    type="button"
    :class="[
      'h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none',
      pressed
        ? 'bg-primary/10 border-primary text-primary font-extrabold shadow-2xs'
        : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
    ]"
    :aria-pressed="pressed"
  >
    <span class="w-1.5 h-1.5 rounded-full transition-colors" :class="pressed ? 'bg-primary' : 'bg-muted-foreground/40'"></span>
    <span>{{ label }}</span>
  </button>
</template>
