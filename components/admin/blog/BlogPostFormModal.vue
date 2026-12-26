<!-- File: /components/admin/blog/BlogPostFormModal.vue -->
<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import {
  AlertCircle,
  Check,
  ChevronDown,
  FileText,
  Globe,
  Layers,
  Loader2,
  Save,
  Search,
  Trash2,
  Upload,
  User as UserIcon,
  X
} from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import { useAuthStore } from '@/stores/auth';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import type { BlogPostItem, BlogTag, Category, UserItem } from '@/types';
import { BLOG_SUMMARY_MAX_LENGTH } from '@/utils/blogPost';

/**
 * The create / edit blog post modal. The page owns all form state and
 * logic and passes its existing refs and handlers in as one `form` object;
 * this component only renders them. The names are destructured below so the
 * template, including its `ref="..."` bindings, reads exactly as it did
 * inside the page: the template refs resolve to the page's own refs.
 */
export interface BlogPostFormBinding {
  assignedEditCategoryIds: ComputedRef<Set<number>>;
  authStore: ReturnType<typeof useAuthStore>;
  clearModalCategorySelection: () => void;
  closeModalCategoryDropdown: (restoreFocus?: boolean) => void;
  featuredImageFile: Ref<File | null>;
  fileInput: Ref<HTMLInputElement | null>;
  formAuthorId: Ref<number | null>;
  formContent: Ref<string>;
  formError: Ref<string | null>;
  formFeaturedImage: Ref<string>;
  formFeaturedImageAltText: Ref<string>;
  formSelectedCategories: Ref<number[]>;
  formSelectedTags: Ref<number[]>;
  formSeoDescription: Ref<string>;
  formSummary: Ref<string>;
  formSeoFocusKeyword: Ref<string>;
  formSeoNofollow: Ref<boolean>;
  formSeoNoindex: Ref<boolean>;
  formSeoTitle: Ref<string>;
  formTitle: Ref<string>;
  handleAddModalCategories: () => Promise<void>;
  handleFileSelect: (event: Event) => void;
  handleRemoveCategory: (catId: number | string) => Promise<void>;
  handleSavePost: () => Promise<void>;
  isAddingCategories: Ref<boolean>;
  isAuthorFieldVisible: ComputedRef<boolean>;
  isAuthorManuallyModified: Ref<boolean>;
  isLoading: Ref<boolean>;
  isModalCategoryDropdownOpen: Ref<boolean>;
  isOptionsLoading: Ref<boolean>;
  isRemovingCategory: (catId: number | string) => boolean;
  isSaving: Ref<boolean>;
  mappedCategories: ComputedRef<Array<{ id: number; name: string; slug?: string }>>;
  modalCategoryDropdownRef: Ref<HTMLElement | null>;
  modalCategoryDropdownTriggerRef: Ref<HTMLButtonElement | null>;
  modalCategoryPagination: ReturnType<typeof useInfinitePagination<Category>>;
  modalCategorySearchInputRef: Ref<HTMLInputElement | null>;
  modalCategorySearchQuery: Ref<string>;
  modalState: ReturnType<typeof useAdminModalState<BlogPostItem>>;
  pendingCategoryIdsToAdd: Ref<number[]>;
  removeSelectedFile: () => void;
  removingCategoryIds: Ref<number[]>;
  tagsList: Ref<BlogTag[]>;
  toggleCategory: (catId: string | number) => void;
  toggleModalCategoryDropdown: () => Promise<void>;
  toggleTag: (tagId: string | number) => void;
  triggerFileSelect: () => void;
  usersList: Ref<UserItem[]>;
  canEditPost: ComputedRef<boolean>;
}

const props = defineProps<{ form: BlogPostFormBinding }>();

