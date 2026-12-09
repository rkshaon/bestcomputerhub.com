<!-- File: /components/commerce/ProductReviews.vue -->
<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue';
import { Star, MessageSquarePlus, BadgeCheck, Loader2, X, ShoppingBag } from 'lucide-vue-next';
import { cn, formatDate } from '@/utils';
import { useAuthStore } from '@/stores/auth';
import { useReviewService } from '@/composables/useReviewService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { toastSuccess, extractErrorMessage } from '@/composables/useToast';
import type { ProductReview, ProductReviewSummary, ReviewEligibility } from '@/types';
import UiButton from '@/components/ui/Button.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';

interface Props {
  productId: number | string;
  productName: string;
}

const props = defineProps<Props>();

const PAGE_SIZE = 5;
const TITLE_MAX_LENGTH = 255;
const RATING_LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const;

const route = useRoute();
const authStore = useAuthStore();
const reviewService = useReviewService();

// ── Summary ───────────────────────────────────────────────────────────────
const summary = ref<ProductReviewSummary | null>(null);
const isSummaryLoading = ref(true);

const loadSummary = async () => {
  isSummaryLoading.value = true;
  try {
    summary.value = await reviewService.getReviewSummary(props.productId);
  } catch {
    summary.value = null;
  } finally {
    isSummaryLoading.value = false;
  }
};

const averageRating = computed(() => {
  const value = summary.value?.average_rating;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
});
const totalReviews = computed(() => summary.value?.total_reviews ?? 0);

// ── Eligibility (signed-in only): reviewing requires an order of this product ──
const eligibility = ref<ReviewEligibility | null>(null);
const isEligibilityLoading = ref(false);

const loadEligibility = async () => {
  if (!authStore.isLoggedIn) return;
  isEligibilityLoading.value = true;
  try {
    eligibility.value = await reviewService.getReviewEligibility(props.productId);
  } catch {
    // Keep the button available; the backend still refuses an ineligible submission.
    eligibility.value = null;
  } finally {
    isEligibilityLoading.value = false;
  }
};

// ── Review list (approved reviews + the customer's own pending review) ─────
const {
  items: reviews,
  hasMore,
  isLoading: isListLoading,
  isFetchingNextPage,
  error: listError,
  loadNextPage,
  refresh: refreshReviews
} = useInfinitePagination<ProductReview>({
  fetcher: ({ page }) => reviewService.getProductReviews(props.productId, { page, page_size: PAGE_SIZE }),
  pageSize: PAGE_SIZE,
  dedupeKey: (review) => review.id
});

const currentUserId = computed(() => (authStore.user?.id != null ? String(authStore.user.id) : null));

const isOwnReview = (review: ProductReview) =>
  currentUserId.value !== null && review.created_by != null && String(review.created_by.id) === currentUserId.value;

const ownReview = computed(() => reviews.value.find(isOwnReview) ?? null);

const hasReviewed = computed(() => eligibility.value?.reason === 'ALREADY_REVIEWED' || ownReview.value !== null);
const hasNotOrdered = computed(() => authStore.isLoggedIn && eligibility.value?.reason === 'NOT_PURCHASED');

const authorName = (review: ProductReview) => review.created_by?.full_name?.trim() || 'Customer';

const authorInitials = (review: ProductReview) => {
  const parts = authorName(review).split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return (first + last).toUpperCase() || 'C';
};

// ── Submit form ───────────────────────────────────────────────────────────
const isFormOpen = ref(false);
const isSubmitting = ref(false);
const hoverRating = ref(0);
const form = reactive({ rating: 0, title: '', body: '' });
const formErrors = reactive<{ rating: string; title: string; body: string; general: string }>({
  rating: '',
  title: '',
  body: '',
  general: ''
});

const displayedFormRating = computed(() => hoverRating.value || form.rating);

const resetForm = () => {
  form.rating = 0;
  form.title = '';
  form.body = '';
  hoverRating.value = 0;
  formErrors.rating = '';
  formErrors.title = '';
  formErrors.body = '';
  formErrors.general = '';
};

const openForm = () => {
  if (!authStore.isLoggedIn) {
    navigateTo({ path: '/login/', query: { redirect: `${route.path}#reviews` } });
    return;
  }
  resetForm();
  isFormOpen.value = true;
};

const closeForm = () => {
  isFormOpen.value = false;
  resetForm();
};

const validateForm = () => {
  formErrors.rating = form.rating >= 1 && form.rating <= 5 ? '' : 'Please select a rating.';
  formErrors.title = form.title.trim() ? '' : 'Please add a title.';
  formErrors.body = form.body.trim() ? '' : 'Please write your review.';
  return !formErrors.rating && !formErrors.title && !formErrors.body;
};

