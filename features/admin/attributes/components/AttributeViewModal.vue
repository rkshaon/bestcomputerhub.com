<!-- File: /features/admin/attributes/components/AttributeViewModal.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { AlertCircle, Loader2, X, Plus, Pencil, Trash2, Search, Check, Tags } from 'lucide-vue-next';
import { formatDateTime } from '@/utils';
import type { Attribute } from '@/types';
import { PERM_VIEW_VALUES, useAttributeValues } from '@/features/admin/attributes/composables/useAttributeValues';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  isOpen: boolean;
  attribute: Attribute | null;
  isResolving: boolean;
  canEdit: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'edit', id: number): void;
  (e: 'values-changed'): void;
}>();

const viewAttributeId = computed(() => (props.isOpen ? props.attribute?.id ?? null : null));

const {
  canViewValues,
  canAddValue,
  canEditValue,
  canDeleteValue,
  valueSearch,
  newValue,
  isAddingValue,
  valueError,
  editingValueId,
  editingValueText,
  savingValueId,
  deletingValueId,
  confirmDeleteValueId,
  valuePagination,
  handleAddValue,
  startEditValue,
  saveEditValue,
  handleDeleteValue
} = useAttributeValues(viewAttributeId, () => emit('values-changed'));
</script>

<template>
    <!-- View Attribute + Values Modal -->
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-xl"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isResolving && !attribute"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading attribute...</p>
    </div>

    <div v-else-if="attribute" class="w-full relative overflow-hidden flex flex-col">
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">
            {{ attribute.group || 'General' }}
          </span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ attribute.name }}
            <span v-if="attribute.unit" class="text-muted-foreground font-medium">({{ attribute.unit }})</span>
          </h2>
          <p class="font-mono text-[10px] text-muted-foreground mt-0.5">
            attr_{{ attribute.slug }} ·
            {{ attribute.is_filterable ? 'Storefront filter' : 'Specification only' }} ·
            Updated {{ attribute.updated_at ? formatDateTime(attribute.updated_at) : 'N/A' }}
          </p>
        </div>
        <button
          type="button"
          class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
          title="Close"
          aria-label="Close"
          @click="$emit('close')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="p-6 space-y-4 overflow-y-auto">
        <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
          <Tags class="w-3.5 h-3.5" />
          <span>Values</span>
        </div>

        <p v-if="!canViewValues" class="text-xs text-muted-foreground p-3 border border-dashed border-border rounded-xl">
          The <code class="font-mono">{{ PERM_VIEW_VALUES }}</code> permission is required to see this attribute's values.
        </p>

        <template v-else>
          <form v-if="canAddValue" class="flex items-center gap-2" @submit.prevent="handleAddValue">
            <input
              v-model="newValue"
              type="text"
              placeholder="Add a value, e.g. DDR5"
              aria-label="New value"
              class="flex-1 h-9 px-3 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
            <UiButton type="submit" variant="primary" class="rounded-lg h-9 px-3.5 gap-1.5 font-bold text-xs" :disabled="isAddingValue || !newValue.trim()">
              <Loader2 v-if="isAddingValue" class="w-3.5 h-3.5 animate-spin" />
              <Plus v-else class="w-3.5 h-3.5" />
              <span>Add</span>
            </UiButton>
          </form>
          <p v-if="canAddValue" class="text-[11px] text-muted-foreground -mt-2">
            "16GB", "16 gb" and "16-GB" are treated as the same value, so duplicates are never created.
          </p>

          <div class="relative">
            <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              v-model="valueSearch"
              type="search"
              placeholder="Search values..."
              aria-label="Search values"
              class="w-full h-9 pl-8 pr-2.5 bg-muted/40 border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div v-if="valueError" role="alert" class="p-3 bg-destructive/10 border border-destructive/20 flex items-start gap-2 rounded-xl text-destructive">
            <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
            <p class="text-xs font-semibold leading-relaxed">{{ valueError }}</p>
          </div>

          <div class="rounded-xl border border-border/70 bg-card max-h-80 overflow-y-auto">
            <ul class="divide-y divide-border/70">
              <li v-for="value in valuePagination.items.value" :key="value.id" class="px-3 py-2 flex items-center gap-2 min-h-11">
                <template v-if="editingValueId === value.id">
                  <input
                    v-model="editingValueText"
                    type="text"
                    aria-label="Value name"
                    class="flex-1 h-8 px-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    :disabled="savingValueId === value.id"
                    @keydown.enter.prevent="saveEditValue(value)"
                    @keydown.esc.stop.prevent="editingValueId = null"
                    @blur="saveEditValue(value)"
                  />
                  <Loader2 v-if="savingValueId === value.id" class="w-3.5 h-3.5 animate-spin text-primary" />
                </template>
                <template v-else>
                  <span class="flex-1 min-w-0 text-xs font-semibold text-foreground truncate">{{ value.value }}</span>
                  <span class="text-[10px] font-mono text-muted-foreground shrink-0" :title="`${value.product_count ?? 0} active products`">
                    {{ value.product_count ?? 0 }} products
                  </span>
                  <template v-if="confirmDeleteValueId === value.id">
                    <button
                      type="button"
                      class="h-7 px-2 rounded-lg text-[11px] font-bold text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-50"
                      :disabled="deletingValueId !== null"
                      :aria-label="`Confirm delete ${value.value}`"
                      @click="handleDeleteValue(value)"
                    >
                      <Loader2 v-if="deletingValueId === value.id" class="w-3.5 h-3.5 animate-spin" />
                      <span v-else>Delete?</span>
                    </button>
                    <button
                      type="button"
                      class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                      title="Keep value"
                      aria-label="Keep value"
                      @click="confirmDeleteValueId = null"
                    >
                      <X class="w-3.5 h-3.5" />
                    </button>
                  </template>
                  <template v-else>
                    <button
                      v-if="canEditValue"
                      type="button"
                      class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 cursor-pointer"
                      :title="`Rename ${value.value}`"
                      :aria-label="`Rename ${value.value}`"
                      @click="startEditValue(value)"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>
                    <button
                      v-if="canDeleteValue"
                      type="button"
                      class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                      :title="`Delete ${value.value}`"
                      :aria-label="`Delete ${value.value}`"
                      @click="confirmDeleteValueId = value.id"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </template>
                </template>
              </li>
            </ul>
            <div v-if="valuePagination.isLoading.value && valuePagination.items.value.length === 0" class="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Loading values...</span>
            </div>
            <p v-else-if="valuePagination.items.value.length === 0" class="py-6 text-center text-xs text-muted-foreground">
              {{ valueSearch.trim() ? 'No values match your search.' : 'No values yet.' }}
            </p>
            <UiInfiniteScroll
              :has-more="valuePagination.hasMore.value"
              :is-loading="valuePagination.isFetchingNextPage.value"
              :error="valuePagination.error.value"
              @load-more="valuePagination.loadNextPage"
              @retry="valuePagination.loadNextPage"
            />
          </div>
          <p class="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Check class="w-3 h-3" />
            A value used by active products cannot be deleted until it is removed from them.
          </p>
        </template>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" @click="$emit('close')">
          Close
        </UiButton>
        <UiButton
          v-if="canEdit"
          type="button"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('edit', attribute.id)"
        >
          <Pencil class="w-3.5 h-3.5" />
          <span>Edit Attribute</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
