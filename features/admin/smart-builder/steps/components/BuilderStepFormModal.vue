<!-- File: /features/admin/smart-builder/steps/components/BuilderStepFormModal.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { X, Loader2, AlertCircle, ChevronDown, Check, Search } from 'lucide-vue-next';
import { cn, decodeHtmlEntities, getSlugValidationError, lowercaseInputValue } from '@/utils';
import type { BuilderStep, BuilderStepGroup, SystemBuilder } from '@/types';
import type { useInfinitePagination } from '@/composables/useInfinitePagination';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';
import StepGroupQuickAdd from '@/components/admin/StepGroupQuickAdd.vue';
import type { StepFieldErrors } from '../stepForm';

interface Props {
  isOpen: boolean;
  isEdit: boolean;
  isCreate: boolean;
  isResolving: boolean;
  step: BuilderStep | null;
  isSubmitting: boolean;
  formError: string | null;
  fieldErrors: StepFieldErrors;
  liveSlugError: string | null | undefined;
  canViewBuilders: boolean;
  canViewGroups: boolean;
  formGroups: BuilderStepGroup[];
  filteredBuilders: SystemBuilder[];
  builderPagination: ReturnType<typeof useInfinitePagination<SystemBuilder>>;
  getBuilderDisplayLabel: (builderId: number | null | undefined) => string;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
  (e: 'toggle-builder-dropdown'): void;
  (e: 'select-builder', builderId: number): void;
  (e: 'group-created', group: BuilderStepGroup): void;
  (e: 'clear-error', field: keyof StepFieldErrors): void;
}>();

const formBuilderId = defineModel<string>('builderId', { required: true });
const formName = defineModel<string>('name', { required: true });
const formSlug = defineModel<string>('slug', { required: true });
const formDescription = defineModel<string>('description', { required: true });
const formDisplayOrder = defineModel<string>('displayOrder', { required: true });
const formMinQty = defineModel<string>('minQty', { required: true });
const formMaxQty = defineModel<string>('maxQty', { required: true });
const formIsRequired = defineModel<boolean>('isRequired', { required: true });
const formIsActive = defineModel<boolean>('isActive', { required: true });
const formGroupId = defineModel<string>('groupId', { required: true });
const isBuilderOpen = defineModel<boolean>('isBuilderOpen', { required: true });
const filterText = defineModel<string>('filterText', { required: true });

const nameInputRef = ref<HTMLInputElement | null>(null);
const builderIdInputRef = ref<HTMLInputElement | null>(null);
const modalBuilderContainerRef = ref<HTMLElement | null>(null);
const modalBuilderSearchRef = ref<HTMLInputElement | null>(null);

const clearFieldError = (field: keyof StepFieldErrors) => emit('clear-error', field);

