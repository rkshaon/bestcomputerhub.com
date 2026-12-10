<!-- File: /pages/admin/product-questions/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, reactive } from 'vue';
import { refDebounced } from '@vueuse/core';
import {
  MessageCircleQuestion,
  RefreshCw,
  Eye,
  EyeOff,
  Send,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
  Search,
  ExternalLink,
  Plus,
  Trash2,
  Mail,
  Phone
} from 'lucide-vue-next';
import { useProductQuestionService } from '@/composables/useProductQuestionService';
import { useProductService } from '@/composables/useProductService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { cn, formatDateTime, decodeHtmlEntities } from '@/utils';
import { PRODUCT_QUESTION_STATUS } from '@/types';
import type {
  AdminProductQuestion,
  AdminProductQuestionQueryParams,
  Product,
  ProductQuestionStatus
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Product Questions',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'product_question_api.view_productquestion';
const PERM_ADD = 'product_question_api.add_productquestion';
const PERM_CHANGE = 'product_question_api.change_productquestion';
const PERM_DELETE = 'product_question_api.delete_productquestion';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100] as const;
const QUESTION_MAX_LENGTH = 1000;
const ANSWER_MAX_LENGTH = 5000;

/** `pending` is the default view: the questions waiting for an answer. */
type StatusFilter = 'pending' | 'published' | 'hidden' | 'all';
const STATUS_FILTER_VALUES: Record<Exclude<StatusFilter, 'all'>, ProductQuestionStatus> = {
  pending: PRODUCT_QUESTION_STATUS.PENDING,
  published: PRODUCT_QUESTION_STATUS.PUBLISHED,
  hidden: PRODUCT_QUESTION_STATUS.HIDDEN
};

const STATUS_BADGES: Record<ProductQuestionStatus, { label: string; className: string }> = {
  PENDING: { label: 'Awaiting answer', className: 'bg-warning/10 text-warning border-warning/20' },
  PUBLISHED: { label: 'Published', className: 'bg-success/10 text-success border-success/20' },
  HIDDEN: { label: 'Hidden', className: 'bg-muted text-muted-foreground border-border' }
};

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseStatus = (value: unknown): StatusFilter =>
  value === 'published' || value === 'hidden' || value === 'all' ? value : 'pending';

const questionService = useProductQuestionService();
const productService = useProductService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canAdd = computed(() => hasPermission(PERM_ADD));
const canChange = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const questions = ref<AdminProductQuestion[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const busyId = ref<number | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const statusFilter = ref<StatusFilter>(parseStatus(route.query.status));
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const modalState = useAdminModalState<AdminProductQuestion>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0 || !canView.value) return null;
    return questions.value.find((q) => q.id === id) ?? (await questionService.getAdminQuestion(id));
  },
  onResolveError: (_identifier, err) => {
    if (err) handleApiError(err, 'Failed to load question.');
    modalState.closeModal({ replace: true });
  }
});

const isViewOpen = computed(
  () => modalState.isView.value && canView.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);
const isCreateOpen = computed(() => modalState.isCreate.value && canAdd.value);

const productName = (q: AdminProductQuestion) => decodeHtmlEntities(q.product?.name || '');
const askerName = (q: AdminProductQuestion) =>
  q.source === 'STAFF' ? 'Staff FAQ' : q.asker_name?.trim() || q.asked_by?.full_name?.trim() || 'Customer';
const statusBadge = (q: AdminProductQuestion) => STATUS_BADGES[q.status] ?? STATUS_BADGES.PENDING;

