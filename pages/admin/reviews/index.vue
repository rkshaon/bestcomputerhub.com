<!-- File: /pages/admin/reviews/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import {
  MessageSquareText,
  RefreshCw,
  Eye,
  Check,
  Ban,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
  Search,
  Star,
  ExternalLink,
  BadgeCheck
} from 'lucide-vue-next';
import { useReviewService } from '@/composables/useReviewService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { cn, formatDateTime, decodeHtmlEntities } from '@/utils';
import { REVIEW_STATUS } from '@/types';
import type { AdminReview, AdminReviewQueryParams, ReviewStatus } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Reviews',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'review_api.view_review';
const PERM_APPROVE = 'review_api.approve_review';
const PERM_REJECT = 'review_api.reject_review';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

/** `pending` is the default view: the moderation queue. */
type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';
const STATUS_FILTER_VALUES: Record<Exclude<StatusFilter, 'all'>, ReviewStatus> = {
  pending: REVIEW_STATUS.PENDING,
  approved: REVIEW_STATUS.APPROVED,
  rejected: REVIEW_STATUS.REJECTED
};

const STATUS_BADGES: Record<ReviewStatus, { label: string; className: string }> = {
  1: { label: 'Pending', className: 'bg-warning/10 text-warning border-warning/20' },
  2: { label: 'Approved', className: 'bg-success/10 text-success border-success/20' },
  3: { label: 'Rejected', className: 'bg-destructive/10 text-destructive border-destructive/20' }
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
  value === 'approved' || value === 'rejected' || value === 'all' ? value : 'pending';

const parseRating = (value: unknown): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return parsed >= 1 && parsed <= 5 ? parsed : 0;
};

const reviewService = useReviewService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canApprove = computed(() => hasPermission(PERM_APPROVE));
const canReject = computed(() => hasPermission(PERM_REJECT));

const reviews = ref<AdminReview[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const moderatingId = ref<number | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const statusFilter = ref<StatusFilter>(parseStatus(route.query.status));
const ratingFilter = ref<number>(parseRating(route.query.rating));
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const modalState = useAdminModalState<AdminReview>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0 || !canView.value) return null;
    return reviews.value.find((review) => review.id === id) ?? (await reviewService.getAdminReview(id));
  },
  onResolveError: (_identifier, err) => {
    if (err) handleApiError(err, 'Failed to load review.');
    modalState.closeModal({ replace: true });
  }
});