defineExpose({ nameInputRef, builderIdInputRef, modalBuilderContainerRef, modalBuilderSearchRef });
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div
      v-if="isEdit && isResolving && !step"
      class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 class="w-6 h-6 animate-spin text-primary" />
      <p class="text-xs font-semibold">Loading step details...</p>
    </div>

    <form
      v-else
      class="w-full relative overflow-hidden flex flex-col cursor-default"
      @submit.prevent="$emit('submit')"
    >
      <div class="p-6 border-b border-border flex items-center justify-between">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Builder Steps</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
            {{ isEdit ? 'Edit Builder Step' : 'Create Builder Step' }}
          </h2>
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
        <div
          v-if="formError"
          role="alert"
          class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
        </div>

        <!-- Builder Field: Required on Create, Immutable on Edit -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Builder <span v-if="isCreate" class="text-destructive">*</span>
          </label>

          <!-- Immutable display in Edit mode -->
          <div
            v-if="isEdit && step"
            class="h-10 px-3.5 bg-muted/40 border border-border rounded-xl text-sm font-medium text-muted-foreground flex items-center justify-between"
          >
            <span class="truncate">{{ getBuilderDisplayLabel(step.builder) }}</span>
            <span class="text-[11px] text-muted-foreground shrink-0 ml-2">Immutable</span>
          </div>

          <!-- Paginated Builder Picker in Create mode (when user has view_builder permission) -->
          <div v-else-if="canViewBuilders" ref="modalBuilderContainerRef" class="relative">
            <button
              type="button"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
                fieldErrors.builder ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @click="$emit('toggle-builder-dropdown')"
            >
              <span :class="formBuilderId ? 'text-foreground truncate' : 'text-muted-foreground'">
                {{ formBuilderId ? getBuilderDisplayLabel(Number(formBuilderId)) : 'Select a Builder...' }}
              </span>
              <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isBuilderOpen && 'rotate-180']" />
            </button>

            <div
              v-if="isBuilderOpen"
              class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
            >
              <div class="p-2 border-b border-border bg-muted/20">
                <div class="relative">
                  <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref="modalBuilderSearchRef"
                    v-model="filterText"
                    type="text"
                    placeholder="Filter loaded builders..."
                    class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              </div>

              <div class="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
                <button
                  v-for="b in filteredBuilders"
                  :key="b.id"
                  type="button"
                  :class="cn(
                    'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                    formBuilderId === String(b.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                  )"
                  @click="$emit('select-builder', b.id)"
                >
                  <div class="min-w-0">
                    <p class="font-semibold truncate">{{ decodeHtmlEntities(b.name) }}</p>
                    <p class="text-[10px] font-mono text-muted-foreground truncate">
                      #{{ b.id }} · {{ b.slug }}
                    </p>
                  </div>
                  <Check v-if="formBuilderId === String(b.id)" class="w-3.5 h-3.5 shrink-0" />
                </button>

                <div
                  v-if="builderPagination.isLoading.value && builderPagination.items.value.length === 0"
                  class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                >
                  <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>Loading builders...</span>
                </div>

                <div
                  v-else-if="filteredBuilders.length === 0 && !builderPagination.isLoading.value"
                  class="py-3 text-center text-xs text-muted-foreground"
                >
                  No loaded builders match your filter.
                </div>

                <UiInfiniteScroll
                  :has-more="builderPagination.hasMore.value"
                  :is-loading="builderPagination.isFetchingNextPage.value"
                  :error="builderPagination.error.value"
                  end-text="All builders loaded"
                  @load-more="builderPagination.loadNextPage"
                  @retry="builderPagination.loadNextPage"
                />
              </div>
            </div>
          </div>

          <!-- Numeric Builder ID input when user lacks view_builder permission -->
          <input
            v-else
            id="step-builder-id"
            ref="builderIdInputRef"
            v-model="formBuilderId"
            type="number"
            min="1"
            step="1"
            required
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.builder ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="clearFieldError('builder')"
          />

          <p v-if="fieldErrors.builder" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.builder }}
          </p>
        </div>

        <div>
          <label for="step-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Name <span class="text-destructive">*</span>
          </label>
          <input
            id="step-name"
            ref="nameInputRef"
            v-model="formName"
            type="text"
            placeholder="e.g. Processor (CPU)"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              fieldErrors.name ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            required
            @input="clearFieldError('name')"
          />
          <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.name }}
          </p>
        </div>

        <div>
          <label for="step-slug" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Slug <span v-if="isEdit" class="text-destructive">*</span>
          </label>
          <input
            id="step-slug"
            :value="formSlug"
            type="text"
            :placeholder="isEdit ? 'e.g. processor-cpu' : 'Optional — auto-generated from name if omitted'"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
              liveSlugError ? 'border-destructive' : 'border-input'
            )"
            :aria-invalid="liveSlugError ? 'true' : 'false'"
            :disabled="isSubmitting"
            :required="isEdit"
            @input="formSlug = lowercaseInputValue($event); clearFieldError('slug')"
          />
          <p v-if="liveSlugError" class="text-[11px] font-medium text-destructive mt-1">
            {{ liveSlugError }}
          </p>
        </div>

        <div v-if="canViewGroups">
          <label for="step-group" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Group
          </label>
          <select
            id="step-group"
            v-model="formGroupId"
            :class="cn(
              'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer disabled:opacity-60',
              fieldErrors.group ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting || !formBuilderId"
            @change="clearFieldError('group')"
          >
            <option value="">{{ formBuilderId ? 'No group' : 'Select a builder first' }}</option>
            <option v-for="group in formGroups" :key="group.id" :value="String(group.id)">
              {{ decodeHtmlEntities(group.name) }}{{ group.is_active ? '' : ' (inactive)' }}
            </option>
          </select>
          <p v-if="fieldErrors.group" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.group }}
          </p>
          <StepGroupQuickAdd
            :builder-id="formBuilderId ? Number(formBuilderId) : null"
            :disabled="isSubmitting"
            @created="$emit('group-created', $event)"
          />
        </div>

        <div>
          <label for="step-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Description
          </label>
          <textarea
            id="step-description"
            v-model="formDescription"
            rows="2"
            placeholder="Instructions or component guidance for this step..."
            :class="cn(
              'w-full px-3.5 py-2 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-y',
              fieldErrors.description ? 'border-destructive' : 'border-input'
            )"
            :disabled="isSubmitting"
            @input="clearFieldError('description')"
          />
          <p v-if="fieldErrors.description" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.description }}
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label for="step-display-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Display Order
            </label>
            <input
              id="step-display-order"
              v-model="formDisplayOrder"
              type="number"
              min="0"
              step="1"
              :placeholder="isCreate ? 'Auto' : '1'"
              :class="cn(
                'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.display_order ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('display_order')"
            />
            <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.display_order }}
            </p>
          </div>

          <div>
            <label for="step-min-qty" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Min Qty
            </label>
            <input
              id="step-min-qty"
              v-model="formMinQty"
              type="number"
              min="0"
              step="1"
              placeholder="1"
              :class="cn(
                'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.minimum_quantity ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('minimum_quantity')"
            />
            <p v-if="fieldErrors.minimum_quantity" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.minimum_quantity }}
            </p>
          </div>

          <div>
            <label for="step-max-qty" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Max Qty
            </label>
            <input
              id="step-max-qty"
              v-model="formMaxQty"
              type="number"
              min="0"
              step="1"
              placeholder="1"
              :class="cn(
                'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.maximum_quantity ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('maximum_quantity')"
            />
            <p v-if="fieldErrors.maximum_quantity" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.maximum_quantity }}
            </p>
          </div>
        </div>

        <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
          <div>
            <span class="block text-xs font-bold text-foreground">Required Step</span>
            <span class="block text-[11px] text-muted-foreground">
              Require customers to select at least the minimum quantity in this step.
            </span>
          </div>
          <input
            id="step-is-required"
            v-model="formIsRequired"
            type="checkbox"
            class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
            :disabled="isSubmitting"
            @change="clearFieldError('is_required')"
          />
        </label>

        <!-- is_active is read-only on creation and editable only on update -->
        <div v-if="isEdit">
          <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-foreground">Active Status</span>
              <span class="block text-[11px] text-muted-foreground">
                Controls whether this step is active in the builder.
              </span>
            </div>
            <input
              id="step-is-active"
              v-model="formIsActive"
              type="checkbox"
              class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
              :disabled="isSubmitting"
              @change="clearFieldError('is_active')"
            />
          </label>
          <p v-if="fieldErrors.is_active" class="text-[11px] font-medium text-destructive mt-1">
            {{ fieldErrors.is_active }}
          </p>
        </div>
      </div>

      <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
        <UiButton
          type="button"
          variant="outline"
          class="rounded-xl h-9 px-4 font-bold text-xs"
          :disabled="isSubmitting"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>
        <UiButton
          type="submit"
          variant="primary"
          class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
          :disabled="isSubmitting || !formName.trim() || (isCreate && !formBuilderId) || getSlugValidationError(formSlug) !== null"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Step') }}</span>
        </UiButton>
      </div>
    </form>
  </UiAdminModal>
</template>
