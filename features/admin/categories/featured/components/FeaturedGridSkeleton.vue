<!-- File: /features/admin/categories/featured/components/FeaturedGridSkeleton.vue -->
<template>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    <div v-for="i in 6" :key="i" class="bg-card border border-border rounded-2xl p-5 space-y-4 animate-pulse">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-muted"></div>
        <div class="space-y-2 flex-1">
          <div class="h-4 bg-muted rounded w-2/3"></div>
          <div class="h-3 bg-muted rounded w-1/3"></div>
        </div>
      </div>
    </div>
  </div>
</template>
