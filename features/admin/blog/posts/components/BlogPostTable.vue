<!-- File: /features/admin/blog/posts/components/BlogPostTable.vue -->
<script setup lang="ts">
import { Pencil, Trash2, Eye, EyeOff, X, ExternalLink } from 'lucide-vue-next';
import { formatBlogDate as formatDate, getStorefrontBlogUrl } from '@/utils/blogPost';
import type { BlogPostItem } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiCard from '@/components/ui/UiCard.vue';
import UiButton from '@/components/ui/Button.vue';

/**
 * Posts table of the admin blog list with its per-row actions. Display only:
 * the page owns the data, the permission checks and the action handlers.
 */
defineProps<{
  posts: BlogPostItem[];
  loading: boolean;
  hasActiveFilters: boolean;
  canViewPost: boolean;
  canEditPost: boolean;
  canDeletePost: boolean;
  canPublishPost: boolean;
  canUnpublishPost: boolean;
  isPublishing: number | null;
  isUnpublishing: number | null;
}>();

const emit = defineEmits<{
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'publish', post: BlogPostItem): void;
  (e: 'unpublish', post: BlogPostItem): void;
  (e: 'delete', post: BlogPostItem): void;
  (e: 'clear-filters'): void;
}>();

const tableColumns: UiTableColumn<BlogPostItem>[] = [
  { key: 'featured_image', label: 'Image', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'title', label: 'Title', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'author', label: 'Author', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'published_at', label: 'Published Date', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'created_at', label: 'Created Date', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'actions', label: 'Actions', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-2.5 text-right' },
];
</script>

<template>
  <UiCard class="p-0 rounded-xl overflow-hidden">
    <UiTable :columns="tableColumns" :data="posts" :loading="loading">
      <template #cell-featured_image="{ item: post }">
        <img v-if="post.featured_image" :src="post.featured_image" :alt="post.featured_image_alt_text || post.title" class="w-12 h-12 object-cover rounded-lg" />
        <span v-else class="text-muted-foreground">—</span>
      </template>
      <template #cell-author="{ item: post }">
        {{ post.author ? (post.author.full_name || post.author.username || '—') : '—' }}
      </template>
      <template #cell-published_at="{ item: post }">
        {{ formatDate(post.published_at) }}
      </template>
      <template #cell-created_at="{ item: post }">
        {{ formatDate(post.created_at) }}
      </template>
      <template #cell-actions="{ item: post }">
        <div class="flex items-center justify-end gap-1">
          <!-- View on Storefront -->
          <NuxtLink
            :to="getStorefrontBlogUrl(post)"
            target="_blank"
            rel="noopener noreferrer"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
            title="View on Storefront"
            aria-label="View on Storefront"
          >
            <ExternalLink class="w-4 h-4" />
          </NuxtLink>

          <!-- View Blog Post Details -->
          <UiButton
            v-if="canViewPost"
            @click="emit('view', post.id)"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors inline-flex items-center justify-center"
            title="View Blog Post"
            aria-label="View blog post"
          >
            <Eye class="w-4 h-4" />
            <span class="sr-only">View</span>
          </UiButton>

          <!-- Edit Blog Post -->
          <UiButton
            v-if="canEditPost"
            @click="emit('edit', post.id)"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors inline-flex items-center justify-center"
            title="Edit Blog Post"
            aria-label="Edit blog post"
          >
            <Pencil class="w-4 h-4 text-primary" />
            <span class="sr-only">Edit</span>
          </UiButton>

          <!-- Unpublish Blog Post -->
          <UiButton
            v-if="post.status === 'PUBLISHED' && canUnpublishPost"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-amber-500 hover:bg-muted rounded-lg transition-colors inline-flex items-center justify-center"
            title="Unpublish Blog Post"
            aria-label="Unpublish blog post"
            :disabled="isUnpublishing === post.id"
            @click="emit('unpublish', post)"
          >
            <span v-if="isUnpublishing === post.id" class="animate-spin border-2 border-amber-500/30 border-t-amber-500 rounded-full w-4 h-4"></span>
            <EyeOff v-else class="w-4 h-4 text-amber-500" />
            <span class="sr-only">Unpublish</span>
          </UiButton>

          <!-- Publish Blog Post -->
          <UiButton
            v-if="post.status !== 'PUBLISHED' && canPublishPost"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-emerald-500 hover:bg-muted rounded-lg transition-colors inline-flex items-center justify-center"
            title="Publish Blog Post"
            aria-label="Publish blog post"
            :disabled="isPublishing === post.id"
            @click="emit('publish', post)"
          >
            <span v-if="isPublishing === post.id" class="animate-spin border-2 border-emerald-500/30 border-t-emerald-500 rounded-full w-4 h-4"></span>
            <Eye class="w-4 h-4 text-emerald-500" />
            <span class="sr-only">Publish</span>
          </UiButton>

          <!-- Delete Blog Post -->
          <UiButton
            v-if="canDeletePost"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-rose-500 hover:bg-muted rounded-lg transition-colors inline-flex items-center justify-center"
            title="Delete Blog Post"
            aria-label="Delete blog post"
            @click="emit('delete', post)"
          >
            <Trash2 class="w-4 h-4 text-rose-500" />
            <span class="sr-only">Delete</span>
          </UiButton>
        </div>
      </template>
      <template #empty>
        <div class="text-center py-8 text-muted-foreground space-y-3">
          <p>No blog posts found.</p>
          <UiButton
            v-if="hasActiveFilters"
            variant="outline"
            size="sm"
            @click="emit('clear-filters')"
            class="text-xs cursor-pointer gap-1.5"
          >
            <X class="w-3.5 h-3.5" />
            <span>Clear Filters</span>
          </UiButton>
        </div>
      </template>
    </UiTable>
  </UiCard>
</template>
