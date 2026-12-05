<!-- File: /pages/pc-builder/index.vue -->
<script setup lang="ts">
import { Cpu } from 'lucide-vue-next';
import SystemBuilderPage from '@/components/commerce/builder/SystemBuilderPage.vue';
</script>

<template>
  <SystemBuilderPage
    builder-slug="pc-builder"
    canonical-path="/pc-builder/"
    fallback-title="PC Builder"
    fallback-description="Build your own custom PC at Best Computer Hub: choose a processor, motherboard, graphics card, RAM, storage, power supply, case and more."
    :icon="Cpu"
  />
</template>
