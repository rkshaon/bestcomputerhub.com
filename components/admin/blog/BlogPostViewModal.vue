<!-- File: /components/admin/blog/BlogPostViewModal.vue -->
<script setup lang="ts">
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Loader2,
  Pencil,
  Tag,
  User as UserIcon,
  X
} from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import { formatBlogDate as formatDate, getStorefrontBlogUrl } from '@/utils/blogPost';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { BlogPostItem } from '@/types';

/**
 * Read-only details of a blog post. Display only: the page owns the modal
 * state, loads the post and handles `close` and `edit`.
 */
interface MappedItem {
  id: number | string;
  name: string;
  slug?: string;
}

defineProps<{
  isOpen: boolean;
  isResolving: boolean;
  post: BlogPostItem | null;
  canEdit: boolean;
  categories: MappedItem[];
  tags: MappedItem[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'edit', id: BlogPostItem['id']): void;
}>();
</script>

<template>
<!-- View Blog Post Modal (Read-Only) -->
<UiAdminModal 
  :is-open="isOpen" 
  max-width="max-w-3xl" 
  :show-close-button="false" 
  @close="emit('close')"
>
  <div class="w-full relative overflow-hidden flex flex-col cursor-default">
    <!-- Header Banner -->
    <div class="px-6 py-5 border-b border-border flex items-center justify-between shrink-0 bg-muted/20">
      <div>
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-muted-foreground">Blog Post Details</span>
        <h3 class="text-xl font-display font-extrabold tracking-tight text-foreground mt-0.5">
          {{ isResolving ? 'Loading Blog Post...' : (decodeHtmlEntities(post?.title) || 'Blog Post Details') }}
        </h3>
      </div>
      <div class="flex items-center gap-2">
        <NuxtLink 
          v-if="!isResolving && post"
          :to="getStorefrontBlogUrl(post)"
          target="_blank"
          rel="noopener noreferrer"
          class="h-9 px-3.5 border border-input bg-background hover:bg-muted text-foreground rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          title="View on Storefront"
        >
          <ExternalLink class="w-3.5 h-3.5" />
          <span>Storefront</span>
        </NuxtLink>
        <button 
          v-if="!isResolving && post && canEdit"
          type="button"
          @click="emit('edit', post.id)"
          class="h-9 px-3.5 border border-input bg-background hover:bg-muted text-foreground rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Edit Blog Post"
        >
          <Pencil class="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
        <button 
          type="button"
          @click="emit('close')" 
          aria-label="Close dialog"
          class="w-9 h-9 border border-input rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Resolving / Loading State -->
    <div v-if="isResolving" class="p-12 flex flex-col items-center justify-center gap-3 text-center">
      <Loader2 class="w-8 h-8 animate-spin text-primary" />
      <p class="text-xs font-semibold text-muted-foreground">Retrieving blog post details & metadata...</p>
    </div>

    <!-- Error / Not Found State -->
    <div v-else-if="!post" class="p-12 flex flex-col items-center justify-center gap-3 text-center">
      <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
        <AlertCircle class="w-6 h-6" />
      </div>
      <p class="text-sm font-bold text-foreground">Blog Post Details Not Available</p>
      <p class="text-xs text-muted-foreground">Could not load the requested blog post from the server.</p>
      <button 
        type="button"
        @click="emit('close')"
        class="mt-2 h-9 px-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer"
      >
        Close
      </button>
    </div>

    <!-- Read-Only Content Container -->
    <div v-else class="flex flex-col overflow-hidden">
      <!-- Scrollable Modal Body -->
      <div class="p-6 sm:p-8 space-y-6 overflow-y-auto max-h-[70vh]">
        <!-- Hero Card (Image, Title, Mapped Categories Chips immediately after title, Slug, Status) -->
        <div class="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-5 bg-muted/40 rounded-2xl border border-border">
          <div class="w-24 h-24 sm:w-28 sm:h-28 bg-background border border-border rounded-xl flex items-center justify-center p-1.5 shadow-xs overflow-hidden shrink-0 relative">
            <img 
              v-if="post.featured_image"
              :src="post.featured_image" 
              :alt="post.featured_image_alt_text || post.title" 
              class="w-full h-full object-cover rounded-lg"
              @error="($event.target as HTMLImageElement).src = 'https://placehold.co/600x400/f8fafc/64748b?text=No+Image'"
            />
            <div v-else class="flex flex-col items-center justify-center text-muted-foreground gap-1">
              <FileText class="w-8 h-8 text-muted-foreground/50" />
              <span class="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70">No Image</span>
            </div>
          </div>

          <div class="flex-1 min-w-0 space-y-2 w-full">
            <!-- Post Title -->
            <h4 class="text-lg sm:text-xl font-bold font-display tracking-tight text-foreground leading-snug">
              {{ decodeHtmlEntities(post.title) }}
            </h4>

            <!-- Mapped Categories Chips (Immediately after Post Title) -->
            <div 
              v-if="categories.length > 0" 
              class="flex flex-wrap items-center gap-1.5 pt-0.5"
            >
              <span
                v-for="cat in categories"
                :key="cat.id"
                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20 max-w-[240px] truncate"
                :title="decodeHtmlEntities(cat.name)"
              >
                <Layers class="w-3 h-3 shrink-0 text-primary/70" />
                <span class="truncate">{{ decodeHtmlEntities(cat.name) }}</span>
              </span>
            </div>

            <!-- Slug and Status Context -->
            <div class="flex items-center gap-2 flex-wrap text-xs pt-1">
              <span class="font-mono text-primary font-bold bg-primary/10 px-2 py-0.5 rounded text-[11px]">
                /{{ post.slug }}
              </span>
              <div class="flex items-center gap-1.5 ml-auto">
                <span :class="cn(
                  'w-2 h-2 rounded-full',
                  post.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-amber-500'
                )"></span>
                <span :class="cn(
                  'text-[10px] font-bold uppercase tracking-wider',
                  post.status === 'PUBLISHED' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                )">
                  {{ post.status || 'DRAFT' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Core Metadata Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3.5 bg-muted/20 border border-border rounded-xl space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Post ID</span>
            <p class="text-base font-bold text-foreground font-mono">
              #{{ post.id }}
            </p>
          </div>

          <div class="p-3.5 bg-muted/20 border border-border rounded-xl space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Author</span>
            <div class="flex items-center gap-1.5 mt-0.5">
              <UserIcon class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <p class="text-xs font-bold text-foreground truncate" :title="post.author?.full_name || post.author?.username || 'Unassigned'">
                {{ post.author?.full_name || post.author?.username || 'Unassigned' }}
              </p>
            </div>
          </div>

          <div class="p-3.5 bg-muted/20 border border-border rounded-xl space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Published Date</span>
            <p class="text-xs font-bold text-foreground font-mono">
              {{ formatDate(post.published_at) }}
            </p>
          </div>

          <div class="p-3.5 bg-muted/20 border border-border rounded-xl space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Created Date</span>
            <p class="text-xs font-bold text-foreground font-mono">
              {{ formatDate(post.created_at) }}
            </p>
          </div>
        </div>

        <!-- Categorization & Tags Taxonomy Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- Assigned Categories -->
          <div class="p-4 bg-muted/20 border border-border rounded-xl space-y-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Assigned Categories</span>
            <div v-if="categories.length > 0" class="flex flex-wrap gap-1.5 mt-1">
              <span 
                v-for="cat in categories" 
                :key="cat.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-lg text-xs font-medium"
              >
                <Layers class="w-3 h-3" />
                <span>{{ decodeHtmlEntities(cat.name) }}</span>
                <span v-if="cat.slug" class="text-[10px] font-mono text-primary/70">/{{ cat.slug }}</span>
              </span>
            </div>
            <p v-else class="text-xs text-muted-foreground italic mt-1">No categories assigned.</p>
          </div>

          <!-- Assigned Tags -->
          <div class="p-4 bg-muted/20 border border-border rounded-xl space-y-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Assigned Tags</span>
            <div v-if="tags.length > 0" class="flex flex-wrap gap-1.5 mt-1">
              <span 
                v-for="tag in tags" 
                :key="tag.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted text-muted-foreground border border-border rounded-lg text-xs font-medium"
              >
                <Tag class="w-3 h-3 text-muted-foreground/70" />
                <span>{{ decodeHtmlEntities(tag.name) }}</span>
              </span>
            </div>
            <p v-else class="text-xs text-muted-foreground italic mt-1">No tags assigned.</p>
          </div>
        </div>

        <!-- Excerpt / Summary (if available) -->
        <div v-if="post.excerpt" class="space-y-1.5 pt-2 border-t border-border/60">
          <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Summary Excerpt</span>
          <div class="p-3.5 rounded-xl bg-muted/30 border border-border text-xs text-foreground font-medium leading-relaxed italic">
            {{ post.excerpt }}
          </div>
        </div>

        <!-- Post Body Content (Read-Only Rich Text) -->
        <div class="space-y-1.5 pt-4 border-t border-border/60">
          <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Formatted Post Body</span>
          <div class="prose prose-sm prose-slate dark:prose-invert max-w-none text-xs text-foreground bg-muted/20 p-4 rounded-xl border border-border font-normal leading-relaxed max-h-72 overflow-y-auto">
            <div v-if="post.content" v-html="post.content"></div>
            <p v-else class="text-xs text-muted-foreground italic m-0">No post body content provided.</p>
          </div>
        </div>

        <!-- SEO Metadata Section -->
        <div class="space-y-3 pt-4 border-t border-border/60">
          <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Globe class="w-3.5 h-3.5 text-primary" />
            <span>Search Engine Optimization (SEO)</span>
          </span>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3 bg-muted/20 border border-border rounded-xl space-y-1">
              <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">SEO Title</span>
              <p class="text-xs font-semibold text-foreground">
                {{ post.seo_title || decodeHtmlEntities(post.title) || '—' }}
              </p>
            </div>

            <div class="p-3 bg-muted/20 border border-border rounded-xl space-y-1">
              <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Focus Keyword</span>
              <p class="text-xs font-semibold text-foreground">
                {{ post.seo_focus_keyword || '—' }}
              </p>
            </div>
          </div>

          <div class="p-3 bg-muted/20 border border-border rounded-xl space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Meta Description</span>
            <p class="text-xs font-normal text-foreground leading-relaxed">
              {{ post.seo_description || '—' }}
            </p>
          </div>

          <!-- Indexing Directives -->
          <div class="flex items-center gap-3 pt-1">
            <span :class="cn(
              'px-2.5 py-1 rounded-md text-[11px] font-bold border',
              post.seo_noindex 
                ? 'bg-destructive/10 text-destructive border-destructive/20' 
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
            )">
              {{ post.seo_noindex ? 'Noindex (Excluded)' : 'Indexable' }}
            </span>
            <span :class="cn(
              'px-2.5 py-1 rounded-md text-[11px] font-bold border',
              post.seo_nofollow 
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' 
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
            )">
              {{ post.seo_nofollow ? 'Nofollow (Links Suppressed)' : 'Follow Links' }}
            </span>
          </div>
        </div>

        <!-- Audit & Governance -->
        <div class="pt-4 border-t border-border space-y-2.5 text-xs">
          <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Audit & Governance</span>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="space-y-0.5">
              <span class="text-[10px] text-muted-foreground font-semibold">Created At</span>
              <p class="font-mono text-[11px] text-foreground">{{ formatDate(post.created_at) }}</p>
            </div>
            <div class="space-y-0.5">
              <span class="text-[10px] text-muted-foreground font-semibold">Published At</span>
              <p class="font-mono text-[11px] text-foreground">{{ formatDate(post.published_at) }}</p>
            </div>
            <div class="space-y-0.5">
              <span class="text-[10px] text-muted-foreground font-semibold">Author</span>
              <p class="font-mono text-[11px] text-foreground">{{ post.author?.username || '—' }}</p>
            </div>
            <div class="space-y-0.5">
              <span class="text-[10px] text-muted-foreground font-semibold">Alt Text</span>
              <p class="font-mono text-[11px] text-foreground truncate" :title="post.featured_image_alt_text || 'None'">
                {{ post.featured_image_alt_text || 'None' }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer Control -->
      <div class="px-6 py-4 border-t border-border flex items-center justify-end gap-3 bg-muted/20">
        <button 
          type="button"
          @click="emit('close')" 
          class="h-9 px-5 bg-foreground text-background hover:bg-foreground/90 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</UiAdminModal>
</template>
