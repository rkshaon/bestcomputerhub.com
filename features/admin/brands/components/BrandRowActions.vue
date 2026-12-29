<!-- File: /features/admin/brands/components/BrandRowActions.vue -->
<script setup lang="ts">
import { Eye, Edit2, Trash2, Power, PowerOff, ExternalLink } from 'lucide-vue-next';

defineProps<{
  canEdit: boolean;
  canDelete: boolean;
  isActive: boolean;
  storefrontUrl: string | null;
}>();

defineEmits<{
  (e: 'view'): void;
  (e: 'edit'): void;
  (e: 'toggle-active'): void;
  (e: 'delete'): void;
}>();
</script>

<template>
  <div class="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
    <NuxtLink
      v-if="storefrontUrl"
      :to="storefrontUrl"
      target="_blank"
      rel="noopener noreferrer"
      class="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-md transition-all cursor-pointer inline-flex items-center justify-center"
      title="View on Storefront"
      aria-label="View brand on storefront"
    >
      <ExternalLink class="w-3.5 h-3.5" />
    </NuxtLink>
    <button 
      type="button"
      @click="$emit('view')" 
      class="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-md transition-all cursor-pointer"
      title="View Brand Details"
      aria-label="View brand details"
    >
      <Eye class="w-3.5 h-3.5" />
    </button>
    <button
      v-if="canEdit"
      type="button"
      @click="$emit('edit')"
      class="p-1.5 text-muted-foreground hover:text-yellow-500 hover:bg-muted rounded-md transition-all cursor-pointer"
      title="Edit Brand"
      aria-label="Edit brand record"
    >
      <Edit2 class="w-3.5 h-3.5" />
    </button>
    <button
      v-if="canEdit"
      type="button"
      @click="$emit('toggle-active')"
      class="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-md transition-all cursor-pointer"
      :title="isActive ? 'Deactivate Brand' : 'Activate Brand'"
      :aria-label="isActive ? 'Deactivate brand' : 'Activate brand'"
    >
      <PowerOff v-if="isActive" class="w-3.5 h-3.5" />
      <Power v-else class="w-3.5 h-3.5" />
    </button>
    <button
      v-if="canDelete"
      type="button"
      @click="$emit('delete')"
      class="p-1.5 text-muted-foreground hover:text-destructive hover:bg-muted rounded-md transition-all cursor-pointer"
      title="Delete Brand"
      aria-label="Delete brand"
    >
      <Trash2 class="w-3.5 h-3.5" />
    </button>
  </div>
</template>