const isViewOpen = computed(
  () => modalState.isView.value && canView.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const productName = (review: AdminReview) => decodeHtmlEntities(review.product?.name || '');
const reviewerName = (review: AdminReview) => review.created_by?.full_name?.trim() || review.created_by?.email || 'Customer';
const statusBadge = (review: AdminReview) => STATUS_BADGES[review.status] ?? STATUS_BADGES[REVIEW_STATUS.PENDING];
const canApproveReview = (review: AdminReview) => canApprove.value && review.status !== REVIEW_STATUS.APPROVED;
const canRejectReview = (review: AdminReview) => canReject.value && review.status !== REVIEW_STATUS.REJECTED;

const fetchReviews = async () => {
  if (!canView.value) {
    reviews.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const params: AdminReviewQueryParams = { page: currentPage.value, page_size: itemsPerPage.value };
    if (debouncedSearch.value.trim()) params.search = debouncedSearch.value.trim();
    if (statusFilter.value !== 'all') params.status = STATUS_FILTER_VALUES[statusFilter.value];
    if (ratingFilter.value) params.rating = ratingFilter.value;
    const res = await reviewService.getAdminReviewsPage(params);
    reviews.value = res.results;
    totalCount.value = res.count;
    // A moderated review can leave a filtered page empty: step back a page.
    if (res.results.length === 0 && res.count > 0 && currentPage.value > 1) {
      currentPage.value = Math.max(1, Math.ceil(res.count / itemsPerPage.value));
    }
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch reviews.');
    reviews.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const moderate = async (review: AdminReview, decision: 'approve' | 'reject') => {
  const allowed = decision === 'approve' ? canApprove.value : canReject.value;
  if (!allowed || moderatingId.value !== null) return;
  moderatingId.value = review.id;
  try {
    if (decision === 'approve') {
      await reviewService.approveReview(review.id);
      toastSuccess('Review approved. It is now public on the product page.');
    } else {
      await reviewService.rejectReview(review.id);
      toastSuccess('Review rejected. The customer can submit a new review.');
    }
    if (modalState.activeEntity.value?.id === review.id) {
      modalState.activeEntity.value = await reviewService.getAdminReview(review.id);
    }
    await fetchReviews();
  } catch (err: unknown) {
    handleApiError(err, decision === 'approve' ? 'Failed to approve review.' : 'Failed to reject review.');
  } finally {
    moderatingId.value = null;
  }
};

// ── List state ↔ URL ────────────────────────────────────────────────────────
watch([itemsPerPage, statusFilter, ratingFilter, debouncedSearch], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReviews();
});

watch(currentPage, () => fetchReviews());

watch([currentPage, itemsPerPage, statusFilter, ratingFilter, debouncedSearch], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    status: statusFilter.value !== 'pending' ? statusFilter.value : undefined,
    rating: ratingFilter.value ? String(ratingFilter.value) : undefined,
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
    const nextRating = parseRating(q.rating);
    if (ratingFilter.value !== nextRating) ratingFilter.value = nextRating;
  }
);

onMounted(() => {
  fetchReviews();
});

const tableColumns = computed<UiTableColumn<AdminReview>[]>(() => [
  { key: 'review', label: 'Review', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'product', label: 'Product', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'customer', label: 'Customer', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'rating', label: 'Rating', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'created_at', label: 'Submitted', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' }
]);
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Reviews
        </h1>
      </div>
    </template>

    <template #header-actions>
      <UiButton
        v-if="canView"
        variant="outline"
        class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
        :disabled="isLoading"
        @click="fetchReviews"
      >
        <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
        <span>Refresh</span>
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
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view reviews.
        </p>
      </div>

      <template v-else>
        <!-- Compact List Toolbar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <MessageSquareText class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-foreground">Product Reviews</p>
              <p class="text-[11px] text-muted-foreground">
                {{ totalCount }} {{ totalCount === 1 ? 'review' : 'reviews' }}{{ statusFilter === 'pending' ? ' awaiting moderation' : '' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
            <div class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                v-model="searchQuery"
                type="search"
                placeholder="Search title, text, customer..."
                aria-label="Search reviews"
                class="h-9 w-56 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <label for="reviews-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Status:
            </label>
            <select
              id="reviews-status-filter"
              v-model="statusFilter"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>

            <label for="reviews-rating-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Rating:
            </label>
            <select
              id="reviews-rating-filter"
              v-model.number="ratingFilter"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
            >
              <option :value="0">All</option>
              <option v-for="r in [5, 4, 3, 2, 1]" :key="r" :value="r">{{ r }} star{{ r > 1 ? 's' : '' }}</option>
            </select>

            <label for="reviews-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Show:
            </label>
            <select
              id="reviews-page-size"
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
            <p class="text-lg font-bold text-foreground">Failed to Load Reviews</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchReviews">
            Try Again
          </UiButton>
        </div>

        <UiTable
          v-else
          :columns="tableColumns"
          :data="reviews"
          :loading="isLoading"
          key-field="id"
        >
          <template #cell-review="{ item }">
            <button
              type="button"
              class="block max-w-xs text-left cursor-pointer group"
              @click="modalState.openView(item.id)"
            >
              <span class="block text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">{{ item.title }}</span>
              <span class="block text-[11px] text-muted-foreground line-clamp-2 leading-snug mt-0.5">{{ item.body }}</span>
            </button>
          </template>

          <template #cell-product="{ item }">
            <NuxtLink
              :to="`/product/${item.product.slug}/`"
              target="_blank"
              class="inline-flex items-center gap-1 max-w-[14rem] text-xs font-semibold text-foreground hover:text-primary transition-colors"
              :title="productName(item)"
            >
              <span class="truncate">{{ productName(item) }}</span>
              <ExternalLink class="w-3 h-3 shrink-0 text-muted-foreground" />
            </NuxtLink>
          </template>

          <template #cell-customer="{ item }">
            <div class="max-w-[12rem]">
              <p class="text-xs font-semibold text-foreground truncate">{{ reviewerName(item) }}</p>
              <p v-if="item.created_by?.email" class="text-[11px] text-muted-foreground truncate">{{ item.created_by.email }}</p>
              <span v-if="item.is_verified_purchase" class="inline-flex items-center gap-1 text-[10px] font-bold text-primary mt-0.5">
                <BadgeCheck class="w-3 h-3" /> Verified purchase
              </span>
            </div>
          </template>

          <template #cell-rating="{ item }">
            <div class="flex items-center gap-0.5" role="img" :aria-label="`Rated ${item.rating} out of 5`">
              <Star
                v-for="s in 5"
                :key="s"
                :class="cn('w-3.5 h-3.5', s <= item.rating ? 'text-yellow-500 fill-current' : 'text-muted-foreground/30')"
              />
            </div>
          </template>

          <template #cell-status="{ item }">
            <span :class="cn('inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider', statusBadge(item).className)">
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
                title="View review"
                aria-label="View review"
                @click="modalState.openView(item.id)"
              >
                <Eye class="w-4 h-4" />
              </button>
              <button
                v-if="canApproveReview(item)"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-success hover:bg-success/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Approve review"
                aria-label="Approve review"
                :disabled="moderatingId !== null"
                @click="moderate(item, 'approve')"
              >
                <Loader2 v-if="moderatingId === item.id" class="w-4 h-4 animate-spin" />
                <Check v-else class="w-4 h-4" />
              </button>
              <button
                v-if="canRejectReview(item)"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Reject review"
                aria-label="Reject review"
                :disabled="moderatingId !== null"
                @click="moderate(item, 'reject')"
              >
                <Ban class="w-4 h-4" />
              </button>
            </div>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <MessageSquareText class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">
                  {{ statusFilter === 'pending' ? 'No Reviews Awaiting Moderation' : 'No Reviews Found' }}
                </p>
                <p class="text-xs max-w-sm mx-auto mt-1">
                  Customers who ordered a product can review it. New reviews appear here as Pending until approved.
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
              item-label="reviews"
              prefix-label="Showing"
              variant="footer"
            />
          </template>
        </UiTable>
      </template>
    </div>

    <!-- View Review Modal -->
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
        <p class="text-xs font-semibold">Loading review...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full flex flex-col cursor-default">
        <div class="p-6 border-b border-border flex items-start justify-between gap-4">
          <div class="min-w-0">
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Review #{{ modalState.activeEntity.value.id }}</span>
            <h3 class="text-[20px] font-display font-bold text-foreground leading-snug break-words">{{ modalState.activeEntity.value.title }}</h3>
            <div class="flex flex-wrap items-center gap-2 mt-2">
              <div class="flex items-center gap-0.5" role="img" :aria-label="`Rated ${modalState.activeEntity.value.rating} out of 5`">
                <Star
                  v-for="s in 5"
                  :key="s"
                  :class="cn('w-4 h-4', s <= modalState.activeEntity.value.rating ? 'text-yellow-500 fill-current' : 'text-muted-foreground/30')"
                />
              </div>
              <span :class="cn('inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider', statusBadge(modalState.activeEntity.value).className)">
                {{ statusBadge(modalState.activeEntity.value).label }}
              </span>
            </div>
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
          <p class="text-sm text-foreground leading-relaxed whitespace-pre-line break-words">{{ modalState.activeEntity.value.body }}</p>

          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-border pt-5">
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Product</dt>
              <dd class="mt-1">
                <NuxtLink
                  :to="`/product/${modalState.activeEntity.value.product.slug}/`"
                  target="_blank"
                  class="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary"
                >
                  {{ productName(modalState.activeEntity.value) }}
                  <ExternalLink class="w-3 h-3 shrink-0 text-muted-foreground" />
                </NuxtLink>
              </dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Customer</dt>
              <dd class="mt-1 font-semibold text-foreground">{{ reviewerName(modalState.activeEntity.value) }}</dd>
              <dd v-if="modalState.activeEntity.value.created_by?.email" class="text-muted-foreground">{{ modalState.activeEntity.value.created_by.email }}</dd>
              <dd v-if="modalState.activeEntity.value.is_verified_purchase" class="inline-flex items-center gap-1 font-bold text-primary mt-0.5">
                <BadgeCheck class="w-3.5 h-3.5" /> Verified purchase
              </dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Submitted</dt>
              <dd class="mt-1 text-foreground">{{ formatDateTime(modalState.activeEntity.value.created_at) }}</dd>
            </div>
            <div v-if="modalState.activeEntity.value.approved_at">
              <dt class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Approved</dt>
              <dd class="mt-1 text-foreground">
                {{ formatDateTime(modalState.activeEntity.value.approved_at) }}
                <span v-if="modalState.activeEntity.value.approved_by" class="text-muted-foreground">
                  by {{ modalState.activeEntity.value.approved_by.full_name || 'staff' }}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div
          v-if="canRejectReview(modalState.activeEntity.value) || canApproveReview(modalState.activeEntity.value)"
          class="p-4 border-t border-border flex items-center justify-end gap-2.5"
        >
          <UiButton
            v-if="canRejectReview(modalState.activeEntity.value)"
            variant="outline"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
            :disabled="moderatingId !== null"
            @click="moderate(modalState.activeEntity.value, 'reject')"
          >
            <Ban class="w-3.5 h-3.5" />
            Reject
          </UiButton>
          <UiButton
            v-if="canApproveReview(modalState.activeEntity.value)"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            :disabled="moderatingId !== null"
            @click="moderate(modalState.activeEntity.value, 'approve')"
          >
            <Loader2 v-if="moderatingId === modalState.activeEntity.value.id" class="w-3.5 h-3.5 animate-spin" />
            <Check v-else class="w-3.5 h-3.5" />
            Approve
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
