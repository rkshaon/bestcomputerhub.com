<!-- File: /features/admin/brands/components/BrandViewModal.vue -->
<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { Brand } from '@/types';

defineProps<{
  isOpen: boolean;
  brand: Brand | null;
}>();

defineEmits<{
  (e: 'close'): void;
}>();
</script>

<template>
  <UiAdminModal :is-open="isOpen && !!brand" max-width="max-w-lg" :show-close-button="false" @close="$emit('close')">
    <div v-if="brand" class="w-full relative overflow-hidden flex flex-col cursor-default">
      
      <!-- Header Banner -->
      <div class="p-8 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400">Brand Details</span>
          <h3 class="text-2xl font-display font-black tracking-tight mt-0.5">View Brand</h3>
        </div>
        <button @click="$emit('close')" class="w-10 h-10 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Profile Metadata Container -->
      <div class="p-8 space-y-6 overflow-y-auto max-h-[60vh]">
        
        <div class="flex items-center gap-5 p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/85">
          <div class="w-20 h-20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-center p-3 shadow-md overflow-hidden shrink-0">
            <img :src="brand.logo || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80'" :alt="decodeHtmlEntities(brand.name)" class="w-full h-full object-contain" />
          </div>
          <div>
            <h4 class="text-lg font-black font-display tracking-tight text-slate-900 dark:text-slate-100 leading-tight">{{ brand.name }}</h4>
            <p class="text-xs font-mono text-primary font-bold mt-1 uppercase tracking-wider">{{ brand.slug }}</p>
            <div class="flex items-center gap-1.5 mt-2">
              <span :class="cn(
                'w-1.5 h-1.5 rounded-full',
                brand.is_active !== false ? 'bg-emerald-500' : 'bg-slate-400'
              )"></span>
              <span class="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                {{ brand.is_active !== false ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Technical Specs -->
        <div class="space-y-4">
          <p class="text-[10px] uppercase font-bold tracking-widest text-slate-400">Description</p>
          <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-900 italic">
            {{ brand.description || 'No description available.' }}
          </p>

          <div class="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-900">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Brand ID</span>
              <span class="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">{{ brand.id }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Mapped Products</span>
              <span class="text-xs font-mono font-extrabold text-slate-900 dark:text-white">{{ brand.productCount || 0 }} products</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Display Order</span>
              <span class="text-xs font-mono font-bold text-slate-900 dark:text-white">{{ brand.display_order || 'Unassigned' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer Control -->
      <div class="p-8 border-t border-slate-100 dark:border-slate-900 flex items-center justify-end bg-slate-50/50 dark:bg-slate-900/50">
        <button 
          @click="$emit('close')" 
          class="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-6 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </UiAdminModal>
</template>
