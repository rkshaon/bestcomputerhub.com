<!-- File: /features/admin/cms/navigation/components/NavigationMenuFormModal.vue -->
<script setup lang="ts">
import { Loader2, AlertCircle } from 'lucide-vue-next';
import type { CmsNavigationMenu, CreateNavigationMenuPayload } from '@/types/cms';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isOpen: boolean;
  isEdit: boolean;
  isResolving: boolean;
  entity: CmsNavigationMenu | null;
  isSubmitting: boolean;
  error: string | null;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'name-input'): void;
  (e: 'key-input'): void;
}>();

const form = defineModel<CreateNavigationMenuPayload>('form', { required: true });
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="isEdit ? 'Edit Navigation Menu' : 'Create Navigation Menu'"
    :subtitle="isEdit ? 'Update the menu display name or lookup key.' : 'Define a new CMS navigation menu container.'"
    max-width="max-w-lg"
    @close="!isSubmitting && $emit('close')"
  >
    <div class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div v-if="isEdit && isResolving && !entity" class="p-10 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-medium">Loading navigation menu details...</p>
      </div>

      <form v-else id="navigation-menu-form" class="flex-1 min-h-0 overflow-y-auto p-6 space-y-4" @submit.prevent="$emit('submit')">
        <div v-if="error" class="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-xs text-destructive flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ error }}</span>
        </div>

        <div class="space-y-1.5">
          <label for="menu-name-input" class="text-xs font-bold text-foreground">Menu Name *</label>
          <input
            id="menu-name-input"
            v-model="form.name"
            type="text"
            placeholder="e.g. Footer Navigation"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            @input="$emit('name-input')"
          />
        </div>

        <div class="space-y-1.5">
          <label for="menu-key-input" class="text-xs font-bold text-foreground">Menu Key *</label>
          <input
            id="menu-key-input"
            v-model="form.key"
            type="text"
            placeholder="e.g. footer"
            class="w-full h-10 px-3 rounded-xl border border-input bg-background font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            @input="$emit('key-input')"
          />
          <p class="text-[11px] text-muted-foreground">
            Unique machine key used by the public API (<span class="font-mono">/api/v1/cms/public/navigation/{key}/</span>).
          </p>
        </div>

        <!-- Read-only status display when editing -->
        <div v-if="isEdit && entity" class="p-3 bg-muted/30 border border-border rounded-xl flex items-center justify-between">
          <div>
            <p class="text-xs font-bold text-foreground">Menu Status</p>
            <p class="text-[11px] text-muted-foreground">Managed by the backend (read-only).</p>
          </div>
          <span
            :class="[
              'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
              entity.is_active
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-muted text-muted-foreground border-border'
            ]"
          >
            {{ entity.is_active ? 'Active' : 'Inactive' }}
          </span>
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
          form="navigation-menu-form"
          class="h-10 px-4 text-xs font-bold rounded-xl bg-primary text-primary-foreground shadow-sm"
          :disabled="isSubmitting || (isEdit && isResolving)"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin mr-1.5" />
          <span>{{ isEdit ? 'Save Changes' : 'Create Menu' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
