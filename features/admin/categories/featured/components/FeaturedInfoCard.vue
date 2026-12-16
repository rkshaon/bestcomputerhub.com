<!-- File: /features/admin/categories/featured/components/FeaturedInfoCard.vue -->
<script setup lang="ts">
import { Sparkles, Plus } from 'lucide-vue-next';
import UiCard from '@/components/ui/UiCard.vue';
import UiButton from '@/components/ui/Button.vue';
</script>

<template>
  <UiCard class="p-4 border-amber-500/20 bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-transparent">
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 shadow-xs">
          <Sparkles class="w-5 h-5 fill-amber-500/20 text-amber-500" />
        </div>
        <div>
          <h2 class="text-sm font-bold text-foreground">Featured Storefront Categories</h2>
          <p class="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Featured categories are highlighted on homepage banners and storefront navigation sections. Drag items using the handle or use the arrow controls to reorder.
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2 self-stretch sm:self-auto justify-end">
        <NuxtLink to="/admin/categories/">
          <UiButton
            size="sm"
            variant="outline"
            class="rounded-xl h-8 px-3 text-xs font-bold gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>Feature More Categories</span>
          </UiButton>
        </NuxtLink>
      </div>
    </div>
  </UiCard>
</template>
