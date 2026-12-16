<!-- File: /features/admin/categories/featured/components/FeaturedViewModal.vue -->
<script setup lang="ts">
import { Sparkles, ExternalLink } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import { decodeHtmlEntities } from '@/utils';
import type { FeaturedCategory } from '@/types';

defineProps<{
  isOpen: boolean;
  category: FeaturedCategory | null;
}>();

defineEmits<{
  (e: 'close'): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen && !!category"
    max-width="max-w-lg"
    @close="$emit('close')"
  >
    <div v-if="category" class="p-6 space-y-6">
      <div class="flex items-start gap-4">
        <div class="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
          <img v-if="category.featured_icon" :src="category.featured_icon" :alt="category.name" class="w-full h-full object-cover" />
          <span v-else-if="category.icon" class="text-2xl">{{ category.icon }}</span>
          <Sparkles v-else class="w-6 h-6 text-amber-500" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h3 class="text-base font-bold text-foreground leading-tight truncate">
              {{ decodeHtmlEntities(category.name) }}
            </h3>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
              Featured
            </span>
          </div>
          <p class="text-xs text-muted-foreground font-mono mt-1">/product-category/{{ category.slug }}/</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-xl border border-border/60 text-xs">
        <div>
          <span class="text-muted-foreground text-[10px] uppercase font-bold tracking-wider block">Category ID</span>
          <span class="font-mono font-bold text-foreground">{{ category.id }}</span>
        </div>
        <div>
          <span class="text-muted-foreground text-[10px] uppercase font-bold tracking-wider block">Featured Order</span>
          <span class="font-mono font-bold text-foreground">{{ category.featured_display_order ?? category.display_order ?? '—' }}</span>
        </div>
      </div>

      <div v-if="category.short_description" class="space-y-1">
        <h4 class="text-xs font-bold text-foreground uppercase tracking-wider">Short Description</h4>
        <p class="text-xs text-muted-foreground leading-relaxed">{{ category.short_description }}</p>
      </div>

      <div v-if="category.description" class="space-y-1">
        <h4 class="text-xs font-bold text-foreground uppercase tracking-wider">Full Description</h4>
        <p class="text-xs text-muted-foreground leading-relaxed">{{ category.description }}</p>
      </div>

      <div class="flex items-center justify-between pt-4 border-t border-border">
        <a
          :href="`/product-category/${category.slug}/`"
          target="_blank"
          class="text-xs font-bold text-primary hover:underline flex items-center gap-1.5"
        >
          <span>Preview on Storefront</span>
          <ExternalLink class="w-3.5 h-3.5" />
        </a>

        <UiButton
          variant="outline"
          class="rounded-xl h-9 px-4 text-xs font-bold cursor-pointer"
          @click="$emit('close')"
        >
          Close
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
