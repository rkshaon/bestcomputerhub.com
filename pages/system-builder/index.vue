<!-- File: /pages/system-builder/index.vue -->
<script setup lang="ts">
import { useSeoMeta, useHead } from '#app';
import { ChevronRight, Wrench } from 'lucide-vue-next';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiLoader from '@/components/ui/UiLoader.vue';
import { decodeHtmlEntities } from '@/utils';
import {
  SYSTEM_BUILDER_BASE_PATH,
  getBuilderIcon,
  getBuilderPath,
  useStorefrontBuilders
} from '@/composables/useStorefrontBuilders';

const { data: builders, pending: isLoading } = await useStorefrontBuilders();

const title = 'System Builder';
const description = 'Choose a builder and configure your own custom system at Best Computer Hub, one component at a time.';

useSeoMeta({
  title: `${title} | Best Computer Hub`,
  description,
  ogTitle: title,
  ogDescription: description
});
useHead({
  link: [{ rel: 'canonical', href: `https://bestcomputerhub.com${SYSTEM_BUILDER_BASE_PATH}` }]
});
</script>

<template>
  <div class="container mx-auto px-4 py-6 max-w-7xl">
    <UiBreadcrumbs :items="[{ name: title, url: SYSTEM_BUILDER_BASE_PATH }]" class="mb-4" />

    <div class="flex items-center gap-3 mb-6">
      <Wrench class="w-7 h-7 text-primary" />
      <div>
        <h1 class="text-[26px] font-display font-bold text-foreground">{{ title }}</h1>
        <p class="text-sm text-muted-foreground mt-1">{{ description }}</p>
      </div>
    </div>

    <UiLoader v-if="isLoading && builders.length === 0" centered class="py-24" />

    <div v-else-if="builders.length === 0" class="py-24 text-center">
      <p class="text-sm text-muted-foreground">
        No builders are available right now. Please check back soon, or browse our
        <NuxtLink to="/shop-now/" class="text-primary font-semibold hover:underline">full catalog</NuxtLink>.
      </p>
    </div>

    <ul v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <li v-for="builder in builders" :key="builder.id">
        <NuxtLink
          :to="getBuilderPath(builder.slug)"
          class="group h-full flex items-start gap-4 p-5 rounded-2xl border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-colors"
        >
          <component :is="getBuilderIcon(builder.slug)" class="w-8 h-8 text-primary shrink-0" />
          <div class="min-w-0 flex-1">
            <h2 class="text-base font-display font-bold text-foreground group-hover:text-primary transition-colors">
              {{ decodeHtmlEntities(builder.name) }}
            </h2>
            <p v-if="builder.description" class="text-xs text-muted-foreground mt-1 line-clamp-3">
              {{ decodeHtmlEntities(builder.description) }}
            </p>
          </div>
          <ChevronRight class="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