const applyFieldErrors = (err: unknown) => {
  const data = (err as { data?: { errors?: Record<string, unknown> } & Record<string, unknown> })?.data;
  const fields = (data?.errors ?? data) as Record<string, unknown> | undefined;
  const first = (value: unknown) => (Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '');
  if (fields && typeof fields === 'object') {
    formErrors.rating = first(fields.rating);
    formErrors.title = first(fields.title);
    formErrors.body = first(fields.body);
  }
  if (!formErrors.rating && !formErrors.title && !formErrors.body) {
    formErrors.general = extractErrorMessage(err, 'Failed to submit your review. Please try again.');
  }
};

const submitReview = async () => {
  if (isSubmitting.value) return;
  formErrors.general = '';
  if (!validateForm()) return;

  isSubmitting.value = true;
  try {
    await reviewService.createReview({
      product: Number(props.productId),
      rating: form.rating,
      title: form.title.trim(),
      body: form.body.trim()
    });
    toastSuccess('Thanks for your review!');
    eligibility.value = { can_review: false, reason: 'ALREADY_REVIEWED' };
    closeForm();
    await refreshReviews();
  } catch (err: unknown) {
    applyFieldErrors(err);
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  loadSummary();
  loadEligibility();
});
</script>

<template>
  <section class="space-y-4 sm:space-y-6" aria-labelledby="product-reviews-heading">
    <!-- Summary -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 bg-muted/20 p-4 sm:p-6 rounded-2xl sm:rounded-[2.5rem] border">
      <div class="space-y-1 sm:space-y-2">
        <h3 id="product-reviews-heading" class="text-[20px] font-display font-bold">Customer Reviews</h3>
        <div v-if="isSummaryLoading" class="h-5 w-48 rounded-full bg-muted animate-pulse" aria-hidden="true" />
        <div v-else-if="averageRating !== null && totalReviews > 0" class="flex flex-wrap items-center gap-2">
          <div class="flex" role="img" :aria-label="`Rated ${averageRating.toFixed(1)} out of 5`">
            <Star
              v-for="s in 5"
              :key="s"
              :class="cn('w-4 h-4', s <= Math.round(averageRating) ? 'text-yellow-500 fill-current' : 'text-muted-foreground/40')"
            />
          </div>
          <span class="text-xs sm:text-sm font-bold">{{ averageRating.toFixed(1) }} out of 5</span>
          <span class="text-xs sm:text-sm text-muted-foreground">
            Based on {{ totalReviews }} {{ totalReviews === 1 ? 'review' : 'reviews' }}
          </span>
        </div>
        <p v-else class="text-xs sm:text-sm text-muted-foreground">No reviews yet. Share your experience with this product.</p>
      </div>

      <div v-if="hasReviewed" class="flex items-center gap-2 text-xs sm:text-sm font-bold text-muted-foreground shrink-0">
        <BadgeCheck class="w-4 h-4 text-primary" />
        You have reviewed this product
      </div>
      <p
        v-else-if="hasNotOrdered"
        class="flex items-start gap-2 text-xs sm:text-sm text-muted-foreground sm:max-w-xs"
      >
        <ShoppingBag class="w-4 h-4 text-primary shrink-0 mt-0.5" />
        Only customers who have ordered this product can review it.
      </p>
      <UiButton
        v-else-if="!isFormOpen && !isEligibilityLoading"
        variant="outline"
        class="rounded-full font-bold px-6 sm:px-8 h-10 sm:h-12 border-primary/20 text-primary hover:bg-primary/5 text-xs sm:text-sm w-full sm:w-auto shrink-0"
        @click="openForm"
      >
        <MessageSquarePlus class="w-4 h-4 mr-2" />
        {{ authStore.isLoggedIn ? 'Write a Review' : 'Sign in to Review' }}
      </UiButton>
    </div>

    <!-- Write a review -->
    <form
      v-if="isFormOpen"
      class="p-4 sm:p-6 bg-card border rounded-2xl sm:rounded-[2rem] space-y-4"
      novalidate
      @submit.prevent="submitReview"
    >
      <div class="flex items-start justify-between gap-3">
        <div>
          <h4 class="text-[18px] font-bold">Write a review</h4>
          <p class="text-xs text-muted-foreground mt-0.5">Share your experience with other customers.</p>
        </div>
        <button
          type="button"
          class="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          aria-label="Cancel review"
          title="Cancel review"
          @click="closeForm"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <fieldset class="space-y-1.5">
        <legend class="text-sm font-bold mb-1.5">Your rating <span class="text-destructive">*</span></legend>
        <div class="flex items-center gap-3" @mouseleave="hoverRating = 0">
          <div class="flex items-center gap-1">
            <label
              v-for="s in 5"
              :key="s"
              class="cursor-pointer p-0.5 rounded-md focus-within:ring-2 focus-within:ring-ring"
              :title="RATING_LABELS[s - 1]"
              @mouseenter="hoverRating = s"
            >
              <input
                v-model="form.rating"
                type="radio"
                name="review-rating"
                class="sr-only"
                :value="s"
                :aria-label="`${s} star${s > 1 ? 's' : ''} — ${RATING_LABELS[s - 1]}`"
              />
              <Star
                :class="cn('w-7 h-7 transition-colors', s <= displayedFormRating ? 'text-yellow-500 fill-current' : 'text-muted-foreground/40')"
              />
            </label>
          </div>
          <span v-if="displayedFormRating" class="text-xs font-bold text-muted-foreground">
            {{ RATING_LABELS[displayedFormRating - 1] }}
          </span>
        </div>
        <p v-if="formErrors.rating" class="text-xs text-destructive">{{ formErrors.rating }}</p>
      </fieldset>

      <div class="space-y-1.5">
        <label for="review-title" class="text-sm font-bold">Title <span class="text-destructive">*</span></label>
        <input
          id="review-title"
          v-model="form.title"
          type="text"
          :maxlength="TITLE_MAX_LENGTH"
          placeholder="Summarise your experience"
          :aria-invalid="Boolean(formErrors.title)"
          class="w-full h-10 px-3.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <p v-if="formErrors.title" class="text-xs text-destructive">{{ formErrors.title }}</p>
      </div>

      <div class="space-y-1.5">
        <label for="review-body" class="text-sm font-bold">Review <span class="text-destructive">*</span></label>
        <textarea
          id="review-body"
          v-model="form.body"
          rows="5"
          :placeholder="`What did you like or dislike about ${productName}?`"
          :aria-invalid="Boolean(formErrors.body)"
          class="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <p v-if="formErrors.body" class="text-xs text-destructive">{{ formErrors.body }}</p>
      </div>

      <p v-if="formErrors.general" class="text-sm text-destructive" role="alert">{{ formErrors.general }}</p>

      <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
        <UiButton type="button" variant="ghost" class="rounded-full h-10 px-5 text-xs font-bold" @click="closeForm">
          Cancel
        </UiButton>
        <UiButton type="submit" class="rounded-full h-10 px-6 text-xs font-bold" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-4 h-4 mr-2 animate-spin" />
          Submit Review
        </UiButton>
      </div>
    </form>

    <!-- Reviews -->
    <div v-if="isListLoading && reviews.length === 0" class="space-y-3 sm:space-y-4" aria-busy="true">
      <div v-for="n in 2" :key="n" class="h-32 rounded-2xl sm:rounded-[2rem] border bg-muted/30 animate-pulse" />
    </div>

    <p v-else-if="listError && reviews.length === 0" class="text-sm text-muted-foreground text-center py-6">
      Reviews could not be loaded right now.
      <button type="button" class="text-primary font-bold hover:underline cursor-pointer" @click="refreshReviews">Try again</button>
    </p>

    <div v-else-if="reviews.length > 0" class="space-y-3 sm:space-y-4">
      <article
        v-for="review in reviews"
        :key="review.id"
        class="p-4 sm:p-6 bg-card border rounded-2xl sm:rounded-[2rem] space-y-3"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-muted flex items-center justify-center font-bold text-sm sm:text-base text-primary shrink-0" aria-hidden="true">
              {{ authorInitials(review) }}
            </div>
            <div class="space-y-0.5">
              <p class="font-bold text-sm sm:text-base">
                {{ authorName(review) }}<span v-if="isOwnReview(review)" class="text-muted-foreground font-medium"> (you)</span>
              </p>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <time :datetime="review.created_at">{{ formatDate(review.created_at) }}</time>
                <span v-if="review.is_verified_purchase" class="inline-flex items-center gap-1 font-bold text-primary">
                  <BadgeCheck class="w-3.5 h-3.5" /> Verified purchase
                </span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1" role="img" :aria-label="`Rated ${review.rating} out of 5`">
            <Star
              v-for="s in 5"
              :key="s"
              :class="cn('w-4 h-4', s <= review.rating ? 'text-yellow-500 fill-current' : 'text-muted-foreground/40')"
            />
          </div>
        </div>

        <h4 class="text-[18px] font-bold leading-snug break-words">{{ review.title }}</h4>
        <p class="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line break-words">{{ review.body }}</p>
      </article>

      <UiInfiniteScroll
        :has-more="hasMore"
        :is-loading="isFetchingNextPage"
        :error="listError"
        :show-end-text="false"
        @load-more="loadNextPage"
        @retry="loadNextPage"
      />
    </div>
  </section>
</template>
