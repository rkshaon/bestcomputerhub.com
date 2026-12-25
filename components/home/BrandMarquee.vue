<!-- File: /components/home/BrandMarquee.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { decodeHtmlEntities } from '@/utils';
import { getMarqueeDurationSeconds } from '@/utils/brandMarquee';
import type { Brand } from '@/types';

const props = defineProps<{
  brands: Brand[];
}>();

// Fixed scrolling speed: the loop lasts longer as the list grows (the duration is dynamic, so it is a CSS variable).
const marqueeDuration = computed(() => `${getMarqueeDurationSeconds(props.brands.length)}s`);
</script>

<template>
  <section class="container mx-auto px-4" aria-label="Partner Brands">
    <div class="w-full bg-muted/20 border border-border/60 rounded-2xl py-6 overflow-hidden group shadow-xs">
      <div class="flex w-max whitespace-nowrap animate-marquee" :style="{ '--marquee-duration': marqueeDuration }">
        <!-- Double the content for seamless looping. `w-max` makes the track as wide as its content, so the
             animation's -50% is exactly one copy of the brands (a track only as wide as its container would travel
             half the container, not half the content). -->
        <div v-for="i in 2" :key="i" class="flex items-center space-x-6 sm:space-x-8 px-3 sm:px-4 select-none shrink-0">
          <NuxtLink 
            v-for="brand in brands" 
            :key="brand.id + '-' + i" 
            :to="`/brand/${brand.slug || brand.name.toLowerCase().replace(/\s+/g, '-')}/`"
            :title="decodeHtmlEntities(brand.name)"
            :aria-label="decodeHtmlEntities(brand.name)"
            class="w-32 sm:w-36 md:w-40 h-16 sm:h-20 rounded-xl bg-card border border-border flex items-center justify-center p-2 sm:p-3 overflow-hidden group/brand hover:border-primary/40 hover:scale-105 transition-all duration-300 shadow-xs hover:shadow-md cursor-pointer shrink-0"
          >
            <img 
              v-if="brand.logo"
              :src="brand.logo" 
              :alt="decodeHtmlEntities(brand.name)" 
              class="w-full h-full object-contain filter grayscale-0 opacity-100 group-hover/brand:grayscale group-hover/brand:opacity-60 transition-all duration-300"
              loading="lazy"
            />
            <!-- No logo: the brand name as a text card -->
            <span v-else class="text-xs sm:text-sm font-bold text-foreground text-center leading-tight line-clamp-2 whitespace-normal break-words">
              {{ decodeHtmlEntities(brand.name) }}
            </span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
.animate-marquee {
  animation: marquee var(--marquee-duration, 30s) linear infinite;
}
.animate-marquee:hover {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .animate-marquee {
    animation: none;
  }
}
</style>
