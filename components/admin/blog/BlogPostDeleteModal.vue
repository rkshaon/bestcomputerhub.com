<!-- File: /components/admin/blog/BlogPostDeleteModal.vue -->
<script setup lang="ts">
import { Loader2, Trash2 } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { BlogPostItem } from '@/types';

/**
 * Confirmation before a blog post is deleted. Display only: the page owns
 * the state, performs the delete on `confirm` and closes on `close`.
 */
defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  isDeleting: boolean;
  post: BlogPostItem | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();
</script>

<template>
<!-- Delete Confirmation Modal -->
<UiAdminModal 
  :is-open="isOpen"
  max-width="max-w-md"
  :show-close-button="false"
  @close="emit('close')"
>
  <div class="p-6 space-y-6">
    <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
      <Trash2 class="w-6 h-6" />
    </div>

    <div>
      <h3 class="text-lg font-bold text-foreground">Confirm Blog Post Deletion</h3>
      <p v-if="isResolving && !post" class="text-xs text-muted-foreground mt-1.5 flex items-center gap-2">
        <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
        <span>Resolving blog post details...</span>
      </p>
      <p v-else class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
        Are you sure you want to delete the blog post <span class="font-bold text-foreground">"{{ decodeHtmlEntities(post?.title || '') }}"</span>? This action is permanent and cannot be undone.
      </p>
    </div>

    <div class="flex items-center justify-end gap-3 pt-2">
      <UiButton 
        variant="outline" 
        class="rounded-xl h-10 px-5 text-xs font-bold cursor-pointer"
        @click="emit('close')"
        :disabled="isDeleting || (isResolving && !post)"
      >
        Cancel
      </UiButton>

      <UiButton 
        class="rounded-xl h-10 px-5 text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2 cursor-pointer"
        @click="emit('confirm')"
        :disabled="isDeleting || (isResolving && !post) || !post"
      >
        <Loader2 v-if="isDeleting" class="w-4 h-4 animate-spin" />
        <Trash2 v-else class="w-3.5 h-3.5" />
        <span>Delete Post</span>
      </UiButton>
    </div>
  </div>
</UiAdminModal>
</template>
