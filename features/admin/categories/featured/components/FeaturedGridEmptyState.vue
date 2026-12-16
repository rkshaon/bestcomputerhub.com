<!-- File: /features/admin/categories/featured/components/FeaturedGridEmptyState.vue -->
<script setup lang="ts">
import { Sparkles, Plus } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
</script>

<template>
  <div class="bg-card border border-border rounded-2xl p-12 text-center">
    <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-3 border border-amber-500/20">
      <Sparkles class="w-6 h-6" />
    </div>
    <h3 class="text-sm font-bold text-foreground">No Featured Categories Found</h3>
    <p class="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
      There are currently no featured categories matching your criteria.
    </p>
    <div class="mt-4">
      <NuxtLink to="/admin/categories/">
        <UiButton class="rounded-xl h-9 px-4 text-xs font-bold gap-2">
          <Plus class="w-3.5 h-3.5" />
          <span>Go to Categories</span>
        </UiButton>
      </NuxtLink>
    </div>
  </div>
</template>