// The `form` object is built once and never replaced, so destructuring it
// once keeps every ref live.
// eslint-disable-next-line vue/no-setup-props-destructure
const {
  assignedEditCategoryIds,
  authStore,
  clearModalCategorySelection,
  closeModalCategoryDropdown,
  featuredImageFile,
  fileInput,
  formAuthorId,
  formContent,
  formError,
  formFeaturedImage,
  formFeaturedImageAltText,
  formSelectedCategories,
  formSelectedTags,
  formSummary,
  formSeoDescription,
  formSeoFocusKeyword,
  formSeoNofollow,
  formSeoNoindex,
  formSeoTitle,
  formTitle,
  handleAddModalCategories,
  handleFileSelect,
  handleRemoveCategory,
  handleSavePost,
  isAddingCategories,
  isAuthorFieldVisible,
  isAuthorManuallyModified,
  isLoading,
  isModalCategoryDropdownOpen,
  isOptionsLoading,
  isRemovingCategory,
  isSaving,
  mappedCategories,
  modalCategoryDropdownRef,
  modalCategoryDropdownTriggerRef,
  modalCategoryPagination,
  modalCategorySearchInputRef,
  modalCategorySearchQuery,
  modalState,
  pendingCategoryIdsToAdd,
  removeSelectedFile,
  removingCategoryIds,
  tagsList,
  toggleCategory,
  toggleModalCategoryDropdown,
  toggleTag,
  triggerFileSelect,
  usersList,
  canEditPost
} = props.form;
</script>

<template>
<!-- Create/Edit Blog Post Modal -->
<UiAdminModal
  :is-open="modalState.isOpen.value && (modalState.isCreate.value || (modalState.isEdit.value && canEditPost && !!modalState.activeEntity.value))"
  max-width="max-w-5xl"
  :show-close-button="false"
  @close="modalState.closeModal()"
