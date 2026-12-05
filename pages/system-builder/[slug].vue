<!-- File: /pages/system-builder/[slug].vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from '#app';
import SystemBuilderPage from '@/components/commerce/builder/SystemBuilderPage.vue';
import { getBuilderIcon, getBuilderPath } from '@/composables/useStorefrontBuilders';

const route = useRoute();
const builderSlug = computed(() => String(route.params.slug || '').trim().toLowerCase());
</script>

<template>
  <SystemBuilderPage
    :key="builderSlug"
    :builder-slug="builderSlug"
    :canonical-path="getBuilderPath(builderSlug)"
    fallback-title="System Builder"
    fallback-description="Build your own custom system at Best Computer Hub: pick every component step by step, from processor to case."
    :icon="getBuilderIcon(builderSlug)"
  />
</template>
