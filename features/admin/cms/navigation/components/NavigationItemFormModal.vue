<!-- File: /features/admin/cms/navigation/components/NavigationItemFormModal.vue -->
<script setup lang="ts">
import { Loader2, AlertCircle, FileText, Globe, X, Check } from 'lucide-vue-next';
import type { CmsPage, NavigationLinkType } from '@/types/cms';
import type { ItemFormState, ParentSelectOption, PageSummary } from '@/features/admin/cms/navigation/types';
import { formatPageSlugPath } from '@/features/admin/cms/navigation/composables/useNavigationPageResolver';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isOpen: boolean;
  isEditing: boolean;
  subtitle: string;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  parentOptions: ParentSelectOption[];
  selectedPageSummary: PageSummary | null;
  pages: CmsPage[];
  pagesLoading: boolean;
  pagesError: string | null;
  pagesHasMore: boolean;
  pagesFetchingNext: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'link-type-change', type: NavigationLinkType): void;
  (e: 'select-page', page: CmsPage): void;
  (e: 'clear-page'): void;
  (e: 'ensure-pages'): void;
  (e: 'retry-pages'): void;
  (e: 'load-more-pages'): void;
}>();

const form = defineModel<ItemFormState>('form', { required: true });
const isPagePickerOpen = defineModel<boolean>('pagePickerOpen', { required: true });
const pageSearchQuery = defineModel<string>('pageSearch', { required: true });

