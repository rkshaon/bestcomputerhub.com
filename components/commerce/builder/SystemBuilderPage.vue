<!-- File: /components/commerce/builder/SystemBuilderPage.vue -->
<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useAsyncData, useRequestEvent, useSeoMeta, useHead } from '#app';
import { setResponseStatus } from 'h3';
import { AlertCircle } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import type { BuilderStep, BuilderStepGroup } from '@/types';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiLoader from '@/components/ui/UiLoader.vue';
import SystemBuilderWizard from './SystemBuilderWizard.vue';
import { SYSTEM_BUILDER_BASE_PATH } from '@/composables/useStorefrontBuilders';

const props = defineProps<{
  builderSlug: string;
  canonicalPath: string;
  fallbackTitle: string;
  fallbackDescription: string;
  icon: Component;
}>();

const systemBuilderService = useSystemBuilderService();

const { data: builder, pending: isLoading } = await useAsyncData(
  `system-builder-${props.builderSlug}`,
  async () => {
    try {
      return await systemBuilderService.getBuilder(props.builderSlug);
    } catch {
      return null;
    }
  }
);

const { data: steps } = await useAsyncData(
  `system-builder-${props.builderSlug}-steps`,
  async (): Promise<BuilderStep[]> => {
    if (!builder.value || !builder.value.is_active) return [];
    try {
      return await systemBuilderService.getPublicBuilderSteps(props.builderSlug);
    } catch {
      return [];
    }
  }
);

// Optional headings ("Core Components", ...) for the step list; without them the steps are shown ungrouped.
const { data: stepGroups } = await useAsyncData(
  `system-builder-${props.builderSlug}-step-groups`,
  async (): Promise<BuilderStepGroup[]> => {
    if (!builder.value || !builder.value.is_active) return [];
    try {
      return await systemBuilderService.getPublicBuilderStepGroups(props.builderSlug);
    } catch {
      return [];
    }
  }
);

if (import.meta.server && !isLoading.value && (!builder.value || !builder.value.is_active)) {
  const event = useRequestEvent();
  if (event) setResponseStatus(event, 404);
}

useSeoMeta({
  title: () => builder.value ? `${builder.value.name} | Best Computer Hub` : `${props.fallbackTitle} | Best Computer Hub`,
  description: () => builder.value?.description || props.fallbackDescription,
  ogTitle: () => builder.value?.name || props.fallbackTitle,
  ogDescription: () => builder.value?.description || props.fallbackDescription
});
useHead({
  link: [{ rel: 'canonical', href: `https://bestcomputerhub.com${props.canonicalPath}` }]
});

const breadcrumbs = computed(() => [
  { name: 'Smart Builder', url: SYSTEM_BUILDER_BASE_PATH },
  { name: builder.value?.is_active ? builder.value.name : props.fallbackTitle, url: props.canonicalPath }
]);
</script>

<template>
  <div class="pb-6">
    <!-- Breadcrumb strip -->
    <div class="bg-muted/30 border-b">
      <div class="container mx-auto px-4 py-2 sm:py-2.5 max-w-7xl">
        <UiBreadcrumbs :items="breadcrumbs" />
      </div>
    </div>

    <div class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 max-w-7xl">
      <UiLoader v-if="isLoading" centered class="py-24" />

      <div v-else-if="!builder || !builder.is_active" class="flex flex-col items-center justify-center py-24 text-center gap-3">
        <AlertCircle class="w-10 h-10 text-muted-foreground/50" />
        <h1 class="text-2xl sm:text-[26px] font-display font-bold text-foreground">{{ fallbackTitle }} Unavailable</h1>
        <p class="text-sm text-muted-foreground max-w-md">
          This builder isn't available right now. Please check back soon, or browse our
          <NuxtLink to="/shop-now/" class="text-primary font-semibold hover:underline">full catalog</NuxtLink>.
        </p>
      </div>

      <template v-else>
        <div class="flex items-center gap-3 mb-6">
          <component :is="icon" class="w-7 h-7 text-primary" />
          <div>
            <h1 class="text-2xl sm:text-[26px] font-display font-bold text-foreground">{{ builder.name }}</h1>
            <p v-if="builder.description" class="text-sm text-muted-foreground mt-1">{{ builder.description }}</p>
          </div>
        </div>

        <SystemBuilderWizard :builder="builder" :steps="steps || []" :groups="stepGroups || []" />
      </template>
    </div>
  </div>
</template>