>
  <form @submit.prevent="handleSavePost" class="w-full relative overflow-hidden flex flex-col cursor-default">
    <!-- Header -->
    <div class="p-6 border-b border-border flex items-center justify-between">
      <div>
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Blog Management</span>
        <h3 class="text-xl font-display font-black tracking-tight text-foreground mt-0.5">
          {{ modalState.isCreate.value ? 'Create Blog Post' : 'Edit Blog Post' }}
        </h3>
      </div>
      <button 
        type="button" 
        @click="modalState.closeModal()" 
        class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <!-- Body -->
    <div class="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-140px)]">
      <div v-if="formError" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
        <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
        <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Main Column (Title, Content, SEO) -->
        <div class="lg:col-span-2 space-y-6">
          <!-- Title and Content -->
          <div class="space-y-4">
            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Post Title <span class="text-destructive">*</span></label>
              <input 
                v-model="formTitle" 
                type="text" 
                placeholder="Enter post title..." 
                class="w-full h-12 px-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-bold text-sm"
                required
              />

              <!-- Mapped Categories Chips (Immediately after Post Title) -->
              <div 
                v-if="mappedCategories.length > 0" 
                class="flex flex-wrap items-center gap-1.5 pt-1"
              >
                <span
                  v-for="cat in mappedCategories"
                  :key="cat.id"
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20 max-w-[240px]"
                  :title="cat.name"
                >
                  <Layers class="w-3 h-3 shrink-0 text-primary/70" />
                  <span class="truncate">{{ cat.name }}</span>
                  <button
                    v-if="modalState.isCreate.value || canEditPost"
                    type="button"
                    @click="handleRemoveCategory(cat.id)"
                    class="text-primary/70 hover:text-destructive hover:bg-destructive/10 rounded p-0.5 transition-colors cursor-pointer shrink-0 ml-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    :title="`Remove ${cat.name}`"
                    :aria-label="`Remove ${cat.name}`"
                    :disabled="isRemovingCategory(cat.id) || isAddingCategories || isSaving"
                  >
                    <Loader2 v-if="isRemovingCategory(cat.id)" class="w-3 h-3 animate-spin text-destructive" />
                    <X v-else class="w-3 h-3" />
                  </button>
                </span>
              </div>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between ml-1">
                <label for="blog-post-summary" class="text-[10px] uppercase font-bold tracking-widest text-slate-400">Summary (shown on blog cards)</label>
                <span
                  class="text-[10px] font-bold tabular-nums"
                  :class="formSummary.length >= BLOG_SUMMARY_MAX_LENGTH ? 'text-destructive' : 'text-slate-400'"
                >{{ formSummary.length }}/{{ BLOG_SUMMARY_MAX_LENGTH }}</span>
              </div>
              <textarea
                id="blog-post-summary"
                v-model="formSummary"
                rows="3"
                :maxlength="BLOG_SUMMARY_MAX_LENGTH"
                placeholder="A short summary for the blog list. Leave empty to use the start of the post."
                class="w-full p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs resize-none"
              ></textarea>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1 mb-2 block">Formatted Content</label>
              <UiRichTextEditor 
                v-model="formContent" 
                placeholder="Compose the post body content..."
                min-height="min-h-[250px]"
              />
            </div>
          </div>

          <!-- SEO Section -->
          <div class="border-t border-border pt-6 space-y-4">
            <h4 class="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
              <Globe class="w-4 h-4 text-primary" /> Search Engine Optimization
            </h4>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">SEO Meta Title</label>
                <input 
                  v-model="formSeoTitle" 
                  type="text" 
                  placeholder="Leave empty to fallback to Title"
                  class="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs"
                />
              </div>

              <div class="space-y-2">
                <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">SEO Focus Keyword</label>
                <input 
                  v-model="formSeoFocusKeyword" 
                  type="text" 
                  placeholder="Primary search query target"
                  class="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs"
                />
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">SEO Meta Description</label>
              <textarea 
                v-model="formSeoDescription" 
                rows="2" 
                placeholder="Summary snippet for search results list..."
                class="w-full p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs resize-none"
              ></textarea>
            </div>

            <!-- SEO Robot Toggles -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div class="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-900">
                <div>
                  <h4 class="text-xs font-bold">Exclude From Search (Noindex)</h4>
                  <p class="text-[10px] text-slate-400 font-medium">Prevent engines from indexing this post.</p>
                </div>
                <button 
                  type="button"
                  @click="formSeoNoindex = !formSeoNoindex"
                  class="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                  :class="formSeoNoindex ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-800'"
                >
                  <span 
                    class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                    :class="formSeoNoindex ? 'translate-x-5' : 'translate-x-0'"
                  />
                </button>
              </div>

              <div class="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-900">
                <div>
                  <h4 class="text-xs font-bold">Suppress Links (Nofollow)</h4>
                  <p class="text-[10px] text-slate-400 font-medium">Do not pass authority to links inside this post.</p>
                </div>
                <button 
                  type="button"
                  @click="formSeoNofollow = !formSeoNofollow"
                  class="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                  :class="formSeoNofollow ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-800'"
                >
                  <span 
                    class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                    :class="formSeoNofollow ? 'translate-x-5' : 'translate-x-0'"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar Column (Author, Asset, Taxonomy) -->
        <div class="space-y-6">
          <!-- Author Card -->
          <div v-if="isAuthorFieldVisible" class="space-y-4 border border-border p-5 rounded-2xl bg-card">
            <h4 class="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
              <UserIcon class="w-4 h-4 text-primary" /> Authority Designation
            </h4>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Author Identity <span class="text-destructive">*</span></label>
              <select 
                v-model="formAuthorId" 
                @change="isAuthorManuallyModified = true"
                class="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs cursor-pointer"
                :required="isAuthorFieldVisible"
              >
                <option :value="null" disabled>{{ isOptionsLoading ? 'Loading authors...' : 'Select author...' }}</option>
                <option 
                  v-if="formAuthorId && !usersList.some(u => Number(u.id) === Number(formAuthorId)) && authStore.user && String(authStore.user.id) === String(formAuthorId)"
                  :value="formAuthorId"
                >
                  {{ authStore.user.name || authStore.user.email }} (Current User)
                </option>
                <option v-for="user in usersList" :key="user.id" :value="user.id">
                  {{ user.full_name || user.username }}
                </option>
              </select>
            </div>
          </div>

          <!-- Visual Assets Card -->
          <div class="space-y-4 border border-border p-5 rounded-2xl bg-card">
            <h4 class="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
              <FileText class="w-4 h-4 text-primary" /> Visual Assets
            </h4>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Featured Image File</label>
              <div class="flex items-center gap-2">
                <UiButton 
                  type="button" 
                  variant="outline" 
                  class="rounded-xl h-9 px-3 font-bold text-xs border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 w-full flex items-center justify-center gap-2 cursor-pointer"
                  @click="triggerFileSelect"
                >
                  <Upload class="w-3.5 h-3.5 text-primary" />
                  <span>{{ featuredImageFile ? 'Change File' : 'Select File' }}</span>
                </UiButton>
                <input 
                  ref="fileInput"
                  type="file" 
                  accept="image/*"
                  class="hidden" 
                  @change="handleFileSelect" 
                />
                <UiButton
                  v-if="featuredImageFile"
                  type="button"
                  variant="ghost"
                  class="h-9 px-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl shrink-0 cursor-pointer"
                  title="Remove Selected File"
                  @click="removeSelectedFile"
                >
                  <Trash2 class="w-4 h-4" />
                </UiButton>
              </div>
              <p v-if="featuredImageFile" class="text-[10px] font-bold text-emerald-600 truncate ml-1">
                Selected: {{ featuredImageFile.name }}
              </p>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Asset Frame Preview</label>
              <div class="border border-slate-150 dark:border-slate-850 rounded-xl overflow-hidden aspect-video bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-2 relative group">
                <img 
                  v-if="formFeaturedImage" 
                  :src="formFeaturedImage" 
                  :alt="formFeaturedImageAltText" 
                  class="max-w-full max-h-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-105"
                  @error="($event.target as HTMLImageElement).src = 'https://placehold.co/600x400/f8fafc/64748b?text=Invalid+Image+URL'"
                />
                <span v-else class="text-[10px] font-bold uppercase tracking-widest text-slate-400">No Asset Provided</span>
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Alternative Image Text</label>
              <input 
                v-model="formFeaturedImageAltText" 
                type="text" 
                placeholder="Alt description"
                class="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-xs"
              />
            </div>
          </div>

          <!-- Categorizations Card -->
          <div class="space-y-4 border border-border p-5 rounded-2xl bg-card">
            <h4 class="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
              <Layers class="w-4 h-4 text-primary" /> Categorization Domains
            </h4>

            <!-- Assigned Categories Multi-Selector -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1">Categories</label>
                <button 
                  v-if="modalState.isCreate.value && formSelectedCategories.length > 0"
                  type="button"
                  @click="clearModalCategorySelection"
                  class="text-[10px] text-muted-foreground hover:text-destructive transition-colors font-semibold cursor-pointer"
                >
                  Clear all ({{ formSelectedCategories.length }})
                </button>
                <span
                  v-else-if="modalState.isEdit.value && mappedCategories.length > 0"
                  class="text-[10px] text-muted-foreground font-semibold"
                >
                  {{ mappedCategories.length }} assigned
                </span>
              </div>

              <!-- Selected / Assigned Category Chips -->
              <div v-if="mappedCategories.length > 0" class="flex flex-wrap gap-1.5 mb-1">
                <span 
                  v-for="cat in mappedCategories" 
                  :key="cat.id"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-lg text-xs font-medium max-w-full"
                >
                  <Layers class="w-3 h-3 shrink-0" />
                  <span class="truncate">{{ cat.name }}</span>
                  <button
                    v-if="modalState.isCreate.value || canEditPost"
                    type="button"
                    @click="handleRemoveCategory(cat.id)"
                    class="text-primary/70 hover:text-destructive hover:bg-destructive/10 rounded p-0.5 transition-colors cursor-pointer shrink-0 ml-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    :title="`Remove ${cat.name}`"
                    :aria-label="`Remove ${cat.name}`"
                    :disabled="isRemovingCategory(cat.id) || isAddingCategories || isSaving"
                  >
                    <Loader2 v-if="isRemovingCategory(cat.id)" class="w-3 h-3 animate-spin text-destructive" />
                    <X v-else class="w-3 h-3" />
                  </button>
                </span>
              </div>
              <p v-else-if="modalState.isEdit.value" class="text-xs text-muted-foreground">
                No categories assigned yet.
              </p>

              <!-- Category Dropdown Picker Trigger -->
              <div v-if="modalState.isCreate.value || canEditPost" ref="modalCategoryDropdownRef" class="relative">
                <button
                  ref="modalCategoryDropdownTriggerRef"
                  type="button"
                  @click.stop="toggleModalCategoryDropdown"
                  :aria-expanded="isModalCategoryDropdownOpen"
                  :class="cn(
                    'w-full h-10 px-3 bg-background border border-input rounded-xl text-left text-xs font-medium transition-all flex items-center justify-between gap-2 cursor-pointer focus:ring-2 focus:ring-primary/20 disabled:opacity-60 disabled:cursor-not-allowed',
                    mappedCategories.length === 0 ? 'text-muted-foreground' : 'text-foreground'
                  )"
                  :disabled="isSaving || isAddingCategories"
                >
                  <div class="flex items-center gap-2 truncate">
                    <Loader2 v-if="modalState.isEdit.value && isAddingCategories" class="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                    <Layers v-else class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span class="truncate">
                      <template v-if="modalState.isEdit.value">
                        {{
                          isAddingCategories
                            ? 'Adding categories...'
                            : (mappedCategories.length === 0 ? 'Add categories...' : 'Add more categories...')
                        }}
                      </template>
                      <template v-else>
                        {{ formSelectedCategories.length === 0 ? 'Select categories...' : 'Add more categories...' }}
                      </template>
                    </span>
                  </div>
                  <ChevronDown :class="cn('w-4 h-4 text-muted-foreground transition-transform duration-200 shrink-0', isModalCategoryDropdownOpen && 'rotate-180')" />
                </button>

                <!-- Category Dropdown Popover with Search & Infinite Scroll -->
                <div 
                  v-if="isModalCategoryDropdownOpen"
                  @click.stop
                  @keydown.esc.stop="closeModalCategoryDropdown(true)"
                  class="absolute left-0 top-full z-50 mt-1.5 w-full bg-card border border-border rounded-xl shadow-xl p-2.5 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
                >
                  <!-- Category Search Input -->
                  <div class="relative mb-2">
                    <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      ref="modalCategorySearchInputRef"
                      v-model="modalCategorySearchQuery"
                      type="text"
                      placeholder="Search categories..."
                      class="w-full h-8 pl-8 pr-3 bg-muted/40 border border-border rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary font-medium"
                    />
                  </div>

                  <!-- Scrollable Category List with Checkbox & Infinite Scroll -->
                  <div class="max-h-48 overflow-y-auto space-y-1 pr-1">
                    <button
                      v-for="cat in modalCategoryPagination.items.value"
                      :key="cat.id"
                      type="button"
                      @click="toggleCategory(cat.id)"
                      :disabled="modalState.isEdit.value ? (assignedEditCategoryIds.has(Number(cat.id)) || isAddingCategories) : false"
                      :aria-disabled="modalState.isEdit.value && assignedEditCategoryIds.has(Number(cat.id)) ? 'true' : undefined"
                      :class="cn(
                        'w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors gap-2',
                        modalState.isEdit.value && assignedEditCategoryIds.has(Number(cat.id))
                          ? 'opacity-60 cursor-not-allowed bg-muted/40 text-muted-foreground'
                          : (
                              modalState.isEdit.value
                                ? (pendingCategoryIdsToAdd.includes(Number(cat.id))
                                    ? 'bg-primary/10 text-primary font-bold cursor-pointer'
                                    : 'hover:bg-muted text-foreground cursor-pointer')
                                : (formSelectedCategories.includes(Number(cat.id))
                                    ? 'bg-primary/10 text-primary font-bold cursor-pointer'
                                    : 'hover:bg-muted text-foreground cursor-pointer')
                            )
                      )"
                    >
                      <div class="flex items-center gap-2 truncate min-w-0">
                        <div :class="cn(
                          'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                          modalState.isEdit.value
                            ? (assignedEditCategoryIds.has(Number(cat.id))
                                ? 'border-muted-foreground/30 bg-muted text-muted-foreground'
                                : (pendingCategoryIdsToAdd.includes(Number(cat.id))
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-muted-foreground/40 bg-background'))
                            : (formSelectedCategories.includes(Number(cat.id))
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-muted-foreground/40 bg-background')
                        )">
                          <Check
                            v-if="modalState.isEdit.value
                              ? (assignedEditCategoryIds.has(Number(cat.id)) || pendingCategoryIdsToAdd.includes(Number(cat.id)))
                              : formSelectedCategories.includes(Number(cat.id))"
                            class="w-3 h-3 stroke-[3]"
                          />
                        </div>
                        <span class="truncate">{{ decodeHtmlEntities(cat.name) }}</span>
                      </div>
                      <span
                        v-if="modalState.isEdit.value && assignedEditCategoryIds.has(Number(cat.id))"
                        class="text-[10px] font-semibold text-muted-foreground shrink-0 ml-1"
                      >
                        Assigned
                      </span>
                      <span v-else-if="cat.slug" class="text-[10px] text-muted-foreground font-mono shrink-0 ml-1">
                        /{{ cat.slug }}
                      </span>
                    </button>

                    <!-- Empty Search / List State -->
                    <div 
                      v-if="modalCategoryPagination.items.value.length === 0 && !modalCategoryPagination.isLoading.value" 
                      class="py-3 text-center text-muted-foreground text-xs"
                    >
                      No categories found.
                    </div>

                    <!-- Loading State -->
                    <div 
                      v-if="modalCategoryPagination.isLoading.value && modalCategoryPagination.items.value.length === 0" 
                      class="py-3 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs"
                    >
                      <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                      <span>Loading categories...</span>
                    </div>

                    <!-- Infinite Scroll Trigger Sentinel -->
                    <UiInfiniteScroll
                      v-if="modalCategoryPagination.items.value.length > 0"
                      :has-more="modalCategoryPagination.hasMore.value"
                      :is-loading="modalCategoryPagination.isFetchingNextPage.value"
                      :error="modalCategoryPagination.error.value"
                      @load-more="modalCategoryPagination.loadNextPage"
                      @retry="modalCategoryPagination.loadNextPage"
                    />
                  </div>

                  <!-- Immediate Add Action Footer in Edit Mode -->
                  <div
                    v-if="modalState.isEdit.value && canEditPost"
                    class="pt-2 mt-2 border-t border-border flex items-center justify-between gap-2"
                  >
                    <span class="text-[11px] text-muted-foreground truncate">
                      {{ pendingCategoryIdsToAdd.length > 0 ? `${pendingCategoryIdsToAdd.length} selected` : 'Select categories to add' }}
                    </span>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        @click="closeModalCategoryDropdown(true)"
                        :disabled="isAddingCategories"
                        class="h-7 px-2.5 rounded-lg border border-border text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        @click="handleAddModalCategories"
                        :disabled="isAddingCategories || pendingCategoryIdsToAdd.length === 0 || removingCategoryIds.length > 0 || isSaving"
                        class="h-7 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold hover:bg-primary/90 transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Loader2 v-if="isAddingCategories" class="w-3 h-3 animate-spin" />
                        <span>
                          {{
                            isAddingCategories
                              ? 'Adding...'
                              : (pendingCategoryIdsToAdd.length > 0 ? `Add (${pendingCategoryIdsToAdd.length})` : 'Add')
                          }}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Tags Checklist -->
            <div class="space-y-2">
              <label class="text-[10px] uppercase font-bold tracking-widest text-slate-400 ml-1 block">Blog Tags</label>
              <div class="max-h-40 overflow-y-auto pr-1 space-y-1 border border-slate-100 dark:border-slate-900 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                <label 
                  v-for="tag in tagsList" 
                  :key="tag.id" 
                  class="flex items-center gap-2.5 cursor-pointer p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded transition-colors"
                >
                  <input 
                    type="checkbox" 
                    :checked="formSelectedTags.includes(Number(tag.id))"
                    @change="toggleTag(tag.id)"
                    class="rounded border-slate-300 dark:border-slate-700 text-primary focus:ring-primary"
                  />
                  <span class="text-xs font-semibold text-slate-700 dark:text-slate-300 select-none">{{ tag.name }}</span>
                </label>
                <div v-if="tagsList.length === 0" class="text-[10px] uppercase font-bold tracking-widest text-slate-400 text-center py-2">
                  No Tags
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
      <UiButton 
        type="button" 
        variant="outline" 
        class="rounded-xl h-9 px-4 font-bold text-xs cursor-pointer"
        @click="modalState.closeModal()"
        :disabled="isSaving"
      >
        Cancel
      </UiButton>
      <UiButton 
        type="submit" 
        variant="primary" 
        class="rounded-xl h-9 px-5 gap-2 font-bold text-xs cursor-pointer"
        :disabled="isSaving"
      >
        <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
        <Save v-else class="w-3.5 h-3.5" />
        <span>{{ isSaving ? 'Saving...' : (modalState.isCreate.value ? 'Create Blog Post' : 'Save Changes') }}</span>
      </UiButton>
    </div>
  </form>
</UiAdminModal>
</template>