const togglePagePicker = () => {
  const next = !isPagePickerOpen.value;
  isPagePickerOpen.value = next;
  if (next) emit('ensure-pages');
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="isEditing ? 'Edit Navigation Item' : 'Add Navigation Item'"
    :subtitle="subtitle"
    max-width="max-w-xl"
    @close="$emit('close')"
  >
    <div class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div v-if="isLoading" class="p-10 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-medium">Loading navigation item details...</p>
      </div>

      <form v-else id="navigation-item-form" class="flex-1 min-h-0 overflow-y-auto p-6 space-y-4" @submit.prevent="$emit('submit')">
        <div v-if="error" class="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-xs text-destructive flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ error }}</span>
        </div>

        <!-- Label -->
        <div class="space-y-1.5">
          <label for="nav-item-label" class="text-xs font-bold text-foreground">Label *</label>
          <input
            id="nav-item-label"
            v-model="form.label"
            type="text"
            placeholder="e.g. About Us"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <!-- Parent Item (Cycle-safe options) -->
        <div class="space-y-1.5">
          <label for="nav-item-parent" class="text-xs font-bold text-foreground">Parent Item</label>
          <select
            id="nav-item-parent"
            v-model="form.parent"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option :value="null">Top-level (Root)</option>
            <option
              v-for="opt in parentOptions"
              :key="opt.id"
              :value="opt.id"
            >
              {{ `${'— '.repeat(opt.depth)}${opt.label}` }}
            </option>
          </select>
          <p v-if="isEditing" class="text-[11px] text-muted-foreground">
            This item and its descendants are excluded to prevent circular hierarchies.
          </p>
        </div>

        <!-- Link Type Switcher -->
        <div class="space-y-1.5">
          <span class="text-xs font-bold text-foreground block">Link Type *</span>
          <div class="grid grid-cols-2 gap-2 p-1 bg-muted/40 border border-border rounded-xl">
            <button
              type="button"
              @click="$emit('link-type-change', 'PAGE')"
              :class="[
                'h-9 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                form.link_type === 'PAGE'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              ]"
            >
              <FileText class="w-3.5 h-3.5" />
              <span>CMS Page</span>
            </button>
            <button
              type="button"
              @click="$emit('link-type-change', 'EXTERNAL')"
              :class="[
                'h-9 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                form.link_type === 'EXTERNAL'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              ]"
            >
              <Globe class="w-3.5 h-3.5" />
              <span>External URL</span>
            </button>
          </div>
        </div>

        <!-- CMS Page Picker (link_type === 'PAGE') -->
        <div v-if="form.link_type === 'PAGE'" class="space-y-2.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-foreground">Target CMS Page *</label>
            <button
              v-if="form.page"
              type="button"
              class="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              @click="togglePagePicker"
            >
              {{ isPagePickerOpen ? 'Hide list' : 'Change page' }}
            </button>
          </div>

          <!-- Selected Page Preview Card -->
          <div
            v-if="form.page"
            class="p-3 rounded-xl border border-primary/30 bg-primary/5 flex items-center justify-between gap-2"
          >
            <div class="min-w-0">
              <p class="text-xs font-bold text-foreground truncate">
                {{ selectedPageSummary ? selectedPageSummary.title : `CMS Page #${form.page}` }}
              </p>
              <p v-if="selectedPageSummary" class="text-[11px] font-mono text-muted-foreground truncate">
                {{ formatPageSlugPath(selectedPageSummary.slug) || '—' }}
              </p>
            </div>
            <button
              type="button"
              @click="$emit('clear-page')"
              class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition-colors cursor-pointer shrink-0"
              title="Clear selected page"
              aria-label="Clear selected page"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- Searchable Paginated CMS Page List -->
          <div v-if="isPagePickerOpen || !form.page" class="border border-border rounded-xl bg-background overflow-hidden">
            <div class="p-2.5 border-b border-border bg-muted/20">
              <UiSearchInput
                v-model="pageSearchQuery"
                placeholder="Search CMS pages by title or slug..."
                class="w-full"
              />
            </div>

            <div class="max-h-56 overflow-y-auto divide-y divide-border/60">
              <div v-if="pagesLoading && pages.length === 0" class="py-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 class="w-4 h-4 animate-spin text-primary" />
                <span>Loading CMS pages...</span>
              </div>

              <div v-else-if="pagesError && pages.length === 0" class="p-4 text-center space-y-2">
                <p class="text-xs text-destructive font-medium">{{ pagesError }}</p>
                <UiButton type="button" variant="outline" size="sm" class="h-7 text-xs" @click="$emit('retry-pages')">
                  Retry
                </UiButton>
              </div>

              <div v-else-if="pages.length === 0" class="py-8 px-4 text-center text-xs text-muted-foreground">
                No matching CMS pages found.
              </div>

              <template v-else>
                <button
                  v-for="page in pages"
                  :key="page.id"
                  type="button"
                  @click="$emit('select-page', page)"
                  :class="[
                    'w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer',
                    Number(form.page) === Number(page.id)
                      ? 'bg-primary/10 text-foreground'
                      : 'hover:bg-muted/60 text-foreground'
                  ]"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="text-xs font-bold truncate">{{ page.title }}</span>
                      <span
                        :class="[
                          'px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border shrink-0',
                          page.live
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                        ]"
                      >
                        {{ page.live ? 'Published' : 'Draft' }}
                      </span>
                    </div>
                    <p class="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                      {{ formatPageSlugPath(page.slug) || '—' }}
                    </p>
                  </div>
                  <Check
                    v-if="Number(form.page) === Number(page.id)"
                    class="w-4 h-4 text-primary shrink-0"
                  />
                </button>

                <UiInfiniteScroll
                  :has-more="pagesHasMore"
                  :is-loading="pagesFetchingNext"
                  :error="pagesError"
                  end-text="All CMS pages loaded"
                  @load-more="$emit('load-more-pages')"
                  @retry="$emit('load-more-pages')"
                />
              </template>
            </div>
          </div>
        </div>

        <!-- External URL Input (link_type === 'EXTERNAL') -->
        <div v-else class="space-y-1.5">
          <label for="nav-item-external-url" class="text-xs font-bold text-foreground">External URL *</label>
          <input
            id="nav-item-external-url"
            v-model="form.external_url"
            type="text"
            placeholder="/blog/ or https://example.com/support"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p class="text-[11px] text-muted-foreground">
            Enter an internal path starting with <span class="font-mono">/</span> (for example, <span class="font-mono">/blog/</span>) or a full external URL (for example, <span class="font-mono">https://example.com/support</span>).
          </p>
        </div>

        <!-- Flags -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label class="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors">
            <input
              v-model="form.is_visible"
              type="checkbox"
              class="w-4 h-4 rounded border-input accent-primary cursor-pointer"
            />
            <div>
              <p class="text-xs font-bold text-foreground">Visible</p>
              <p class="text-[11px] text-muted-foreground">Show in public navigation</p>
            </div>
          </label>

          <label class="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors">
            <input
              v-model="form.open_in_new_tab"
              type="checkbox"
              class="w-4 h-4 rounded border-input accent-primary cursor-pointer"
            />
            <div>
              <p class="text-xs font-bold text-foreground">Open in New Tab</p>
              <p class="text-[11px] text-muted-foreground">Add target="_blank"</p>
            </div>
          </label>
        </div>
      </form>

      <div class="flex items-center justify-end gap-2 px-6 py-4 border-t border-border bg-card shrink-0">
        <UiButton
          type="button"
          variant="outline"
          class="h-10 px-4 text-xs font-semibold rounded-xl"
          @click="$emit('close')"
          :disabled="isSubmitting"
        >
          Cancel
        </UiButton>
        <UiButton
          type="submit"
          form="navigation-item-form"
          class="h-10 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm"
          :disabled="isSubmitting || isLoading"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin mr-1.5" />
          <span>{{ isEditing ? 'Save Changes' : 'Add Item' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
