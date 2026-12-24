<!-- File: /features/admin/cms/pages/components/CmsPageViewModal.vue -->
<script setup lang="ts">
import { Edit2, FileText, Globe, Send, EyeOff } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import type { CmsPage, CmsPageDetail, PageSectionItem } from '@/types/cms';
import { formatPageSlugPath, getPageStatusKey, getPageStatusLabel } from '../helpers';
import CmsSectionPreviewCard from './CmsSectionPreviewCard.vue';

defineProps<{
  isOpen: boolean;
  page: CmsPageDetail | null | undefined;
  viewSections: PageSectionItem[];
  canEdit: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'edit', id: CmsPage['id']): void;
  (e: 'publish', page: CmsPageDetail): void;
  (e: 'unpublish', page: CmsPageDetail): void;
}>();
</script>

<template>
  <!-- View Details Modal -->
  <UiAdminModal
    :is-open="isOpen"
    title="CMS Page Preview & Details"
    subtitle="Complete preview of page content and configuration."
    max-width="max-w-4xl"
    @close="$emit('close')"
  >
    <div v-if="page" class="p-6 space-y-5 text-xs max-h-[80vh] overflow-y-auto">
      <!-- Page Overview Header -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/20 p-4 rounded-2xl border border-border">
        <div>
          <p class="text-muted-foreground uppercase font-bold text-[10px]">Page Title</p>
          <p class="text-xs font-bold text-foreground mt-0.5 truncate">{{ page.title }}</p>
        </div>
        <div>
          <p class="text-muted-foreground uppercase font-bold text-[10px]">Public URL</p>
          <p class="text-xs font-mono text-primary mt-0.5 truncate">{{ formatPageSlugPath(page.slug) || '—' }}</p>
        </div>
        <div>
          <p class="text-muted-foreground uppercase font-bold text-[10px]">Status</p>
          <div class="mt-0.5">
            <span
              class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold capitalize"
              :class="getPageStatusKey(page) === 'published' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : getPageStatusKey(page) === 'archived' ? 'bg-muted text-muted-foreground' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'"
            >
              {{ getPageStatusLabel(page) }}
            </span>
          </div>
        </div>
        <div>
          <p class="text-muted-foreground uppercase font-bold text-[10px]">Template</p>
          <p class="font-mono text-xs text-foreground mt-0.5">{{ page.template_key || 'blank' }}</p>
        </div>
      </div>

      <!-- SEO Metadata Info if available -->
      <div v-if="page.seo_title || page.seo_description || page.seo_noindex" class="p-3 bg-muted/10 rounded-xl border border-border/60 text-xs space-y-1">
        <p v-if="page.seo_title" class="text-foreground text-[11px]"><strong class="text-muted-foreground font-semibold">SEO Title:</strong> {{ page.seo_title }}</p>
        <p v-if="page.seo_description" class="text-muted-foreground text-[11px]"><strong class="text-muted-foreground font-semibold">SEO Description:</strong> {{ page.seo_description }}</p>
        <p v-if="page.seo_noindex" class="text-amber-600 dark:text-amber-400 text-[11px]"><strong class="font-semibold">Noindex:</strong> hidden from search engines</p>
      </div>

      <!-- Page Content Preview Header -->
      <div class="pt-2 border-t border-border">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-foreground">Page Content Sections</h3>
            <p class="text-[11px] text-muted-foreground">Preview of saved sections in presentation order.</p>
          </div>
          <span class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-muted text-muted-foreground border border-border">
            {{ viewSections.length }} {{ viewSections.length === 1 ? 'Section' : 'Sections' }}
          </span>
        </div>

        <!-- Empty State -->
        <div v-if="viewSections.length === 0" class="py-12 px-6 text-center bg-muted/20 border border-dashed border-border rounded-2xl my-2">
          <FileText class="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
          <h4 class="text-sm font-bold text-foreground">No content sections saved</h4>
          <p class="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            This page currently has no page-specific sections. You can add sections by editing the page.
          </p>
          <UiButton v-if="canEdit" class="mt-4 h-8 px-3.5 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-xs gap-1.5" @click="$emit('edit', page.id)">
            <Edit2 class="w-3 h-3" />
            <span>Edit Page Content</span>
          </UiButton>
        </div>

        <!-- Section Previews List -->
        <div v-else class="space-y-4">
          <CmsSectionPreviewCard
            v-for="(sec, idx) in viewSections"
            :key="sec.id"
            :sec="sec"
            :idx="idx"
          />
        </div>
      </div>

      <div class="flex items-center justify-between pt-4 border-t border-border mt-2">
        <div class="flex items-center gap-2">
          <NuxtLink
            v-if="getPageStatusKey(page) === 'published' && formatPageSlugPath(page.slug)"
            :to="formatPageSlugPath(page.slug)"
            target="_blank"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline px-3 py-1.5 rounded-xl hover:bg-primary/5"
          >
            <Globe class="w-3.5 h-3.5" />
            <span>Open Public Page</span>
          </NuxtLink>
        </div>
        <div class="flex items-center gap-2">
          <UiButton v-if="canEdit && !page.archived_at && !page.live" variant="outline" class="h-9 px-4 text-xs font-bold rounded-xl gap-1.5" @click="$emit('publish', page)">
            <Send class="w-3.5 h-3.5" />
            <span>Publish</span>
          </UiButton>
          <UiButton v-if="canEdit && !page.archived_at && page.live" variant="outline" class="h-9 px-4 text-xs font-bold rounded-xl gap-1.5" @click="$emit('unpublish', page)">
            <EyeOff class="w-3.5 h-3.5" />
            <span>Unpublish</span>
          </UiButton>
          <UiButton variant="outline" class="h-9 px-4 text-xs font-semibold rounded-xl" @click="$emit('close')">Close</UiButton>
          <UiButton v-if="canEdit" class="h-9 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-xs gap-1.5" @click="$emit('edit', page.id)">
            <Edit2 class="w-3.5 h-3.5" />
            <span>Edit Page</span>
          </UiButton>
        </div>
      </div>
    </div>
  </UiAdminModal>
</template>
