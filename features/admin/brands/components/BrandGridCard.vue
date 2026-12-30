<!-- File: /features/admin/brands/components/BrandGridCard.vue -->
<script setup lang="ts">
import { GripVertical, Tag, Eye, Edit2, Trash2, Power, PowerOff, ExternalLink } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { Brand } from '@/types';
import { getStorefrontBrandUrl } from '../utils/brandDisplay';

// Drag listeners (dragstart, dragover, drop, ...) are passed by the page and
// fall through to the root element.
defineProps<{
  brand: Brand;
  isDragged: boolean;
  isDragOver: boolean;
  canEdit: boolean;
  canDelete: boolean;
  // Drag-and-drop re-ordering is on (Display order sort and edit permission).
  reorderable: boolean;
}>();

defineEmits<{
  (e: 'toggle-active', id: string | number): void;
  (e: 'view', id: string | number): void;
  (e: 'edit', id: string | number): void;
  (e: 'delete', id: string | number): void;
}>();
</script>

<template>
  <div
    :draggable="reorderable && brand.is_active !== false"
    :class="[
      'bg-card text-card-foreground border rounded-2xl p-6 shadow-sm hover:border-primary/40 hover:shadow-md transition-all duration-300 flex flex-col justify-between group',
      reorderable ? 'cursor-grab active:cursor-grabbing' : '',
      isDragged ? 'opacity-40 scale-[0.98]' : '',
      isDragOver ? 'border-primary/60 border-dashed bg-primary/5' : 'border-border'
    ]"
  >
    <div class="space-y-4">
      <!-- Brand Logo & Status -->
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-2 shrink-0">
          <GripVertical class="w-4 h-4 text-slate-300 dark:text-slate-700 cursor-grab active:cursor-grabbing hover:text-slate-400 dark:hover:text-slate-500 transition-colors" />
          <div class="w-14 h-14 bg-background border border-border rounded-xl flex items-center justify-center p-2 shadow-sm overflow-hidden group-hover:scale-105 transition-transform duration-300">
            <img 
              :src="brand.logo || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80'" 
              :alt="decodeHtmlEntities(brand.name)" 
              class="w-full h-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-300" 
            />
          </div>
        </div>

        <div class="flex items-center gap-2 bg-muted/50 px-3 py-1 rounded-full border border-border/60">
          <span :class="cn(
            'w-2 h-2 rounded-full ring-4',
            brand.is_active !== false 
              ? 'bg-emerald-500 ring-emerald-500/10' 
              : 'bg-muted-foreground/30 ring-muted-foreground/10'
          )"></span>
          <span class="text-[10px] uppercase font-bold tracking-widest" :class="brand.is_active !== false ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
            {{ brand.is_active !== false ? 'Active' : 'Inactive' }}
          </span>
        </div>
      </div>

      <!-- Name and Slug -->
      <div>
        <h3 class="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
          {{ decodeHtmlEntities(brand.name) }}
        </h3>
        <div class="mt-1 flex items-center gap-2">
          <span class="font-mono text-[10px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60 uppercase tracking-wider font-semibold">
            {{ brand.slug }}
          </span>
        </div>
      </div>

      <!-- Description -->
      <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
        {{ brand.description || 'No description recorded.' }}
      </p>

      <!-- Order & Item count stats -->
      <div class="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
        <div class="flex items-center gap-1.5 text-muted-foreground">
          <Tag class="w-3.5 h-3.5 text-muted-foreground/60" />
          <span class="font-bold text-foreground">{{ brand.productCount || 0 }} Items</span>
        </div>
        <span class="font-mono text-[11px] font-bold text-muted-foreground">
          Order: #{{ brand.display_order || 'Unassigned' }}
        </span>
      </div>
    </div>

    <!-- Card Actions Footer -->
    <div class="mt-5 pt-3 border-t border-border/60 flex items-center justify-between">
      <span class="text-[10px] font-semibold text-muted-foreground">
        ID: #{{ brand.id }}
      </span>

      <div class="flex items-center gap-1">
        <NuxtLink
          v-if="getStorefrontBrandUrl(brand)"
          :to="getStorefrontBrandUrl(brand)!"
          target="_blank"
          rel="noopener noreferrer"
          class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-all cursor-pointer inline-flex items-center justify-center"
          title="View on Storefront"
          aria-label="View brand on storefront"
        >
          <ExternalLink class="w-4 h-4" />
        </NuxtLink>
        <button 
          @click="$emit('view', brand.id)" 
          class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-all cursor-pointer"
          title="View Brand Details"
          aria-label="View brand details"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          @click="$emit('edit', brand.id)"
          class="p-2 text-muted-foreground hover:text-amber-500 hover:bg-muted rounded-lg transition-all cursor-pointer"
          title="Edit Brand"
          aria-label="Edit brand record"
        >
          <Edit2 class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          @click="$emit('toggle-active', brand.id)"
          class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-all cursor-pointer"
          :title="brand.is_active !== false ? 'Deactivate Brand' : 'Activate Brand'"
          :aria-label="brand.is_active !== false ? 'Deactivate brand' : 'Activate brand'"
        >
          <PowerOff v-if="brand.is_active !== false" class="w-4 h-4" />
          <Power v-else class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          @click="$emit('delete', brand.id)"
          class="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-lg transition-all cursor-pointer"
          title="Delete Brand"
          aria-label="Delete brand"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
