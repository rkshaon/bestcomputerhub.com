<!-- File: /features/admin/categories/components/CategoryRowActions.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Edit2, Trash2, Loader2, Menu, Info, ExternalLink, FolderPlus, Image as ImageIcon, Sparkles } from 'lucide-vue-next';
import type { Category } from '@/types';

const props = defineProps<{
  category: Category;
  variant: 'card' | 'row';
  storefrontUrl: string;
  togglingMenuSlug: string | null;
  processingFeaturedCategoryId: string | number | null;
  canToggleMenu: boolean;
  canToggleFeatured: boolean;
  canView: boolean;
  canEdit: boolean;
  canCreate?: boolean;
  canDelete: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle-menu', cat: Category): void;
  (e: 'toggle-featured', cat: Category): void;
  (e: 'view', cat: Category): void;
  (e: 'featured-icon', cat: Category): void;
  (e: 'edit', cat: Category): void;
  (e: 'add-subcategory', cat: Category): void;
  (e: 'delete', cat: Category): void;
}>();

const isCard = computed(() => props.variant === 'card');
const rootClass = computed(() => isCard.value
  ? 'flex items-center gap-1'
  : 'flex items-center justify-end gap-1 opacity-90 group-hover:opacity-100 transition-opacity');
const padClass = computed(() => isCard.value ? 'p-2' : 'p-1.5');
const roundClass = computed(() => isCard.value ? 'rounded-lg' : 'rounded-md');
const iconClass = computed(() => isCard.value ? 'w-4 h-4' : 'w-3.5 h-3.5');
const menuOffClass = computed(() => isCard.value ? 'text-slate-400' : 'text-muted-foreground');
const iconDotClass = computed(() => isCard.value
  ? 'absolute top-1 right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-card'
  : 'absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-primary ring-2 ring-card');
</script>

<template>
  <div :class="rootClass">
    <!-- View on Storefront -->
    <NuxtLink
      :to="storefrontUrl"
      target="_blank"
      rel="noopener noreferrer"
      :class="[padClass, 'text-muted-foreground hover:text-primary hover:bg-muted transition-all cursor-pointer inline-flex items-center justify-center', roundClass]"
      title="View on Storefront"
      aria-label="View category on storefront"
    >
      <ExternalLink :class="iconClass" />
    </NuxtLink>

    <button
      v-if="canToggleMenu"
      type="button"
      @click="emit('toggle-menu', category)"
      :disabled="togglingMenuSlug === category.slug"
      :class="[
        padClass, roundClass,
        'transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        category.show_in_menu === true
          ? 'text-amber-600 dark:text-amber-400 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30'
          : `${menuOffClass} hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30`
      ]"
      :title="category.show_in_menu === true ? 'Remove from Menu' : 'Mark as Menu'"
      :aria-label="category.show_in_menu === true ? 'Remove from Menu' : 'Mark as Menu'"
    >
      <Loader2 v-if="togglingMenuSlug === category.slug" :class="[iconClass, 'animate-spin text-primary']" />
      <Menu v-else :class="iconClass" />
    </button>
    <button
      v-if="canToggleFeatured"
      type="button"
      @click="emit('toggle-featured', category)"
      :disabled="processingFeaturedCategoryId === category.id || (!category.is_featured && !category.featured_icon)"
      :class="[
        padClass, roundClass,
        'transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
        category.is_featured === true
          ? 'text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30'
          : category.featured_icon
            ? 'text-muted-foreground hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30'
            : 'text-muted-foreground/40'
      ]"
      :title="category.is_featured ? 'Remove from Featured Categories' : (category.featured_icon ? 'Mark as Featured Category' : 'Upload a featured icon first (the picture button), then you can feature this category')"
      :aria-label="category.is_featured ? 'Remove from Featured' : 'Mark as Featured'"
    >
      <Loader2 v-if="processingFeaturedCategoryId === category.id" :class="[iconClass, 'animate-spin text-primary']" />
      <Sparkles v-else :class="[iconClass, { 'fill-amber-500 text-amber-500': category.is_featured }]" />
    </button>
    <button
      v-if="canView"
      @click="emit('view', category)"
      :class="[padClass, roundClass, 'text-muted-foreground hover:text-primary hover:bg-muted transition-all cursor-pointer']"
      title="View details"
      aria-label="View category details"
    >
      <Info :class="iconClass" />
    </button>
    <button
      v-if="canEdit"
      @click="emit('featured-icon', category)"
      :class="[padClass, roundClass, 'text-muted-foreground hover:text-primary hover:bg-muted transition-all cursor-pointer relative']"
      title="Manage Featured Icon"
      aria-label="Manage featured icon"
    >
      <ImageIcon :class="iconClass" />
      <span v-if="category.featured_icon" :class="iconDotClass"></span>
    </button>
    <button
      v-if="canCreate"
      type="button"
      @click="emit('add-subcategory', category)"
      :class="[padClass, roundClass, 'text-muted-foreground hover:text-primary hover:bg-muted transition-all cursor-pointer']"
      title="Add subcategory"
      aria-label="Add subcategory"
    >
      <FolderPlus :class="iconClass" />
    </button>
    <button
      v-if="canEdit"
      @click="emit('edit', category)"
      :class="[padClass, roundClass, 'text-muted-foreground hover:text-yellow-500 hover:bg-muted transition-all cursor-pointer']"
      title="Edit category"
      aria-label="Edit category"
    >
      <Edit2 :class="iconClass" />
    </button>
    <button
      v-if="canDelete"
      @click="emit('delete', category)"
      :class="[padClass, roundClass, 'text-muted-foreground hover:text-destructive hover:bg-muted transition-all cursor-pointer']"
      title="Delete category"
      aria-label="Delete category"
    >
      <Trash2 :class="iconClass" />
    </button>
  </div>
</template>
