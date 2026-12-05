<!-- File: /pages/cc-builder/index.vue -->
<script setup lang="ts">
import { Monitor } from 'lucide-vue-next';
import SystemBuilderPage from '@/components/commerce/builder/SystemBuilderPage.vue';
</script>

<template>
  <SystemBuilderPage
    builder-slug="cc-builder"
    canonical-path="/cc-builder/"
    fallback-title="CC Builder"
    fallback-description="Build your own custom computer at Best Computer Hub: pick every component for your custom desktop build, from motherboard to case."
    :icon="Monitor"
  />
</template>