const fetchQuestions = async () => {
  if (!canView.value) {
    questions.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const params: AdminProductQuestionQueryParams = { page: currentPage.value, page_size: itemsPerPage.value };
    if (debouncedSearch.value.trim()) params.search = debouncedSearch.value.trim();
    if (statusFilter.value !== 'all') params.status = STATUS_FILTER_VALUES[statusFilter.value];
    const res = await questionService.getAdminQuestionsPage(params);
    questions.value = res.results;
    totalCount.value = res.count;
    // Answering or hiding can leave a filtered page empty: step back a page.
    if (res.results.length === 0 && res.count > 0 && currentPage.value > 1) {
      currentPage.value = Math.max(1, Math.ceil(res.count / itemsPerPage.value));
    }
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch questions.');
    questions.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

// ── View modal: answer, publish, hide, delete ───────────────────────────────
const answerDraft = ref('');
const answerError = ref('');
const isConfirmingDelete = ref(false);

watch(
  () => modalState.activeEntity.value,
  (q) => {
    answerDraft.value = q?.answer ?? '';
    answerError.value = '';
    isConfirmingDelete.value = false;
  }
);

const answerChanged = computed(
  () => answerDraft.value.trim() !== (modalState.activeEntity.value?.answer ?? '').trim()
);

const afterChange = async (q: AdminProductQuestion | null, message: string) => {
  toastSuccess(message);
  if (q && modalState.activeEntity.value?.id === q.id) modalState.activeEntity.value = q;
  await fetchQuestions();
};

const saveAnswer = async (q: AdminProductQuestion) => {
  if (!canChange.value || busyId.value !== null) return;
  const answer = answerDraft.value.trim();
  if (!answer) {
    answerError.value = 'Write an answer first.';
    return;
  }
  answerError.value = '';
  busyId.value = q.id;
  try {
    // A pending question is answered (which publishes it); an answered one is edited in place.
    const updated = q.status === 'PENDING'
      ? await questionService.answerQuestion(q.id, answer)
      : await questionService.updateQuestion(q.id, { answer });
    await afterChange(
      updated,
      q.status === 'PENDING' ? 'Answer saved. The question is now public.' : 'Answer updated.'
    );
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save the answer.');
  } finally {
    busyId.value = null;
  }
};

const setVisibility = async (q: AdminProductQuestion, visible: boolean) => {
  if (!canChange.value || busyId.value !== null) return;
  busyId.value = q.id;
  try {
    const updated = visible ? await questionService.publishQuestion(q.id) : await questionService.hideQuestion(q.id);
    await afterChange(updated, visible ? 'Question published.' : 'Question hidden from the product page.');
  } catch (err: unknown) {
    handleApiError(err, visible ? 'Failed to publish question.' : 'Failed to hide question.');
  } finally {
    busyId.value = null;
  }
};

const deleteQuestion = async (q: AdminProductQuestion) => {
  if (!canDelete.value || busyId.value !== null) return;
  busyId.value = q.id;
  try {
    await questionService.deleteQuestion(q.id);
    modalState.closeModal();
    await afterChange(null, 'Question deleted.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to delete question.');
  } finally {
    busyId.value = null;
    isConfirmingDelete.value = false;
  }
};

// ── Create modal: staff FAQ ─────────────────────────────────────────────────
const createForm = reactive({ question: '', answer: '', display_order: 0 });
const createErrors = reactive({ product: '', question: '', answer: '', general: '' });
const isCreating = ref(false);
const selectedProduct = ref<Product | null>(null);
const productSearch = ref('');
const debouncedProductSearch = refDebounced(productSearch, 300);
const productResults = ref<Product[]>([]);
const isSearchingProducts = ref(false);

const resetCreateForm = () => {
  createForm.question = '';
  createForm.answer = '';
  createForm.display_order = 0;
  createErrors.product = '';
  createErrors.question = '';
  createErrors.answer = '';
  createErrors.general = '';
  selectedProduct.value = null;
  productSearch.value = '';
  productResults.value = [];
};

watch(isCreateOpen, (open) => {
  if (open) resetCreateForm();
});

watch(debouncedProductSearch, async (term) => {
  const search = term.trim();
  if (!search || selectedProduct.value) {
    productResults.value = [];
    return;
  }
  isSearchingProducts.value = true;
  try {
    const res = await productService.getProductsList({ search, page_size: 8 });
    // Ignore a response for a term that has since changed.
    if (debouncedProductSearch.value.trim() === search) productResults.value = res.results;
  } catch {
    productResults.value = [];
  } finally {
    isSearchingProducts.value = false;
  }
});

const pickProduct = (product: Product) => {
  selectedProduct.value = product;
  productSearch.value = '';
  productResults.value = [];
  createErrors.product = '';
};

const submitCreate = async () => {
  if (!canAdd.value || isCreating.value) return;
  createErrors.product = selectedProduct.value ? '' : 'Choose a product.';
  createErrors.question = createForm.question.trim() ? '' : 'Write the question.';
  createErrors.answer = createForm.answer.trim() ? '' : 'Write the answer.';
  createErrors.general = '';
  if (createErrors.product || createErrors.question || createErrors.answer || !selectedProduct.value) return;

  isCreating.value = true;
  try {
    await questionService.createStaffQuestion({
      product: Number(selectedProduct.value.id),
      question: createForm.question.trim(),
      answer: createForm.answer.trim(),
      display_order: Math.max(0, Number(createForm.display_order) || 0)
    });
    modalState.closeModal();
    if (statusFilter.value !== 'published' && statusFilter.value !== 'all') statusFilter.value = 'published';
    await afterChange(null, 'FAQ added. It is now public on the product page.');
  } catch (err: unknown) {
    createErrors.general = extractErrorMessage(err, 'Failed to create FAQ.');
  } finally {
    isCreating.value = false;
  }
};

// ── List state ↔ URL ────────────────────────────────────────────────────────
watch([itemsPerPage, statusFilter, debouncedSearch], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchQuestions();
});

watch(currentPage, () => fetchQuestions());

watch([currentPage, itemsPerPage, statusFilter, debouncedSearch], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    status: statusFilter.value !== 'pending' ? statusFilter.value : undefined,
    search: debouncedSearch.value.trim() || undefined
  };
  if (Object.entries(next).every(([key, value]) => query[key] === value)) return;
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined) delete query[key];
    else query[key] = value;
  }
  router.replace({ query });
});

watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;
    const nextSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextSize) itemsPerPage.value = nextSize;
    const nextStatus = parseStatus(q.status);
    if (statusFilter.value !== nextStatus) statusFilter.value = nextStatus;
  }
);

onMounted(() => {
  fetchQuestions();
});

const tableColumns = computed<UiTableColumn<AdminProductQuestion>[]>(() => [
  { key: 'question', label: 'Question', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'product', label: 'Product', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'asker', label: 'Asked by', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'created_at', label: 'Asked', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' }
]);

const fieldClass = 'w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20';
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Product Questions
        </h1>
      </div>
    </template>

    <template #header-actions>
      <UiButton
        v-if="canView"
        variant="outline"
        class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
        :disabled="isLoading"
        @click="fetchQuestions"
      >
        <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
        <span>Refresh</span>
      </UiButton>
      <UiButton
        v-if="canAdd"
        variant="primary"
        class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs"
        @click="modalState.openCreate()"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>New FAQ</span>
      </UiButton>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <div
        v-if="!canView"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view product questions.
        </p>
      </div>

      <template v-else>
        <!-- Compact List Toolbar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <MessageCircleQuestion class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-foreground">Questions &amp; Answers</p>
              <p class="text-[11px] text-muted-foreground">
                {{ totalCount }} {{ totalCount === 1 ? 'question' : 'questions' }}{{ statusFilter === 'pending' ? ' awaiting an answer' : '' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
            <div class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                v-model="searchQuery"
                type="search"
                placeholder="Search question, product, contact..."
                aria-label="Search product questions"
                class="h-9 w-60 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <label for="questions-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Status:
            </label>
            <select
              id="questions-status-filter"
              v-model="statusFilter"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
            >
              <option value="pending">Awaiting answer</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
              <option value="all">All</option>
            </select>

            <label for="questions-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Show:
            </label>
            <select
              id="questions-page-size"
              v-model="itemsPerPage"
              class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
                {{ size }} / page
              </option>
            </select>
          </div>
        </div>

        <div
          v-if="errorMsg"
          role="alert"
          class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-xl"
        >
          <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <AlertCircle class="w-6 h-6" />
          </div>
          <div>
            <p class="text-lg font-bold text-foreground">Failed to Load Questions</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchQuestions">
            Try Again
          </UiButton>
        </div>

        <UiTable
          v-else
          :columns="tableColumns"
          :data="questions"
          :loading="isLoading"
          key-field="id"
        >
          <template #cell-question="{ item }">
            <button
              type="button"
              class="block max-w-sm text-left cursor-pointer group"
              @click="modalState.openView(item.id)"
            >
              <span class="block text-xs font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">{{ item.question }}</span>
              <span v-if="item.answer" class="block text-[11px] text-muted-foreground line-clamp-1 leading-snug mt-0.5">{{ item.answer }}</span>
            </button>
          </template>

          <template #cell-product="{ item }">
            <NuxtLink
              :to="`/product/${item.product.slug}/#faqs`"
              target="_blank"
              class="inline-flex items-center gap-1 max-w-[14rem] text-xs font-semibold text-foreground hover:text-primary transition-colors"
              :title="productName(item)"
            >
              <span class="truncate">{{ productName(item) }}</span>
              <ExternalLink class="w-3 h-3 shrink-0 text-muted-foreground" />
            </NuxtLink>
          </template>

          <template #cell-asker="{ item }">
            <div class="max-w-[12rem]">
              <p class="text-xs font-semibold text-foreground truncate">{{ askerName(item) }}</p>
              <p v-if="item.contact_email || item.asked_by?.email" class="text-[11px] text-muted-foreground truncate">
                {{ item.contact_email || item.asked_by?.email }}
              </p>
              <p v-if="item.contact_phone" class="text-[11px] text-muted-foreground truncate">{{ item.contact_phone }}</p>
            </div>
          </template>

          <template #cell-status="{ item }">
            <span :class="cn('inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider whitespace-nowrap', statusBadge(item).className)">
              {{ statusBadge(item).label }}
            </span>
          </template>

          <template #cell-created_at="{ item }">
            <span class="text-[11px] text-muted-foreground whitespace-nowrap">{{ formatDateTime(item.created_at) }}</span>
          </template>

          <template #cell-actions="{ item }">
            <div class="flex items-center justify-end gap-1">
              <button
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                :title="item.status === 'PENDING' && canChange ? 'Answer question' : 'View question'"
                :aria-label="item.status === 'PENDING' && canChange ? 'Answer question' : 'View question'"
                @click="modalState.openView(item.id)"
              >
                <Eye class="w-4 h-4" />
              </button>
              <button
                v-if="canChange && item.status === 'PUBLISHED'"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Hide from product page"
                aria-label="Hide from product page"
                :disabled="busyId !== null"
                @click="setVisibility(item, false)"
              >
                <Loader2 v-if="busyId === item.id" class="w-4 h-4 animate-spin" />
                <EyeOff v-else class="w-4 h-4" />
              </button>
              <button
                v-if="canChange && item.status === 'HIDDEN' && item.answer"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-success hover:bg-success/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Publish on product page"
                aria-label="Publish on product page"
                :disabled="busyId !== null"
                @click="setVisibility(item, true)"
              >
                <Loader2 v-if="busyId === item.id" class="w-4 h-4 animate-spin" />
                <Send v-else class="w-4 h-4" />
              </button>
            </div>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <MessageCircleQuestion class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">
                  {{ statusFilter === 'pending' ? 'No Questions Awaiting an Answer' : 'No Questions Found' }}
                </p>
                <p class="text-xs max-w-sm mx-auto mt-1">
                  Customers and guests ask from the product page's FAQs tab. A question becomes public once it is answered.
                </p>
              </div>
            </div>
          </template>

          <template #footer>
            <UiPagination
              v-model:current-page="currentPage"
              :total-pages="totalPages"
              :total-count="totalCount"
              :items-per-page="itemsPerPage"
              item-label="questions"
              prefix-label="Showing"
              variant="footer"
            />
          </template>
        </UiTable>
      </template>
    </div>

    <!-- View / Answer Modal -->
    <UiAdminModal
      :is-open="isViewOpen"
      max-width="max-w-2xl"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading question...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full flex flex-col cursor-default">
        <div class="p-6 border-b border-border flex items-start justify-between gap-4">
          <div class="min-w-0">
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">
              {{ modalState.activeEntity.value.source === 'STAFF' ? 'Staff FAQ' : 'Question' }} #{{ modalState.activeEntity.value.id }}
            </span>
            <h3 class="text-[20px] font-display font-bold text-foreground leading-snug break-words whitespace-pre-line">{{ modalState.activeEntity.value.question }}</h3>
            <span :class="cn('inline-flex items-center mt-2 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider', statusBadge(modalState.activeEntity.value).className)">
              {{ statusBadge(modalState.activeEntity.value).label }}
            </span>
          </div>
          <button
            type="button"
            class="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer shrink-0"
            aria-label="Close"
            title="Close"
            @click="modalState.closeModal()"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
          <div class="space-y-1.5">
            <label for="question-answer" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Answer</label>
            <textarea
              v-if="canChange"
              id="question-answer"
              v-model="answerDraft"
              rows="5"
              :maxlength="ANSWER_MAX_LENGTH"
              placeholder="Write the answer customers will see..."
              :aria-invalid="Boolean(answerError)"
              :class="cn(fieldClass, 'text-sm leading-relaxed resize-y')"
            />
            <p v-else-if="modalState.activeEntity.value.answer" class="text-sm text-foreground leading-relaxed whitespace-pre-line break-words">
              {{ modalState.activeEntity.value.answer }}
            </p>
            <p v-else class="text-xs text-muted-foreground">Not answered yet.</p>
            <p v-if="answerError" class="text-xs text-destructive">{{ answerError }}</p>
          </div>

          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-border pt-5">
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Product</dt>
              <dd class="mt-1">
                <NuxtLink
                  :to="`/product/${modalState.activeEntity.value.product.slug}/#faqs`"
                  target="_blank"
                  class="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary"
                >
                  {{ productName(modalState.activeEntity.value) }}
                  <ExternalLink class="w-3 h-3 shrink-0 text-muted-foreground" />
                </NuxtLink>
              </dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Asked by</dt>
              <dd class="mt-1 font-semibold text-foreground">{{ askerName(modalState.activeEntity.value) }}</dd>
              <dd
                v-if="modalState.activeEntity.value.contact_email || modalState.activeEntity.value.asked_by?.email"
                class="inline-flex items-center gap-1 text-muted-foreground"
              >
                <Mail class="w-3 h-3" />
                {{ modalState.activeEntity.value.contact_email || modalState.activeEntity.value.asked_by?.email }}
              </dd>
              <dd v-if="modalState.activeEntity.value.contact_phone" class="flex items-center gap-1 text-muted-foreground">
                <Phone class="w-3 h-3" />
                {{ modalState.activeEntity.value.contact_phone }}
              </dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Asked</dt>
              <dd class="mt-1 text-foreground">{{ formatDateTime(modalState.activeEntity.value.created_at) }}</dd>
            </div>
            <div v-if="modalState.activeEntity.value.answered_at">
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Answered</dt>
              <dd class="mt-1 text-foreground">
                {{ formatDateTime(modalState.activeEntity.value.answered_at) }}
                <span v-if="modalState.activeEntity.value.answered_by" class="text-muted-foreground">
                  by {{ modalState.activeEntity.value.answered_by.full_name || 'staff' }}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div
          v-if="canChange || canDelete"
          class="p-4 border-t border-border flex flex-wrap items-center justify-between gap-2.5"
        >
          <div class="flex items-center gap-2">
            <template v-if="canDelete">
              <UiButton
                v-if="!isConfirmingDelete"
                variant="ghost"
                class="rounded-xl h-9 px-3 gap-1.5 font-bold text-xs text-destructive hover:bg-destructive/10"
                :disabled="busyId !== null"
                @click="isConfirmingDelete = true"
              >
                <Trash2 class="w-3.5 h-3.5" />
                Delete
              </UiButton>
              <template v-else>
                <span class="text-xs font-semibold text-destructive">Delete this question?</span>
                <UiButton
                  variant="ghost"
                  class="rounded-xl h-9 px-3 font-bold text-xs"
                  :disabled="busyId !== null"
                  @click="isConfirmingDelete = false"
                >
                  Keep
                </UiButton>
                <UiButton
                  variant="outline"
                  class="rounded-xl h-9 px-3 gap-1.5 font-bold text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                  :disabled="busyId !== null"
                  @click="deleteQuestion(modalState.activeEntity.value)"
                >
                  <Loader2 v-if="busyId === modalState.activeEntity.value.id" class="w-3.5 h-3.5 animate-spin" />
                  <Trash2 v-else class="w-3.5 h-3.5" />
                  Delete
                </UiButton>
              </template>
            </template>
          </div>

          <div v-if="canChange" class="flex items-center gap-2">
            <UiButton
              v-if="modalState.activeEntity.value.status === 'PUBLISHED'"
              variant="outline"
              class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
              :disabled="busyId !== null"
              @click="setVisibility(modalState.activeEntity.value, false)"
            >
              <EyeOff class="w-3.5 h-3.5" />
              Hide
            </UiButton>
            <UiButton
              v-if="modalState.activeEntity.value.status === 'HIDDEN' && modalState.activeEntity.value.answer && !answerChanged"
              variant="outline"
              class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
              :disabled="busyId !== null"
              @click="setVisibility(modalState.activeEntity.value, true)"
            >
              <Send class="w-3.5 h-3.5" />
              Publish
            </UiButton>
            <UiButton
              v-if="modalState.activeEntity.value.status === 'PENDING' || answerChanged"
              variant="primary"
              class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
              :disabled="busyId !== null"
              @click="saveAnswer(modalState.activeEntity.value)"
            >
              <Loader2 v-if="busyId === modalState.activeEntity.value.id" class="w-3.5 h-3.5 animate-spin" />
              <Send v-else class="w-3.5 h-3.5" />
              {{ modalState.activeEntity.value.status === 'PENDING' ? 'Answer & Publish' : 'Save Answer' }}
            </UiButton>
          </div>
        </div>
      </div>
    </UiAdminModal>

    <!-- New FAQ Modal -->
    <UiAdminModal
      :is-open="isCreateOpen"
      max-width="max-w-2xl"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <form class="w-full flex flex-col cursor-default" novalidate @submit.prevent="submitCreate">
        <div class="p-6 border-b border-border flex items-start justify-between gap-4">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">New FAQ</span>
            <h3 class="text-[20px] font-display font-bold text-foreground">Add a question and answer</h3>
            <p class="text-xs text-muted-foreground mt-1">It is published on the product page straight away.</p>
          </div>
          <button
            type="button"
            class="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer shrink-0"
            aria-label="Close"
            title="Close"
            @click="modalState.closeModal()"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          <div class="space-y-1.5">
            <label for="faq-product" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Product *</label>
            <div v-if="selectedProduct" class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-input bg-muted/30">
              <span class="text-xs font-semibold text-foreground truncate">{{ decodeHtmlEntities(selectedProduct.name) }}</span>
              <button
                type="button"
                class="text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
                @click="selectedProduct = null"
              >
                Change
              </button>
            </div>
            <div v-else class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
              <input
                id="faq-product"
                v-model="productSearch"
                type="search"
                autocomplete="off"
                placeholder="Search products by name..."
                :aria-invalid="Boolean(createErrors.product)"
                :class="cn(fieldClass, 'pl-8')"
              />
              <Loader2 v-if="isSearchingProducts" class="w-3.5 h-3.5 absolute right-2.5 top-2.5 animate-spin text-muted-foreground" />
              <ul
                v-if="productResults.length > 0"
                class="mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-card divide-y divide-border/60"
                role="listbox"
                aria-label="Matching products"
              >
                <li v-for="p in productResults" :key="p.id">
                  <button
                    type="button"
                    role="option"
                    :aria-selected="false"
                    class="w-full text-left px-3 py-2 text-xs text-foreground hover:bg-muted cursor-pointer"
                    @click="pickProduct(p)"
                  >
                    {{ decodeHtmlEntities(p.name) }}
                  </button>
                </li>
              </ul>
              <p
                v-else-if="productSearch.trim() && !isSearchingProducts && productSearch.trim() === debouncedProductSearch.trim()"
                class="mt-1 text-[11px] text-muted-foreground"
              >
                No products match.
              </p>
            </div>
            <p v-if="createErrors.product" class="text-xs text-destructive">{{ createErrors.product }}</p>
          </div>

          <div class="space-y-1.5">
            <label for="faq-question" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Question *</label>
            <textarea
              id="faq-question"
              v-model="createForm.question"
              rows="2"
              :maxlength="QUESTION_MAX_LENGTH"
              :aria-invalid="Boolean(createErrors.question)"
              :class="cn(fieldClass, 'text-sm resize-y')"
            />
            <p v-if="createErrors.question" class="text-xs text-destructive">{{ createErrors.question }}</p>
          </div>

          <div class="space-y-1.5">
            <label for="faq-answer" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Answer *</label>
            <textarea
              id="faq-answer"
              v-model="createForm.answer"
              rows="5"
              :maxlength="ANSWER_MAX_LENGTH"
              :aria-invalid="Boolean(createErrors.answer)"
              :class="cn(fieldClass, 'text-sm leading-relaxed resize-y')"
            />
            <p v-if="createErrors.answer" class="text-xs text-destructive">{{ createErrors.answer }}</p>
          </div>

          <div class="space-y-1.5 max-w-[10rem]">
            <label for="faq-order" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Display order</label>
            <input
              id="faq-order"
              v-model.number="createForm.display_order"
              type="number"
              min="0"
              :class="fieldClass"
            />
            <p class="text-[11px] text-muted-foreground">Lower numbers show first.</p>
          </div>

          <p v-if="createErrors.general" class="text-xs text-destructive" role="alert">{{ createErrors.general }}</p>
        </div>

        <div class="p-4 border-t border-border flex items-center justify-end gap-2.5">
          <UiButton type="button" variant="ghost" class="rounded-xl h-9 px-4 font-bold text-xs" @click="modalState.closeModal()">
            Cancel
          </UiButton>
          <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs" :disabled="isCreating">
            <Loader2 v-if="isCreating" class="w-3.5 h-3.5 animate-spin" />
            <Plus v-else class="w-3.5 h-3.5" />
            Add FAQ
          </UiButton>
        </div>
      </form>
    </UiAdminModal>
  </NuxtLayout>
</template>
