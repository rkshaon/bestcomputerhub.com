# Frontend Component Inventory

This document provides a verified, maintainable inventory of meaningful frontend components in the project. It serves as an authoritative reference for AI coding agents and developers to prevent duplicate component creation and encourage reuse.

---

## Inventory Classification System

Components are classified using four standard metadata properties:

1. **Component Type**:
   - `Shared UI`: Generic visual primitives with no direct domain coupling.
   - `Layout`: Structural application frames, headers, footers, and overlays.
   - `Domain component`: Storefront e-commerce domain presentation.
   - `Feature component`: Domain-specific workflow module or dashboard widget.
   - `Form component`: Data input, validation, and editing dialogs/forms.
   - `Data-display`: Tables, cards, stats displays, and list visualizers.
   - `Page-specific component`: Dedicated subcomponent tied to one specific route.

2. **Scope**: `Storefront` | `Admin` | `Shared`

3. **Reusability Level**: `High` | `Medium` | `Low`

---

## 1. Shared UI Primitives (`/components/ui/`)

### `<UiButton>` / `<Button>`
- **Exact File Location**: `/components/ui/Button.vue`
- **Component Type**: Shared UI
- **Scope**: Shared
- **Purpose**: Polymorphic button and link primitive supporting multiple visual variants, sizes, states, and NuxtLink navigation.
- **Routes/Pages Used**: Reused across all Storefront and Admin pages, forms, modals, header CTAs, and empty states.
- **Main Responsibilities**:
  - Render accessible `<button>` or `<NuxtLink>` based on `to` prop.
  - Enforce consistent styling, padding, focus rings, disabled state pointer suppression.
  - Support visual variants: `primary`, `secondary`, `outline`, `ghost`, `destructive`.
  - Support sizes: `sm`, `md`, `lg`, `icon`.
- **What It Explicitly Does Not Own**: Form submission logic, click action side-effects, or route authorization.
- **State Owned**: Computed tag (`button` vs `NuxtLink`).
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility (`/utils/index.ts`).
- **Responsive Responsibility**: Touch-friendly minimum target heights (`h-8`, `h-10`, `h-12`), flex alignment, `shrink-0`.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Automatic tag switching based on `to` prop presence; `cn` class merging.
- **Known Architectural Risks**: None.

---

### `<UiBadge>`
- **Exact File Location**: `/components/ui/UiBadge.vue`
- **Component Type**: Shared UI / Data-display
- **Scope**: Shared
- **Purpose**: Semantic status, tag, and notification count badge primitive.
- **Routes/Pages Used**: Storefront product cards, discount badges, cart count; Admin order status badges, user role badges, stock status indicators.
- **Main Responsibilities**:
  - Render color-coded semantic badge tags (`primary`, `secondary`, `success`, `warning`, `error`, `info`, `ghost`).
  - Support size options (`xs`, `sm`, `md`).
- **What It Explicitly Does Not Own**: Status calculation rules or domain state.
- **State Owned**: None (stateless presentation).
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility.
- **Responsive Responsibility**: `whitespace-nowrap`, `shrink-0`.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Consistent rounded pill borders and uppercase font tracking.
- **Known Architectural Risks**: None.

---

### `<UiCopyButton>`
- **Exact File Location**: `/components/ui/UiCopyButton.vue`
- **Component Type**: Shared UI / Action
- **Scope**: Shared
- **Purpose**: Small icon button that copies a value (a phone number, an email address) to the clipboard.
- **Routes/Pages Used**: `/admin/customers/{id}/`: the profile panel (`AdminCustomerInfoPanel`), the address cards (`AdminCustomerAddressesTab`) and the phone verification history (`AdminPhoneVerificationHistory`).
- **Main Responsibilities**:
  - Props `value` and `label` (what is copied, e.g. "phone number"; used for the tooltip, `aria-label` and toast). Renders nothing when `value` is empty.
  - Copies with the Clipboard API and falls back to a hidden textarea where it is unavailable (plain HTTP); shows a check mark for 2 seconds and a success toast, or an error toast when the browser refuses.
  - Stops the click from reaching a parent link or row.
- **What It Explicitly Does Not Own**: Formatting or validating the value.
- **State Owned**: A short-lived "copied" flag.
- **Calls API**: No
- **Related Composables/Services**: `toastSuccess` / `toastError` from `useToast`.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Keyboard accessible (real `<button>`), never navigates.
- **Known Architectural Risks**: None.

---

### `<UiBrandLogo>`
- **Exact File Location**: `/components/ui/UiBrandLogo.vue`
- **Component Type**: Shared UI
- **Scope**: Shared
- **Purpose**: Brand identity logo image and typography wordmark display.
- **Routes/Pages Used**: Storefront Header, Footer, Admin Header, Mobile Navigation Drawer, Checkout Header.
- **Main Responsibilities**:
  - Render brand logo SVG (`/logo.svg`) with optional text wordmark.
  - Support size presets (`sm`, `md`, `lg`, `xl`).
- **What It Explicitly Does Not Own**: Navigation routing (wrapped by parent in `NuxtLink`).
- **State Owned**: Computed size classes.
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility.
- **Responsive Responsibility**: Responsive font sizes (`text-sm sm:text-base` etc.) and text display toggling (`showText` prop).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Brand typography hierarchy (`Best Computer Hub` styling).
- **Known Architectural Risks**: None.

---

### `<UiLoader>`
- **Exact File Location**: `/components/ui/UiLoader.vue`
- **Component Type**: Shared UI
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: Generic reusable loading indicator displaying the round brand logo (`/favicon.svg`) with continuous CSS rotation around its center, adaptive sizing, `prefers-reduced-motion` support, and optional accessible status label.
- **Routes/Pages Used**: Mounted for storefront page navigation via `/components/layout/NavigationLoader.vue` (inside `/layouts/default.vue`), and available globally via Nuxt auto-import (`<UiLoader />`) across Storefront and Admin contexts.
- **Main Responsibilities**:
  - Render `/favicon.svg` directly as an aspect-ratio-preserved square image (`width="200"`, `height="200"`, `aspect-square`, `object-contain`) with no decorative clipping or background overlays.
  - Animate smooth CSS rotation (`1.4s linear infinite`, `transform-origin: center`) without JavaScript timers; stops rotation automatically under `prefers-reduced-motion: reduce`.
  - Support adaptive default sizing (`size="auto"` scales via `clamp(1.75rem, 3.5vw, 3rem)` bounded by `max-w-full max-h-full`), preset sizes (`xs` `16px`, `sm` `20px`, `md` `32px`, `lg` `48px`, `xl` `64px`), Tailwind dimension class overrides (e.g. `w-10 h-10`), and numeric/CSS-length overrides (`:size="24"`, `size="2.5rem"`).
  - Support container centering via `centered` (`flex w-full h-full items-center justify-center`) while keeping the default inline (`inline-flex`) so parents control layout, dimensions, and overlays.
  - Provide accessible `role="status"` / `aria-live="polite"` labeling (`label` defaults to `'Loading...'`; screen-reader-only by default, or visibly rendered below the logo when `showLabel` is `true`; pass `label=""` inside buttons with their own status text).
- **Props & Defaults**:
  - `size?: 'auto' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number | string` (default: `'auto'`)
  - `centered?: boolean` (default: `false`)
  - `label?: string` (default: `'Loading...'`)
  - `showLabel?: boolean` (default: `false`)
  - `class?: string` (default: `''`)
- **Usage Examples**:
  - **Full-page loading** (parent controls container height/overlay):
    ```vue
    <div class="min-h-[60vh] w-full flex items-center justify-center">
      <UiLoader size="xl" show-label label="Loading page..." />
    </div>
    ```
  - **Page or section loading**:
    ```vue
    <section class="py-16 flex items-center justify-center">
      <UiLoader size="lg" show-label label="Loading section..." />
    </section>
    ```
  - **Card or widget loading**:
    ```vue
    <UiCard padding="lg" class="h-48">
      <UiLoader size="md" centered label="Loading widget..." />
    </UiCard>
    ```
  - **Modal loading**:
    ```vue
    <UiAdminModal v-model="isOpen" title="Details">
      <div class="py-10 flex items-center justify-center">
        <UiLoader size="md" show-label label="Loading details..." />
      </div>
    </UiAdminModal>
    ```
  - **Inline / button loading**:
    ```vue
    <UiButton :disabled="isSubmitting" class="gap-2">
      <UiLoader v-if="isSubmitting" size="xs" label="" />
      <span>{{ isSubmitting ? 'Saving...' : 'Save' }}</span>
    </UiButton>
    ```
- **What It Explicitly Does Not Own**: Fixed viewport positioning, full-screen backdrop overlays, or asynchronous request/loading state management.
- **State Owned**: Computed size and label presentation state only (zero animation timers).
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility (`/utils/index.ts`).
- **Responsive Responsibility**: Adaptive default clamp scaling (`28px`–`48px`), `max-w-full max-h-full` containment, and `aspect-square` lock to prevent layout shifts.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Pure CSS rotation of `/favicon.svg`, `prefers-reduced-motion` compliance, no forced overlay/fixed positioning, and valid `<span>` markup for inline/button contexts.
- **Known Architectural Risks**: None.

---

### `<UiBreadcrumbs>`
- **Exact File Location**: `/components/ui/UiBreadcrumbs.vue`
- **Component Type**: Shared UI / Navigation
- **Scope**: Shared
- **Purpose**: Accessible breadcrumb trail navigation with HTML entity decoding.
- **Routes/Pages Used**: Storefront Product detail (`/product/[slug]/`), Category (`/product-category/.../`), Brand (`/brand/[slug]/`), Admin subpages.
- **Main Responsibilities**:
  - Render sequential breadcrumb links terminated by the active page name.
  - Automatically decode HTML entities in breadcrumb names via `decodeHtmlEntities`.
  - Preserve trailing slash storefront URL conventions.
- **What It Explicitly Does Not Own**: Breadcrumb array resolution (accepts `items` prop).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: Uses `decodeHtmlEntities` utility (`/utils/index.ts`).
- **Responsive Responsibility**: Horizontal scroll containment (`overflow-x-auto whitespace-nowrap`), text truncation on small screens (`max-w-[160px] sm:max-w-[260px]`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Must decode HTML entities in category/product names and preserve trailing slash link URLs.
- **Known Architectural Risks**: None.

---

### `<UiCard>`
- **Exact File Location**: `/components/ui/UiCard.vue`
- **Component Type**: Shared UI
- **Scope**: Shared
- **Purpose**: Structural surface container with configurable visual variants and padding options.
- **Routes/Pages Used**: Admin dashboard widgets, Admin list wrappers, Storefront checkout, user account panels, product details.
- **Main Responsibilities**:
  - Provide rounded card shell (`rounded-[2.5rem]`) with semantic design tokens (`bg-card`, `border-border`).
  - Support visual variants (`default`, `glass`, `outline`, `flat`).
  - Support padding presets (`none`, `sm`, `md`, `lg`, `xl`).
  - Optional hover animation (`hover:scale-[1.01]`).
- **What It Explicitly Does Not Own**: Inner card layout or domain entity logic.
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility.
- **Responsive Responsibility**: Responsive padding option pass-through.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Strict adherence to design tokens and border radius standards.
- **Known Architectural Risks**: None.

---

### `<UiPagination>`
- **Exact File Location**: `/components/ui/UiPagination.vue`
- **Component Type**: Shared UI / Navigation / Data-display
- **Scope**: Shared
- **Purpose**: Standardized numbered pagination bar for discrete paginated list and table views.
- **Routes/Pages Used**: Storefront product listings (`/products`, `/product-category/.../`), all Admin list tables (Products, Categories, Brands, Users, Roles, Orders, Inventory, etc.).
- **Main Responsibilities**:
  - Display exact record summary (`Showing 1–10 of 1,572`).
  - Render Previous/Next navigation controls.
  - Compute visible page number slots with ellipsis (`...`) for skipped ranges.
  - Maintain fixed layout width to prevent layout shifts during page navigation.
  - Emit `update:currentPage` / `pageChange` events.
- **What It Explicitly Does Not Own**: Data fetching, API requests, or page size selector state.
- **State Owned**: Computed pagination slots array (`paginationSlots`), item range calculation (`startItem`, `endItem`).
- **Calls API**: No
- **Related Composables/Services**: Uses `cn` utility.
- **Responsive Responsibility**: Scaled container padding (`p-4 sm:p-6`), horizontal scroll containment (`max-w-full overflow-x-auto py-1 scrollbar-none`), responsive touch button sizes (`w-9 h-9 sm:w-10 sm:h-10`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Standard pagination UI contract defined in `AGENTS.md` (no local pagination duplication permitted).
- **Known Architectural Risks**: None.

---

### `<AdminPhoneVerificationHistory>`
- **Exact File Location**: `/components/admin/AdminPhoneVerificationHistory.vue`
- **Component Type**: Admin / Read-only list
- **Scope**: Admin customer details page (Phone verification tab) and the user details/edit dialog (`UserFormModal`), each only with `sms_api.view_phoneverification`
- **Purpose**: Shows when codes were sent to an account and what happened: sent time, phone, wrong codes, status (Verified / Waiting for code / Expired / Locked) and verified time.
- **Props**: `userId` (the account id; for a customer, `user_id` from the customer detail).
- **Calls API**: Yes, through `usePhoneVerificationHistory`; paginated (10 per page), with a retry on error.

---

### `<AdminSmsTotalsCards>`
- **Exact File Location**: `/components/admin/sms/AdminSmsTotalsCards.vue`
- **Component Type**: Admin display component
- **Scope**: Admin
- **Purpose**: Two current-total cards for the SMS Lists page (lists, numbers; `GET /api/v1/sms-contact-lists/summary/`) and the Do-not-message page (blocked numbers, customers opted out; `GET /api/v1/sms-do-not-message/summary/`).
- **Routes/Pages Used**: `/admin/sms/lists/`, `/admin/sms/do-not-message/`. Props: `cards` (`SmsTotalsCard[]`: key, label, value, note, icon, tone), `isLoading`, `error`; emits `retry`.
- **What It Explicitly Does Not Own**: Fetching (the page does, and refreshes it with its Refresh button and after a change). The cards are not buttons, since there is nothing to filter by, and there is no period.
- **Known Architectural Risks**: None.

---

### `<AdminSmsLogSummaryCards>`, `<AdminSmsCampaignSummaryCards>`, `<AdminSmsCampaignProgressCards>` & `<AdminSmsPeriodToggle>`
- **Files**: `components/admin/sms/AdminSmsLogSummaryCards.vue`, `AdminSmsCampaignSummaryCards.vue`, `AdminSmsCampaignProgressCards.vue`, `AdminSmsPeriodToggle.vue`
- **Purpose**: Summary cards for the SMS pages, built on `AdminStatCard`, display only (the page fetches). `AdminSmsLogSummaryCards` (`summary`, `isLoading`, `error`, `selected` statuses; emits `select`, `retry`) shows Messages, Sent, Failed (failure rate) and In progress from `GET /api/v1/sms-logs/summary/` (it follows the log's search, campaign and Type filters; the page's Type dropdown is `?type=`, options in `SMS_TYPE_OPTIONS` of `utils/smsLog.ts`); a card selects the matching status chips and is highlighted when exactly those are selected. `AdminSmsCampaignSummaryCards` (`summary`, `selected` status; emits `select`, `retry`) shows Campaigns, Sending, Scheduled (next send) and Messages sent from `GET /api/v1/sms-campaigns/summary/`; the campaigns page also shows a red warning above the cards when the summary's `stalled` count is above 0, and a **Stalled · <time>** badge under the status of each stalled row (`formatOverdue` in `utils/smsCampaign.ts`). `AdminSmsCampaignProgressCards` (`campaign`; emits `open-log`) shows Recipients, Sent, Failed, Waiting and Skipped from the campaign's own `progress`; Sent and Failed open that campaign's messages in the log. `AdminSmsPeriodToggle` (`v-model`) is the Today · 7 days · 30 days · All time window (`?period=`, default 7 days; helpers in `utils/smsCampaign.ts`).

### `<AdminEmailTabs>` & `<AdminEmailLogSummaryCards>`
- **Files**: `components/admin/email/AdminEmailTabs.vue`, `AdminEmailLogSummaryCards.vue`
- **Component Type**: Admin / Email
- **Scope**: `/admin/email` (Logs), `/admin/email/templates`, `/admin/email/do-not-message`, `/admin/email/lists`, `/admin/email/campaigns`, `/admin/email/campaigns/{id}`
- **Purpose**: Twins of `AdminSmsTabs`/`AdminSmsLogSummaryCards` for the email admin feature, not a shared/generalized component (mirrors the project's existing choice to keep SMS and email as separate, parallel admin apps). `AdminEmailTabs` (`active` prop) is the Logs · Campaigns · Templates · Lists · Do not message tab bar, each tab shown by its own view permission; it also renders `AdminEmailOngoingBanner` (a sending-campaigns banner, twin of `AdminSmsOngoingBanner`) right under the nav, so it shows on every email admin page. `AdminEmailLogSummaryCards` (`summary`, `isLoading`, `error`, `selected` statuses; emits `select`, `retry`) shows Messages, Sent (accepted by the mail server), Failed (failure rate) and In progress from `GET /api/v1/email-logs/summary/` (follows the log's search, campaign, Type and provider filters; the page's Type dropdown options are in `EMAIL_TYPE_OPTIONS` of `utils/emailLog.ts`). Both reuse `AdminSmsPeriodToggle` directly for the Today · 7 days · 30 days · All time window, since `EmailSummaryPeriod` and `SmsSummaryPeriod` are the same type.
- **Calls API**: Neither directly; the page fetches through `useEmailService`.

---

### `<AdminEmailTotalsCards>`
- **Exact File Location**: `/components/admin/email/AdminEmailTotalsCards.vue`
- **Component Type**: Admin display component
- **Scope**: Admin / Email — the Do Not Message page (blocked addresses, customers opted out; `GET /api/v1/email-do-not-message/summary/`) and the Lists page (lists, addresses; `GET /api/v1/email-contact-lists/summary/`)
- **Purpose**: Twin of `AdminSmsTotalsCards` (already generic in its props shape, but kept as its own file per the project's existing choice to keep SMS and email as separate, parallel admin apps rather than one shared generalized component).
- **Routes/Pages Used**: `/admin/email/do-not-message/`, `/admin/email/lists/`. Props: `cards` (`EmailTotalsCard[]`: key, label, value, note, icon, tone), `isLoading`, `error`; emits `retry`.
- **What It Explicitly Does Not Own**: Fetching (the page does). The cards are not buttons, since there is nothing to filter by, and there is no period.
- **Known Architectural Risks**: None.

---

### `<AdminEmailImportModal>` & `<AdminEmailContactsModal>`
- **Exact File Locations**: `/components/admin/email/AdminEmailImportModal.vue`, `/components/admin/email/AdminEmailContactsModal.vue`
- **Component Type**: Admin dialog components
- **Scope**: Admin / Email — the Lists page (`/admin/email/lists/`): importing a new list or appending to an existing one (`AdminEmailImportModal`), and viewing the addresses already in a list (`AdminEmailContactsModal`)
- **Purpose**: Twins of `AdminSmsImportModal`/`AdminSmsContactsModal`. `AdminEmailImportModal` drops the leading-zero checkbox/report line entirely — there is no such concept for email addresses, only for Bangladeshi phone numbers.
- **Routes/Pages Used**: `/admin/email/lists/`. Props: `isOpen`, `list?: EmailContactList | null` (append target, or view target); `AdminEmailImportModal` emits `close`/`saved(listId)`, `AdminEmailContactsModal` emits `close`.
- **What It Explicitly Does Not Own**: Opening/closing itself — the page drives both through `useAdminModalState` (`?modal=edit&id=` for append, `?modal=view&id=` for the contacts list), since `EmailContactListViewSet` supports retrieve by id, unlike SMS's twins which still use local `ref`s (not changed here, out of scope).
- **Known Architectural Risks**: None.

---

### `<AdminEmailCampaignForm>`, `<AdminEmailCampaignProgressCards>`, `<AdminEmailCampaignSummaryCards>` & `<AdminEmailOngoingBanner>`
- **Exact File Locations**: `/components/admin/email/AdminEmailCampaignForm.vue`, `AdminEmailCampaignProgressCards.vue`, `AdminEmailCampaignSummaryCards.vue`, `AdminEmailOngoingBanner.vue`
- **Component Type**: Admin dialog/display components
- **Scope**: `/admin/email/campaigns/`, `/admin/email/campaigns/{id}/`, and (the banner only) every email admin page via `AdminEmailTabs`
- **Purpose**: Twins of `AdminSmsCampaignForm`/`AdminSmsCampaignProgressCards`/`AdminSmsCampaignSummaryCards`/`AdminSmsOngoingBanner`. `AdminEmailCampaignSummaryCards` is kept as its own file even though `EmailCampaignSummary` is structurally identical to `SmsCampaignSummary` — same reasoning as `AdminEmailTotalsCards`. `AdminEmailCampaignForm` drops sender type entirely (no such concept for email) and uses `UiRichTextEditor` for the body instead of a plain textarea (confirmed it re-syncs its contenteditable on an external `modelValue` change, e.g. from picking a template, so no forced remount is needed). The form, the campaign detail page and the preview both render the HTML body in a sandboxed `<iframe sandbox="" :srcdoc>`, never `v-html`, for the same reason templates.vue's preview does.
- **Routes/Pages Used**: see Scope. `AdminEmailCampaignForm` props `isOpen`, `campaign?: EmailCampaign | null`, emits `close`/`saved`. `AdminEmailCampaignProgressCards` prop `campaign: EmailCampaign`, emits `open-log(statuses: EmailStatus[])`. `AdminEmailCampaignSummaryCards` props `summary`, `isLoading`, `error`, `selected`, emits `retry`/`select`. `AdminEmailOngoingBanner` takes no props (reads `useOngoingEmailCampaigns`).
- **What It Explicitly Does Not Own**: Sending/cancelling/testing — those are state transitions on the campaign detail page itself, not CRUD, so they stay as plain `ref`-driven dialogs rather than URL-driven ones.
- **Known Architectural Risks**: None.

---

### `<AdminSmsTabs>`, `<AdminSmsMessageField>` & `<AdminSmsCampaignForm>`
- **Exact File Location**: `/components/admin/sms/`
- **Component Type**: Admin / SMS
- **Scope**: `/admin/sms` (Logs), `/admin/sms/templates`, `/admin/sms/campaigns` and `/admin/sms/campaigns/{id}`
- **Purpose**: `AdminSmsTabs` (`active` prop) is the Logs · Campaigns · Templates tab bar, each tab shown by its view permission, with `AdminSmsOngoingBanner` below it: campaigns with status `SENDING` (name link, sent / total, progress bar, failed count), shown only when one is sending; it turns red ("stopped sending", with how long the next batch is overdue) when the backend marks a campaign `stalled`, meaning Celery Beat or the worker is probably down. Its data comes from `useOngoingSmsCampaigns` (shared state, refreshed on route change and every 20 s while something is sending, paused in a hidden tab, only with `sms_api.view_smscampaign`), which also drives the pulsing count badge on the sidebar SMS item in `layouts/admin.vue`. `AdminSmsMessageField` (`v-model`, `id`) is a message box with `{first_name}`/`{full_name}`/`{store}` insert buttons and an estimated size with a Unicode warning. `AdminSmsCampaignForm` (`isOpen`, `campaign?`; emits `close`, `saved`) is the create/edit-draft modal: name, optional template, message, Sender (Masked or Non-masked radio buttons in one row, Masked by default), All or Selected customers (searchable picker with chips).
- **Calls API**: `AdminSmsCampaignForm` through `useSmsService` and `useCustomerService`.

---

### `<AccountSmsPreferences>`
- **Exact File Location**: `/components/account/AccountSmsPreferences.vue`
- **Component Type**: Account / Preference
- **Scope**: Storefront `/my-account/` profile card (read view), a row inside its `<dl>`
- **Purpose**: A switch for promotional SMS (offers and greetings), saved immediately, with a note that order updates and verification codes are always sent.
- **Behaviour**: Loads the preference on mount; renders nothing when the account has no customer profile (404). Toggling PATCHes and shows a toast; failures keep the old value.
- **Calls API**: Yes, through `useCustomerService` (`/api/v1/customers/me/sms-preferences/`).

---

### `<AccountPhoneVerification>`
- **Exact File Location**: `/components/account/AccountPhoneVerification.vue`
- **Component Type**: Account / Verification
- **Scope**: Storefront `/my-account/`: the account header, under the name next to the email notice (only while the phone is not verified, `notice`, in the same row as the email notice), and the profile card's Phone row (both states)
- **Purpose**: Verified / Not verified badge for the account phone, with the SMS code flow.
- **Main Responsibilities**:
  - Props `phone`, `verified` (`phone_verified` from the profile) and `notice`. With `notice` it is the account-header style: only while unverified, "Phone Not Verified" plus a "Verify Phone" button like the email notice, whose elements join the parent's flex row (the code box sits inline in the same row; errors take a full line beneath). Renders nothing without a phone.
  - **Verify phone** sends a code, then shows a 6-digit box with Verify and a Resend that waits 2 minutes (the backend enforces the same).
  - Backend messages (wrong code and attempts left, wait, too many codes, expired) show under the box.
  - Emits `verified` so the page reloads the profile.
- **What It Explicitly Does Not Own**: Changing the phone (the profile edit form does).
- **Calls API**: Yes, through `usePhoneVerification`.
- **Related Composables/Services**: `usePhoneVerification`, `useToast`.
- **Known Architectural Risks**: None.

---

### `<UiPhoneInput>`
- **Exact File Location**: `/components/ui/UiPhoneInput.vue`
- **Component Type**: Shared UI / Form control
- **Scope**: Shared
- **Purpose**: Phone box with a fixed `+880` prefix; the person types only the remaining 10 digits.
- **Routes/Pages Used**: `/signup/` (required), the admin user form `<UserFormModal>` (optional) and the `/my-account/` profile form (optional; clearing it removes the account phone).
- **Main Responsibilities**:
  - `v-model` holds only the 10 digits (`1712345678`). Typing or pasting `01712…`, `+880…` or `+88 01712-…` is cleaned to those digits through `toLocalPhone`; letters are dropped and the length is capped at 10.
  - Props: `id`, `disabled`, `required`, `placeholder`, `compact` (smaller admin-form size).
- **What It Explicitly Does Not Own**: Validation messages and the value sent to the API: callers check `isValidLocalPhone` and send `toStoredPhone(value)` (`+8801712345678`).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `/utils/phone.ts`.
- **Reusability Level**: High (Bangladesh prefix; change `PHONE_PREFIX` for another country).
- **Known Architectural Risks**: None.

---

### `<UiInfiniteScroll>`
- **Exact File Location**: `/components/ui/UiInfiniteScroll.vue`
- **Component Type**: Shared UI / Data-display
- **Scope**: Shared
- **Purpose**: Intersection Observer sentinel component triggering automated continuous infinite-scroll data loading.
- **Routes/Pages Used**: Storefront catalog infinite scroll feeds, Admin grid view infinite scroll, Admin modal option pickers (`RoleFormModal`), Admin popover filter lists.
- **Main Responsibilities**:
  - Detect viewport intersection with sentinel element and emit `loadMore`.
  - Render inline loading spinners, error alerts with retry triggers, and end-of-list notifications (`All items loaded`).
- **What It Explicitly Does Not Own**: Data array accumulation or API fetching logic.
- **State Owned**: `sentinelRef`, `IntersectionObserver` instance.
- **Calls API**: No
- **Related Composables/Services**: Used alongside `useInfinitePagination<T>()` composable.
- **Responsive Responsibility**: Compact vertical footprint; centers loading indicator across viewports.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Watcher lifecycle re-observation on prop changes (`hasMore`, `isLoading`, `error`).
- **Known Architectural Risks**: None.

---

### `<UiSearchInput>`
- **Exact File Location**: `/components/ui/UiSearchInput.vue`
- **Component Type**: Shared UI / Form component
- **Scope**: Shared
- **Purpose**: Styled search input box primitive with icon prefix and focus rings.
- **Routes/Pages Used**: Admin table filter bars, Storefront listing search bars.
- **Main Responsibilities**: Render search text input with icon prefix, bind `v-model` (`modelValue`). Optional `autofocus` prop (default off) focuses the input once on mount, only on fine-pointer devices (no phone keyboard pop-up); `/admin/products` uses it.
- **What It Explicitly Does Not Own**: Search query debouncing or API query execution.
- **State Owned**: None (v-model pass-through).
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Full width (`w-full`), comfortable target height (`h-12`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Pass-through input event emission.
- **Known Architectural Risks**: None.

---

### `<UiTable>`
- **Exact File Location**: `/components/ui/UiTable.vue`
- **Component Type**: Shared UI / Data-display
- **Scope**: Admin
- **Purpose**: Standardized tabular data layout primitive for Admin management views.
- **Routes/Pages Used**: Admin Products, Categories, Brands, Users, Roles, Orders, Inventory, Blog, Audit logs.
- **Main Responsibilities**:
  - Enforce horizontal scroll container wrapper (`overflow-x-auto`).
  - Render standardized table headers (`<thead>`, `<th>`), rows (`<tr>`), and cells (`<td>`).
  - Provide empty state and loading skeleton states.
- **What It Explicitly Does Not Own**: Pagination controls (handled separately by `<UiPagination />`), sorting/filtering logic, domain action execution.
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Outer `overflow-x-auto` wrapper prevents table layout overflow on narrow mobile screens.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Encapsulated table styling and semantic design tokens (`bg-card`, `border-border`). The auto-collapsing "actions" overflow menu (`isActionColumn()`) matches a column only by an exact key/label of `actions`/`action`/`operations`/`operation`, or a key ending in `_actions`/`_action` — never a loose substring match. (Fixed during the Transactions admin page build: a column keyed `transaction_type` was being misdetected as an actions column because `'transaction_type'.includes('action')` is true, silently replacing its cell content with the overflow-menu button. Any future column key must avoid relying on `.includes('action')`-style matching.)
- **Known Architectural Risks**: None.

---

### `<UiAdminModal>`
- **Exact File Location**: `/components/ui/UiAdminModal.vue`
- **Component Type**: Shared UI / Layout / Form wrapper
- **Scope**: Admin
- **Purpose**: Standardized modal dialog shell enforcing consistent z-indexing, backdrop blur, keyboard dismissal, and mousedown-outside tracking for Admin CRUD workflows.
- **Routes/Pages Used**: `UserFormModal`, `RoleFormModal`, `ProductImageGallery` submodals, Delete confirmation dialogs across all Admin views.
- **Main Responsibilities**:
  - Render backdrop with backdrop blur, title bar, close button.
  - Handle Escape key dismissal and mousedown click-outside tracking.
  - Enforce proper z-indexing (`z-50`).
- **What It Explicitly Does Not Own**: URL query parameter synchronization (managed by parent page via `useAdminModalState<T>()`).
- **State Owned**: Keyboard and mousedown event listeners.
- **Calls API**: No
- **Related Composables/Services**: Used in conjunction with `useAdminModalState<T>()`.
- **Responsive Responsibility**: Responsive max width options (`max-w-lg`, `max-w-2xl`, etc.), viewport margin padding (`p-4`), scrollable content body (`max-h-[85vh] overflow-y-auto`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Unified modal dismissal trigger calling parent `closeModal()`.
- **Known Architectural Risks**: None.

---

### `<UiRichTextEditor>`
- **Exact File Location**: `/components/ui/UiRichTextEditor.vue`
- **Component Type**: Shared UI / Form component
- **Scope**: Shared across Admin and Storefront
- **Purpose**: Rich text WYSIWYG content editor supporting formatting toolbars, HTML source editing mode, sanitization, and live HTML `v-model` binding.
- **Total Distinct Routes**: 10 distinct routes (5 admin routes, 5 storefront routes).
- **Usage Locations & Distinction**:
  - **Direct Usage in Pages**:
    - `/pages/admin/blog/posts/index.vue` (Route: `/admin/blog/posts/`) — Admin Blog Post creation and editing.
    - `/pages/admin/email/templates.vue` (Route: `/admin/email/templates/`) — Admin email template body editing. The backend sends the stored HTML unmodified as the email's body (no further transform), and the Preview button renders it through the backend and shows the result in a sandboxed `<iframe>`, not `v-html`.
    - `/pages/admin/products/[id].vue` (Route: `/admin/products/[id]/`) — Admin Product specification and description editing.
    - `/pages/index.vue` (Route: `/`) — Homepage overview inline content editing.
    - `/pages/product/[slug].vue` (Route: `/product/{slug}/`) — Storefront product detail inline content editing.
    - `/pages/product-category/[...slug].vue` (Route: `/product-category/{slug}/`) — Storefront category inline content editing.
    - `/pages/brand/[slug].vue` (Route: `/brand/{slug}/`) — Storefront brand inline content editing.
    - `/pages/blog/[slug].vue` (Route: `/blog/{slug}/`) — Storefront blog post inline content editing.
  - **Indirect Usage via Feature / Wrapper Components**:
    - `/pages/admin/categories/index.vue` (Route: `/admin/categories/`) — via wrapper component `/features/admin/categories/components/CategoryFormModal.vue`.
    - `/pages/admin/products/index.vue` (Route: `/admin/products/`) — via wrapper component `/features/admin/products/components/ProductFormModal.vue` (Short Description, Full Description, Specifications).
- **Main Responsibilities**:
  - Provide text formatting tools (bold, italic, headers, lists, links, format painter for character-level styling, inline font-size selection, text color picker, alignment, tables, code blocks).
  - Toggle between visual WYSIWYG editor and raw HTML source code editor (`isSourceMode`).
  - Output clean, sanitized HTML via `v-model`.
- **What It Explicitly Does Not Own**: Image file storage server endpoints (delegates file upload execution to caller).
- **State Owned**: Active formatting state, source mode toggle state (`isSourceMode`), raw HTML text buffer.
- **Calls API**: No direct API calls.
- **Related Composables/Services**: DOM Range and Selection APIs.
- **Responsive Responsibility**: Horizontally scrollable single-row formatting toolbar on mobile (`max-w-full overflow-x-auto scrollbar-none`), flexible canvas height.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Dual-mode WYSIWYG/Source editing parity and single-row mobile toolbar layout.
- **Known Architectural Risks**: None.

---

## 2. Shared Layout & Navigation Components (`/components/layout/` & `/layouts/`)

### `<LayoutHeader>` / `<Header>`
- **Exact File Location**: `/components/layout/Header.vue`
- **Component Type**: Layout / Navigation
- **Scope**: Storefront
- **Purpose**: Master Storefront header containing utility bar, branding, main navigation row, account menu, cart badge trigger, composing `<HeaderSearchOverlay>` and `<HeaderMobileDrawer>`.
- **Routes/Pages Used**: Rendered on all Storefront routes via `/layouts/default.vue`.
- **Main Responsibilities**:
  - Render desktop navigation bar and top categories.
  - Compose desktop live search via `<HeaderSearchOverlay>`.
  - Compose mobile slide-out navigation drawer via `<HeaderMobileDrawer>`.
  - Render user account menu and active cart item counter.
  - Render the `Smart Builder` button (links to `/smart-builder/`) with a hover/focus menu of every active builder from `useStorefrontBuilders()`; outside click and Escape close it.
- **What It Explicitly Does Not Own**: Live search overlay (delegates to `<HeaderSearchOverlay>`), mobile navigation drawer presentation/accordion state (delegates to `<HeaderMobileDrawer>`), checkout processing, or cart state persistence.
- **State Owned**: `isSearchExpanded`, search query string, desktop adaptive navigation layout width refs.
- **Calls API**: Yes (`categoryService.getCategoryChildrenBatch`; active builders via `useStorefrontBuilders`).
- **Related Composables/Services**: `useUIStore`, `useCartStore`, `useAuthStore`, `useProductService`, `useCategoryService`, `useToast`, `useStorefrontBuilders`.
- **Responsive Responsibility**: Replaces desktop navigation bar with a mobile slide-out drawer on viewports `< 1024px` by triggering `uiStore.toggleMobileMenu()`.
- **Reusability Level**: High (Singleton layout component)
- **Important Behavior to Preserve**: Search overlay and mobile drawer composition, adaptive desktop category item measurement. The desktop actions group (`md:translate-y-0.5`, a stacking context) carries `relative z-20` so the Smart Builder menu renders above, and stays clickable over, the Category Navigation Row.
- **Known Architectural Risks**: None.

---

### `<HeaderSearchOverlay>`
- **Exact File Location**: `/components/layout/HeaderSearchOverlay.vue`
- **Component Type**: Layout / Navigation / Search overlay
- **Scope**: Storefront
- **Purpose**: Live product search overlay component providing desktop search input, popular searches, category quick links, debounced live catalog search results, and backdrop overlay.
- **Routes/Pages Used**: Used inside `<Header>` (`/components/layout/Header.vue`).
- **Main Responsibilities**:
  - Render desktop search input bar with combobox accessibility attributes (`role="combobox"`, `aria-expanded`).
  - Execute debounced live catalog product searches (`refDebounced` 300ms) via `productService.getProductsList`.
  - Display search suggestions panel with popular tags, top categories, live matching catalog products, loading indicator, and empty state.
  - Provide cancel button and backdrop overlay with click-outside and Escape key dismissal handling.
- **What It Explicitly Does Not Own**: Header-level layout grid or mobile drawer menu.
- **State Owned**: `searchResults`, `isSearching`, `searchInputRef`, `overlayContainerRef`, popular search tags. Two-way bounds `isExpanded` and `searchQuery` with parent.
- **Calls API**: Yes (`productService.getProductsList`).
- **Related Composables/Services**: `useProductService`, `useCategoryService`, `@vueuse/core` (`refDebounced`), `cn`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Desktop search bar (`hidden md:flex`), full-width results dropdown overlay on desktop viewports.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Debounced 300ms search execution, HTML entity decoding in product/category names, keyboard Escape dismissal, focus management on open.
- **Known Architectural Risks**: None.

---

### `<HeaderMobileDrawer>`
- **Exact File Location**: `/components/layout/HeaderMobileDrawer.vue`
- **Component Type**: Layout / Navigation / Mobile drawer
- **Scope**: Storefront
- **Purpose**: Slide-out mobile navigation drawer rendering dynamic taxonomy hierarchy with expandable category accordions, search input, and secondary account/corporate support links.
- **Routes/Pages Used**: Used inside `<Header>` (`/components/layout/Header.vue`).
- **Main Responsibilities**:
  - Render mobile search bar triggering search navigation to `/products?q=...`.
  - Render dynamic category hierarchy list with interactive tap-to-expand subcategory accordions.
  - Handle demand-driven child category lazy loading (`categoryService.getCategoryChildrenBatch`).
  - Render secondary support and account links (Admin Panel, Account, Track Order, Store Location, PC Builder, Compare, Offers, New Arrivals, Flash Sale, Happy Hours, Tech Insights).
  - Automatically dismiss mobile drawer upon link click (`uiStore.closeMobileMenu()`).
- **What It Explicitly Does Not Own**: Header top bar toggle button or desktop navigation bar.
- **State Owned**: `openMobileCategoryIds`, local compare toast handler. Reads `uiStore.isMobileMenuOpen` for drawer visibility.
- **Calls API**: Yes (`categoryService.getCategoryChildrenBatch`).
- **Related Composables/Services**: `useUIStore`, `useAuthStore`, `useCategoryService`, `useToast`, `cn`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Slide-out overlay drawer visible on viewports `< 768px` (`md:hidden`), scrollable content container (`max-h-[80vh] overflow-y-auto`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Lazy category child loading on accordion tap, drawer dismissal on link selection, HTML entity decoding in category titles.
- **Known Architectural Risks**: None.

---

### `<HeaderUtilityBar>`
- **Exact File Location**: `/components/layout/HeaderUtilityBar.vue`
- **Component Type**: Layout component
- **Scope**: Storefront
- **Purpose**: Topmost announcement and utility row above main header.
- **Routes/Pages Used**: Used inside `<Header>`.
- **Main Responsibilities**: Render customer service hotline, free shipping promotion callout, store locator link, theme selector menu.
- **What It Explicitly Does Not Own**: Global theme persistence logic (reads from `useUIStore`).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `useUIStore`.
- **Responsive Responsibility**: Hides secondary utility links on small mobile screens (`hidden sm:flex`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Direct theme store binding.
- **Known Architectural Risks**: None.

---

### `<HeaderMegaMenu>`
- **Exact File Location**: `/components/layout/HeaderMegaMenu.vue`
- **Component Type**: Layout / Navigation
- **Scope**: Storefront
- **Purpose**: Desktop multi-column mega menu flyout for category hierarchies.
- **Routes/Pages Used**: Used inside `<Header>` on desktop viewports (`lg:`).
- **Main Responsibilities**: Display 2-level category hierarchy dropdown when a root category item is hovered; lazy-loads child categories using `useMegaMenu`.
- **What It Explicitly Does Not Own**: Category database mutations.
- **State Owned**: Hover state and dropdown positioning.
- **Calls API**: Indirectly via `useMegaMenu` / `useCategoryService`.
- **Related Composables/Services**: `useMegaMenu`.
- **Responsive Responsibility**: Hidden on mobile and tablet viewports (`hidden lg:block`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Hover-based demand-driven category child loading.
- **Known Architectural Risks**: None.

---

### `<HeaderCategorySubmenu>`
- **Exact File Location**: `/components/layout/HeaderCategorySubmenu.vue`
- **Component Type**: Layout / Navigation
- **Scope**: Storefront
- **Purpose**: Recursive sub-level category column list component inside mega menu flyouts.
- **Routes/Pages Used**: Used inside `<HeaderMegaMenu>`.
- **Main Responsibilities**: Render subcategory links and lazy-fetch 3rd level subcategories on hover.
- **What It Explicitly Does Not Own**: Top-level category listing.
- **State Owned**: Hovered subcategory ID state.
- **Calls API**: Indirectly via `useMegaMenu`.
- **Related Composables/Services**: `useMegaMenu`.
- **Responsive Responsibility**: Multi-column grid layout on desktop screens.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Hover child category resolution.
- **Known Architectural Risks**: None.

---

### `<LayoutFooter>` / `<Footer>`
- **Exact File Location**: `/components/layout/Footer.vue`
- **Component Type**: Layout component
- **Scope**: Storefront
- **Purpose**: Master Storefront footer section combining static contact/social info with dynamic CMS navigation columns (`footer` menu key) and resilient static fallback sections.
- **Routes/Pages Used**: Rendered on all Storefront pages via `/layouts/default.vue`.
- **Main Responsibilities**:
  - Render static Column 1 (`We're Here to Help`) with contact details and social media links, plus copyright bar.
  - Fetch public CMS `footer` navigation menu via SSR-safe, non-blocking `useAsyncData` (`lazy: true`, `cmsService.getPublicNavigation('footer')`) with payload caching to avoid repeated requests; the fallback columns show while it is pending, so the footer never holds client-side navigation.
  - Render dynamic columns using top-level labels as column headings and `<FooterNavList>` for recursive child links, falling back cleanly to hardcoded `Information`, `Policy`, and `Support Hub` sections if the API fails or returns empty/invalid data.
- **What It Explicitly Does Not Own**: Page routing logic or admin navigation editing.
- **State Owned**: Cached `footerNavItems` async data and computed normalized `footerSections`.
- **Calls API**: Yes (`cmsService.getPublicNavigation('footer')`, `isPublic: true`).
- **Related Composables/Services**: `useCmsService`, `<FooterNavList>`.
- **Responsive Responsibility**: 4-column balanced responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`) left-aligned across mobile/tablet (`< lg`) with desktop-only center/right column alignment (`lg:text-center`, `lg:text-right`), occupying 90% width centered horizontally on desktop (`w-full lg:w-[90%] mx-auto`), safe-area-aware mobile bottom padding clearing `<BottomNav>` + `<BackToTop>`, and compact 40px+ contact link touch targets on `< lg`.
- **Reusability Level**: High (Singleton layout component)
- **Important Behavior to Preserve**: Trailing slash storefront URL targets, exact fallback columns on API error/empty response, and unchanged static Column 1 layout.
- **Known Architectural Risks**: None.

---

### `<FooterNavList>`
- **Exact File Location**: `/components/layout/FooterNavList.vue`
- **Component Type**: Layout / Navigation helper
- **Scope**: Storefront
- **Purpose**: Recursive navigation link list renderer for `<LayoutFooter>` columns supporting internal `<NuxtLink>` routes, external `<a>` targets, `open_in_new_tab`, non-linked `<span>` labels, and bounded nested children.
- **Routes/Pages Used**: Storefront default layout via `/components/layout/Footer.vue`.
- **Main Responsibilities**: Validate URL schemes (`http(s)`, `mailto`, `tel`, relative `/`), apply `target="_blank"` + `rel="noopener noreferrer"` when `open_in_new_tab` is enabled, and recursively render nested `children` (capped at depth 5) while matching column text alignment.
- **What It Explicitly Does Not Own**: Data fetching, fallback definitions, or column heading typography.
- **State Owned**: Computed alignment/list classes.
- **Calls API**: No.
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Left-aligned with `40px`+ touch targets and clear clickable link vs. non-clickable text differentiation below `lg` (`< 1024px`), preserving compact typography and alignment on desktop (`lg+`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Safe URL validation and `rel="noopener noreferrer"` on `open_in_new_tab`.
- **Known Architectural Risks**: None.

---

### `<CookieBanner>` (not implemented)
- **Status**: No cookie consent banner exists in the codebase (`/components/layout/CookieBanner.vue` is absent). Analytics (Google Tag Manager / GA4) runs without a consent prompt by business decision, as the storefront targets Bangladesh. If EU/UK traffic becomes relevant, add a banner wired to Google Consent Mode v2 before GTM loads (`/plugins/tag-manager.ts`).

---

### `<BackToTop>`
- **Exact File Location**: `/components/layout/BackToTop.vue`
- **Component Type**: Layout UI helper
- **Scope**: Storefront
- **Purpose**: Floating scroll-to-top button trigger.
- **Routes/Pages Used**: Storefront routes (composed inside `<LayoutFloatingActions>` mounted in `/app.vue`). Hidden on `/admin/*`.
- **Main Responsibilities**: Monitor window scroll position (`Y > 200px` below `768px`, `Y > 400px` at `>= 768px`) and smoothly scroll window to top upon click.
- **What It Explicitly Does Not Own**: Page layout, mobile fixed-container stacking (owned by `<FloatingActions>`), or viewport scrolling implementation.
- **State Owned**: `isScrolled` and route-aware `isVisible` computed flag.
- **Calls API**: No
- **Related Composables/Services**: Window scroll and resize event listeners.
- **Responsive Responsibility**: Normal flex-item inside `<FloatingActions>`'s shared fixed container below `md` (`< 768px`, `48px × 48px` circular icon button) so Call & WhatsApp shift upward naturally when visible; independently fixed (`md:fixed md:bottom-6 md:right-6 md:z-40`) pill with `"Return to Top"` label at `md+` (`>= 768px`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Smooth window scroll behavior (`window.scrollTo({ top: 0, behavior: 'smooth' })`) and alignment with the `md` (`768px`) `<BottomNav>` breakpoint.
- **Known Architectural Risks**: None.

---

### `<BottomNav>`
- **Exact File Location**: `/components/layout/BottomNav.vue`
- **Component Type**: Layout navigation component
- **Scope**: Storefront
- **Purpose**: Mobile-only bottom fixed navigation bar featuring seven core action items (Home, Smart Builder (links to the `/smart-builder/` list), Account/Login, Cart Drawer toggle with item count badge, Menu mobile drawer toggle, Tools coming-soon toast, and Track Order via My Account).
- **Routes/Pages Used**: Storefront default layout (`/layouts/default.vue`).
- **Main Responsibilities**: Render 7 compact navigation items with active-route states, cart badge, drawer toggles, and safe-area inset support on mobile viewports (< 768px).
- **What It Explicitly Does Not Own**: Drawer content rendering, desktop header navigation.
- **State Owned**: None (delegates to `useUIStore`, `useAuthStore`, and `useCartStore`).
- **Calls API**: No.
- **Related Composables/Services**: `useUIStore`, `useAuthStore`, `useCartStore`, `useToast`.
- **Responsive Responsibility**: Full-width fixed viewport bottom bar on mobile (`fixed bottom-0 inset-x-0 w-full z-50 md:hidden pb-[env(safe-area-inset-bottom,0px)]`) with centered `max-w-lg` 7-column grid, hidden on tablet/desktop.
- **Reusability Level**: High (Layout singleton).
- **Important Behavior to Preserve**: Smart Builder item links to `/smart-builder/` (touch devices have no hover menu); mobile drawer toggle for Menu; cart badge count.
- **Known Architectural Risks**: None.

---

### `<FloatingActions>`
- **Exact File Location**: `/components/layout/FloatingActions.vue`
- **Component Type**: Layout UI helper
- **Scope**: Storefront
- **Purpose**: Coordinated floating quick-action overlay combining Call, WhatsApp, and `<BackToTop>` mounted in `/app.vue`.
- **Routes/Pages Used**: Storefront routes (hidden on `/admin/*`; Call & WhatsApp hidden on `/login` and `/login/`, preserved on `/signup` and `/signup/`).
- **Main Responsibilities**: Render direct Call (`tel:`) and WhatsApp actions and compose `<BackToTop>` cleanly without mobile button overlap. Below `md` the two actions sit behind one **Contact** button (`aria-expanded`, `aria-controls="floating-contact-menu"`) that opens them with text labels and closes on outside tap, Escape or route change; from `md` up they stay two always-visible buttons with hover tooltips.
- **What It Explicitly Does Not Own**: Scroll tracking or back-to-top visibility state (delegated to `<BackToTop>`).
- **State Owned**: Route-based visibility computed flags (`showFloatingContainer`, `showContactActions`).
- **Calls API**: No
- **Related Composables/Services**: `STORE_CONTACT` constants, `<BackToTop>`.
- **Responsive Responsibility**: Single shared `fixed` vertical stack above `<BottomNav>` below `md` (`< 768px`, `bottom-[calc(5rem_+_env(safe-area-inset-bottom,0px))] right-4 z-40`, compact short-landscape spacing for `max-height: 480px`), automatically hiding Call & WhatsApp via `IntersectionObserver` when `<footer>` is visible below `lg` (`< 1024px`), and dissolving via `md:contents` at `>= 768px` so Call & WhatsApp remain independently fixed at `md:bottom-24 md:right-6 md:z-50` while `<BackToTop>` remains independently fixed at `md:bottom-6 md:right-6 md:z-40`.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Non-blocking container (`pointer-events-none` on wrapper, `pointer-events-auto` on buttons), upward stack flow when `<BackToTop>` appears on mobile, static desktop positioning, and intentional `/admin` + `/login` route hiding. On `/product/*` below `md` the stack is lifted one bar height (`max-md:-translate-y-14`) so it clears `<ProductStickyBuyBar>`.
- **Known Architectural Risks**: None.

---

### `<LayoutNavigationLoader>`
- **Exact File Location**: `/components/layout/NavigationLoader.vue`
- **Component Type**: Layout / Navigation helper
- **Scope**: Storefront
- **Purpose**: Non-blocking storefront page-navigation loading indicator displaying `<UiLoader>` while destination routes (including async CMS pages at `/pages/[slug].vue`) resolve during client-side navigation.
- **Routes/Pages Used**: All Storefront routes via `/layouts/default.vue` (and `/error.vue`).
- **Main Responsibilities**:
  - Subscribe to Nuxt's built-in navigation loading lifecycle via `useLoadingIndicator({ throttle: 0, hideDelay: 0, resetDelay: 0 })` (`page:loading:start`, `page:loading:end`, `vue:error`) plus `app:error` / `app:error:cleared` safety hooks.
  - Render `<UiLoader size="sm" label="" />` inside a compact, non-blocking (`pointer-events-none`), fixed viewport-centered pill with zero layout shift and accessible `role="status"` / `aria-live="polite"` status text.
  - Disappear immediately when navigation completes, redirects, cancels (`aborted`/`duplicated`), or errors.
- **What It Explicitly Does Not Own**: Custom router state machines, button/card/modal API loading states, or duplicated progress bars (`<NuxtLoadingIndicator />` is not used).
- **State Owned**: Reads `isLoading` from Nuxt's `useLoadingIndicator` singleton.
- **Calls API**: No.
- **Related Composables/Services**: `#app` (`useLoadingIndicator`, `useNuxtApp`), `<UiLoader>`.
- **Responsive Responsibility**: Fixed centered non-blocking pill (`fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-none`) clear of header, mobile bottom bar, and floating actions.
- **Reusability Level**: High (Layout singleton).
- **Important Behavior to Preserve**: Zero artificial throttle/hide delays, `pointer-events-none` non-blocking behavior, SSR/hydration safety, and immediate cleanup on errors/cancellations.
- **Known Architectural Risks**: None.

---

### Admin Layout Shell (`/layouts/admin.vue`)
- **Exact File Location**: `/layouts/admin.vue`
- **Component Type**: Layout
- **Scope**: Admin
- **Purpose**: Master layout frame for all Admin panel administration routes.
- **Routes/Pages Used**: Applied automatically to all `/admin/*` pages.
- **Main Responsibilities**:
  - Render pinned Dashboard link and collapsible domain-grouped sidebar navigation (`Overview`, `Sales & Customers`, `Catalog`, `Shipping`, `Storefront & CMS`, `Blog`, `Users & Access`, `Security & Monitoring`, `System & Account`) filtered by permissions (`useAdminPermissions.canViewModule`), hiding groups with zero visible items.
  - Highlight active links across trailing-slash variations and nested/detail routes, and auto-expand the active group on route navigation.
  - Provide collapsed desktop icon rail with hairline group dividers and accessible tooltips, plus mobile slide-out drawer sharing the same navigation source of truth with automatic route-change dismissal.
  - Render top header bar with Visit Website link, theme dropdown, and user profile menu.
  - Enforce `robots: 'noindex, nofollow'` meta tags.
- **What It Explicitly Does Not Own**: Admin page view content.
- **State Owned**: `isSidebarOpen`, `isMobileMenuOpen`, `isThemeMenuOpen`, `expandedGroups`, route watcher listener.
- **Calls API**: Polls `pendingOrdersCount` via `useSalesService.getPendingOrdersCount()` when `Orders` module is permitted; reads current user from `useAuthStore`.
- **Related Composables/Services**: `useAdminPermissions`, `useAuthStore`, `useUIStore`, `useSalesService`.
- **Responsive Responsibility**: Mobile slide-out overlay drawer on viewports `< 768px` (`md:hidden`); collapsible sidebar (`w-64` / `w-20`) on desktop/tablet (`md:block`).
- **Reusability Level**: High (Singleton layout component)
- **Important Behavior to Preserve**: Permission-based navigation filtering via `canViewModule`, group hiding when empty, single navigation source of truth across desktop/mobile, and automatic mobile menu dismissal on route change.
- **Known Architectural Risks**: None.

---

## 3. Commerce & Storefront Domain Components (`/components/commerce/` & `/components/home/`)

### `<CommerceProductCard>` / `<ProductCard>`
- **Exact File Location**: `/components/commerce/ProductCard.vue`
- **Component Type**: Domain component / Data-display
- **Scope**: Storefront
- **Purpose**: Standardized product card item for listings, search results, category pages, and home showcases.
- **Routes/Pages Used**: Homepage (`/`), Product Catalog (`/products`), Category pages (`/product-category/.../`), Brand pages (`/brand/[slug]/`), Offers (`/offers/`), New Arrivals (`/new-arrivals/`).
- **Main Responsibilities**:
  - Render product primary image with hover secondary image cross-fade transition inside an independent product detail `<NuxtLink>`. The image gets a `srcset`/`sizes` from `productImageAttrs` (`/utils/productImageSrcset.ts`; the product page also uses `imageAttrs` for the main image, `srcset` medium + original, and `thumbnailSrc`, the 400px copy, for the gallery thumbnails): the backend's 400px `image_small` and 800px `image_medium` plus the original, so phones download the small copy; with no copies it is the plain original `src`.
  - Render brand name, formatted title with `decodeHtmlEntities` (independent `<NuxtLink>`), rating badge, and regular/sale price comparison via `formatCurrency` (independent `<NuxtLink>`).
  - Render stock availability badge.
  - Provide independent "Buy Now" quick action button outside navigation links.
  - Optional analytics list context (`listId`, `listName`, `listIndex` props): when `listId` is set, clicking the product image, name, or price link sends GA4 `select_item` via `useAnalytics`.
- **What It Explicitly Does Not Own**: Global cart persistence logic (delegates to `useCartStore`).
- **State Owned**: Active image index on hover, adding-to-cart spinner state.
- **Calls API**: No direct API call (delegates to stores).
- **Related Composables/Services**: `useCartStore`, `formatCurrency`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Aspect-square image container (`aspect-square`), flexible grid child, touch-friendly CTA buttons.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Must keep image, name, and price as independent `<NuxtLink>` elements to `/product/${product.slug}/` (never wrap the entire card or nest interactive buttons inside links), format prices using `formatCurrency`, decode HTML entities in title, and preserve trailing slash link URLs (`/product/${product.slug}/`).
- **Known Architectural Risks**: None.

---

### `<CommerceRelatedProductRow>`
- **Exact File Location**: `/components/commerce/RelatedProductRow.vue`
- **Component Type**: Domain component / Data-display
- **Scope**: Storefront
- **Purpose**: One compact row in the product page's related-products sidebar.
- **Routes/Pages Used**: Product detail page (`/product/[slug]/`).
- **Props / Events**: `product: Product`; no events.
- **Main Responsibilities**:
  - Render a 64px thumbnail (package icon when there is no image), the title decoded with `decodeHtmlEntities` and clamped to two lines, the price, and the regular price struck through only when it is above the selling price.
  - Provide the "Buy Now" icon button (`useCartStore().addToCart`).
- **What It Explicitly Does Not Own**: Loading the list, scrolling or pagination (the page owns these).
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `useCartStore`, `formatCurrency`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Fixed compact row; fits the narrow sidebar column at every width.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: The title is a `<p>`, not a heading, so the sidebar stays out of the page's heading outline.
- **Known Architectural Risks**: None.

---

### `<RelatedProductCard>`
- **Exact File Location**: `/components/commerce/RelatedProductCard.vue`
- **Component Type**: Domain component / Data-display
- **Scope**: Storefront
- **Purpose**: Compact product card representation used for related recommendations and upsell sections.
- **Routes/Pages Used**: Blog post page (`/blog/[slug]/`). The product detail page uses `<CommerceRelatedProductRow>` instead.
- **Main Responsibilities**:
  - Render product thumbnail image (with `srcset`/`sizes` from `productImageAttrs`, `sizes="200px"`), brand name, formatted title with `decodeHtmlEntities`, and prices via `formatCurrency`.
  - Provide quick "Buy Now" action button.
- **What It Explicitly Does Not Own**: Cart state logic (delegates to `useCartStore`).
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `useCartStore`, `formatCurrency`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Compact height (`h-32 sm:h-36`) image area for dense grid placement.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Decodes HTML entities in titles and formats price values.
- **Known Architectural Risks**: None.

---

### `<CommerceListingFilters>`
- **Exact File Location**: `/components/commerce/ListingFilters.vue`
- **Component Type**: Domain component / Filter UI
- **Scope**: Storefront
- **Purpose**: Shared product-listing filter sidebar: a "Filters" label on the left of the header row, Reset All and the mobile Show/Hide toggle (with active count) on the right, an "Availability" radio list (In stock, Out of stock, Upcoming, All) above the "Price Range" slider. No search box (search is `<CommerceListingSearch>`, above the products).
- **Routes/Pages Used**: Category page (`/product-category/[...slug]/`); brand page (`/brand/[slug]/`).
- **Props / Events**: `maxPrice` (`v-model:max-price`), `availability` (`v-model:availability`, a `ProductAvailabilityFilter`), `minPriceLimit`, `maxPriceLimit`, `priceSliderDisabled`, `activeFilterCount`, `panelId?` (default `listing-filter-panel`); emits `update:maxPrice`, `update:availability`, `reset`.
- **Slots**: `extra` (page-specific filter such as a Brands or Categories list, after the price block) and `attributes` (last; the attribute facet component).
- **What It Explicitly Does Not Own**: Filter state, debouncing, data fetching or URL sync (the page owns them).
- **State Owned**: Mobile open/closed state only.
- **Calls API**: No.
- **Reusability Level**: High (any product listing).
- **Important Behavior to Preserve**: Panel is always visible from `lg`; hidden on mobile until toggled. `maxPrice` is a `defineModel` bound with `v-model` on the native range input.
- **Known Architectural Risks**: None.

---

### `<CommerceListingSearch>`
- **Exact File Location**: `/components/commerce/ListingSearch.vue`
- **Component Type**: Domain component / Listing UI
- **Scope**: Storefront
- **Purpose**: Search bar for the top-left of the products container: it fills its container and is placed by the page in `<CommerceListingToolbar>`'s `search` slot (same row as the page-size/view/sort controls).
- **Routes/Pages Used**: Category page; brand page.
- **Props / Events**: `v-model` (the query), `placeholder?` (default "Search products..."), `label?` (aria-label); emits `update:modelValue`.
- **What It Explicitly Does Not Own**: Debouncing, fetching and resetting the query (the page owns them).
- **State Owned**: None (`defineModel`).
- **Calls API**: No.
- **Reusability Level**: High (any product listing).
- **Important Behavior to Preserve**: Bound with `v-model` on the native input so Vue's IME-safe text handling is kept (no update mid-composition); do not replace it with `:value` + `@input`. It is outside the collapsible filter panel, so it stays visible on mobile.
- **Known Architectural Risks**: None.

---

### `<CommerceListingToolbar>`
- **Exact File Location**: `/components/commerce/ListingToolbar.vue`
- **Component Type**: Domain component / Listing UI
- **Scope**: Storefront
- **Purpose**: Shared product-listing toolbar: an optional `search` slot on the left (takes all the space the controls leave, at least 16rem; full width on mobile, where it stacks above the controls; the controls wrap to the next line if the row is too narrow) and the page-size select, optional Grid/List toggle and sort select on the right. It has no title; the category/brand name is not repeated above the products.
- **Routes/Pages Used**: Category page; brand page.
- **Props / Events**: `pageSize` (`v-model:page-size`), `sort` (`v-model:sort`), `sortOptions`, `pageSizeOptions?` (default 16/24/48/96), `showViewToggle?` (default false), `viewMode?` (`v-model:view-mode`); emits `update:pageSize`, `update:sort`, `update:viewMode`.
- **What It Explicitly Does Not Own**: Which sort values the backend accepts (use `PRODUCT_SORT_OPTIONS` from `/utils/productSort.ts`), view-mode rendering of the grid.
- **Slots**: `search` (left of the controls; the pages pass `<CommerceListingSearch>`).
- **State Owned**: None (`pageSize`, `sort`, `viewMode` are `defineModel`s).
- **Calls API**: No.
- **Reusability Level**: High.
- **Known Architectural Risks**: None.

---

### `<CommerceCategoryAttributeFilters>`
- **Exact File Location**: `/components/commerce/CategoryAttributeFilters.vue`
- **Component Type**: Domain component / Filter UI
- **Scope**: Storefront
- **Purpose**: Renders backend attribute facets (e.g. "RAM Type: DDR4 (12)") as checkbox groups in a listing sidebar, plus "Active Filters" chips with a Clear action.
- **Routes/Pages Used**: Category page (`/product-category/[...slug]/`), Brand page (`/brand/[slug]/`, facets scoped with `brands=<id>`).
- **Props / Events**: `facets: AttributeFacet[]`, `selections: AttributeSelections`, `loading?`, `visibleValueLimit?` (default 6, then "Show all N"); emits `toggle(attributeSlug, valueSlug)` and `clear`.
- **Main Responsibilities**:
  - One collapsible group per facet (`aria-expanded`), checkbox per value with the backend `count`; zero-count unselected values are disabled.
  - Active-filter chips built from the facets (label `Attribute: Value`), each removable.
- **What It Explicitly Does Not Own**: Fetching facets, selection state, debouncing or URL sync (the page owns them via `useAttributeService.getAttributeFacets` and `/utils/attributeFilters.ts`). Never computes counts.
- **State Owned**: Collapsed groups and "show all" toggles only.
- **Calls API**: No.
- **Related Composables/Services**: `useAttributeService`, `/utils/attributeFilters.ts`.
- **Responsive Responsibility**: Fits the sidebar column; on mobile the page hides the whole filter panel behind a Show/Hide toggle.
- **Reusability Level**: High (any listing with attribute facets).
- **Important Behavior to Preserve**: Headings follow the H4 scale (`text-[18px]`) like the other sidebar filters.
- **Known Architectural Risks**: None.

---

### `<CommerceProductQuestions>`
- **Exact File Location**: `/components/commerce/ProductQuestions.vue`
- **Component Type**: Domain component / Feature
- **Scope**: Storefront
- **Purpose**: The product page FAQs tab: answered product questions as an accordion, and the ask-a-question form.
- **Routes/Pages Used**: Product detail page (`/product/[slug]/`), rendered with the other sections (the tab bar only jumps to it). `#faqs` in the URL scrolls to it. Layout: plain heading, then the ask-a-question form (always open, no button/X/Cancel; cleared after a send, guest keeps the "question received" banner until they type again), then the questions in one divided accordion card; no separate empty message (the header text covers it). The form sits above the list because the list loads more on scroll. **Known, accepted risk:** an always-visible form may attract more spam questions; the only protection is the backend limit (5/hour per guest, 20/hour per user) and no CAPTCHA. Revisit if junk questions appear.
- **Props / Events**: `productId: number | string`, `productName: string`; no events.
- **Main Responsibilities**:
  - Infinite list of published questions (first answered one open), plus the signed-in asker's own pending questions marked "Awaiting answer".
  - Ask form: the question only when signed in; a guest also gives a name and an email or a phone (at least one), validated like the backend (phone: separators removed, optional `+`, 7-15 digits).
  - A guest's question is not listed after sending; a confirmation explains it appears once answered. A signed-in asker's list refreshes to show it.
  - Maps backend field errors, and a `429` to a "try again later" message.
- **What It Explicitly Does Not Own**: Answering or moderation (admin page), account creation for guests (backend).
- **State Owned**: Local form state and accordion open state.
- **Calls API**: Yes, via `useProductQuestionService`.
- **Related Composables/Services**: `useProductQuestionService`, `useInfinitePagination`, `useAuthStore`, `useToast`.
- **Responsive Responsibility**: Contact fields stack on mobile, two columns from `sm`.
- **Reusability Level**: Low
- **Important Behavior to Preserve**: Never show contact details; the public payload carries none.
- **Known Architectural Risks**: None.

---

### `<CommerceProductReviews>`
- **Exact File Location**: `/components/commerce/ProductReviews.vue`
- **Component Type**: Domain component / Feature
- **Scope**: Storefront
- **Purpose**: The product page Reviews tab: backend rating summary, review list and the write-a-review form.
- **Routes/Pages Used**: Product detail page (`/product/[slug]/`), rendered with the other sections (the tab bar only jumps to it). `#reviews` in the URL scrolls to it. Layout: plain heading row with the "Write a Review" button beside it (no header card); compact review cards. Cards on the product page share `rounded-xl` and `p-4 sm:p-5`.
- **Props / Events**: `productId: number | string`, `productName: string`; no events.
- **Main Responsibilities**:
  - Average rating and count from `getReviewSummary` (never computed from the loaded reviews).
  - Paginated review list via `useInfinitePagination` + `<UiInfiniteScroll>`; the signed-in customer's own Pending review is shown like any other review (no moderation label).
  - Write-a-review form (star rating radio group, title, body) with client required-field checks and backend field errors; signed-out users are sent to `/login/?redirect=<product>#reviews`. For a signed-in customer the button depends on `getReviewEligibility`: shown only when `can_review`; `NOT_PURCHASED` shows a note that only customers who ordered the product can review it; `ALREADY_REVIEWED` (or the customer's review in the list) shows "You have reviewed this product".
- **What It Explicitly Does Not Own**: Moderation, helpful votes, edit/delete of reviews (no storefront flow).
- **State Owned**: Summary, review eligibility, form fields/errors, submitting flag.
- **Calls API**: Yes, through `useReviewService`.
- **Related Composables/Services**: `useReviewService`, `useInfinitePagination`, `useAuthStore`, `formatDate`.
- **Reusability Level**: Medium (product page).
- **Important Behavior to Preserve**: Shows only backend data — no placeholder reviews, ratings or counts. The author is shown by `full_name` only.
- **Known Architectural Risks**: None.

---

### `<CommerceCartDrawer>` / `<CartDrawer>`
- **Exact File Location**: `/components/commerce/CartDrawer.vue`
- **Component Type**: Domain component / Feature
- **Scope**: Storefront
- **Purpose**: Slide-out cart drawer overlay for managing cart items and proceeding to checkout.
- **Routes/Pages Used**: Rendered on all Storefront routes via `/layouts/default.vue`.
- **Main Responsibilities**:
  - Render active cart item list with product thumbnails, titles, prices, and quantities.
  - Provide quantity increment/decrement controls and item removal triggers.
  - Show the order subtotal and total from `cartStore.totalPrice` (upcoming items are left out; a note explains it when the cart holds one) and the free shipping progress bar.
  - Render empty cart state with "Start Shopping" CTA.
  - Provide CTA button to proceed to `/checkout/`.
- **What It Explicitly Does Not Own**: Cart state storage (managed authoritatively by `useCartStore`).
- **State Owned**: `isCheckoutLoading` redirection spinner state.
- **Calls API**: No (delegates to `useCartStore`).
- **Related Composables/Services**: `useCartStore`, `useUIStore`, `formatCurrency`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Right slide-over drawer constrained to max width `max-w-md w-full` with fixed backdrop.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Direct synchronization with `uiStore.isCartOpen` and `cartStore.items`. An upcoming item's price is never shown or totalled (line shows "Price to be announced"; `cartStore.totalPrice` excludes it; `UPCOMING_CART_NOTE` is shown when `cartStore.hasUpcomingItems`).
- **Known Architectural Risks**: None.

---

### `<TrackOrderDetails>`
- **Exact File Location**: `/components/commerce/TrackOrderDetails.vue`
- **Component Type**: Domain component / Data-display
- **Scope**: Storefront (Public)
- **Purpose**: Renders verified public order tracking details (`Order Information`, responsive `Order Items`, and `Order Summary`) from `GET /api/v1/sales/track/{invoice_number}/`.
- **Routes/Pages Used**: Track Your Order (`/track-order/`).
- **Main Responsibilities**:
  - Render invoice number, authoritative `statusLabel` + `status`, `saleDate`, `createdAt`, and optional `shippingMethodLabel`.
  - Render product items in a desktop table and mobile stacked cards with decoded product names, optional `variantName`, `sku`, `quantity`, `unitPrice`, and `lineTotal`.
  - Format decimal string monetary fields losslessly via `formatDecimalCurrency`.
- **What It Explicitly Does Not Own**: API fetching, URL query synchronization, or fabricated delivery timelines.
- **Calls API**: No (receives `TrackedOrder` prop).
- **Related Composables/Services**: `formatDecimalCurrency`, `formatCalendarDate`, `formatDateTime`, `decodeHtmlEntities`, `isPositiveDecimalString`.

---

### `<HeroSection>`
- **Exact File Location**: `/components/home/HeroSection.vue`
- **Component Type**: Domain / Home feature
- **Scope**: Storefront
- **Purpose**: Interactive promotional hero slider on the homepage.
- **Routes/Pages Used**: Homepage (`/`).
- **Main Responsibilities**:
  - Cycle through promotional hero slides with automated autoplay (5s default, configurable via `autoplay` and `autoplayInterval` props).
  - Support mouse hover pause, touch swipe gestures (`useSwipe`), and directional slide transition animations.
  - Render horizontally centered slide pagination dot indicators and hideable previous/next navigation controls (controlled via `showControls` prop and styling).
- **What It Explicitly Does Not Own**: Banner content (served by the backend banner/placement APIs), and the page's `<h1>`: the homepage has one fixed, visually hidden `<h1>` in `pages/index.vue`, so the banner title is an `<h2>` (it rotates and may be absent).
- **State Owned**: `currentIndex`, `direction`, `isPaused`, slider DOM ref, lazily fetched `bannerData`.
- **Calls API**: Yes — `bannerService.getPlacementsList()` then `getAvailableBanners()` per placement via non-blocking `useAsyncData` (`lazy: true`); shows the `Loading hero banners` skeleton while pending.
- **Related Composables/Services**: `@vueuse/core` (`useIntervalFn`, `useSwipe`, `usePreferredReducedMotion`).
- **Responsive Responsibility**: Fluid height aspect ratio, responsive hero headline typography (`text-3xl sm:text-5xl lg:text-6xl`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Touch swipe support and accessibility motion reduction checks (`usePreferredReducedMotion`).
- **Known Architectural Risks**: None.

---

### `<FeaturedCategories>`
- **Exact File Location**: `/components/home/FeaturedCategories.vue`
- **Component Type**: Domain / Home section
- **Scope**: Storefront
- **Purpose**: Grid section displaying top category navigation cards on the homepage.
- **Routes/Pages Used**: Homepage (`/`).
- **Main Responsibilities**: Display root category cards with icons/images, product counts, hover zoom animations, and trailing-slash catalog links.
- **What It Explicitly Does Not Own**: Category database querying (accepts category props or uses `useCategoryService`).
- **State Owned**: Lazily fetched `featuredCategories` async data.
- **Calls API**: Yes — `categoryService.getFeaturedCategories()` via non-blocking `useAsyncData` (`lazy: true`); shows the skeleton grid while pending.
- **Related Composables/Services**: `useCategoryService`.
- **Responsive Responsibility**: Responsive CSS Grid (4 columns on mobile, 4 on small screens, 6 on medium, and 8 on desktop: `grid-cols-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Trailing slash URL paths for category link targets.
- **Known Architectural Risks**: None.

---

### `<FeaturedCategoryCard>`
- **Exact File Location**: `/components/home/FeaturedCategoryCard.vue`
- **Component Type**: Domain / Data-display component
- **Scope**: Storefront
- **Purpose**: Renders an individual featured category card with image/icon fallback, title truncation, and trailing-slash navigation link.
- **Routes/Pages Used**: Homepage (`/`) via `<FeaturedCategories>`.
- **Main Responsibilities**: Render individual category tile, fallback to Lucide category icons on image error, decode HTML entities, and handle hover effects/focus states.
- **What It Explicitly Does Not Own**: Category list fetching or state management.
- **State Owned**: `imageError` boolean state for graceful icon fallback.
- **Calls API**: No.
- **Related Composables/Services**: `decodeHtmlEntities`, `getCategoryIcon`.
- **Icon Sizing**: 52×52 px box with `p-0.5`, so an uploaded icon renders at 48×48 px; the Lucide fallback is 28×28 px (`w-7 h-7`). Uploaded icons are 64×64 px (backend rule), so keep the padding small but non-zero: at 0 the rounded corners clip edge-to-edge artwork.
- **Responsive Responsibility**: Fills parent CSS Grid cell (`w-full`).
- **Reusability Level**: High.
- **Important Behavior to Preserve**: Graceful image error fallback and trailing-slash routing.
- **Known Architectural Risks**: None.

---

### `<ProductSection>`
- **Exact File Location**: `/components/home/ProductSection.vue`
- **Component Type**: Domain / Home section
- **Scope**: Storefront
- **Purpose**: Reusable product showcase section wrapper with section title header and `<CommerceProductCard>` grid.
- **Routes/Pages Used**: Homepage (`/`) featured products, new arrivals, best sellers sections.
- **Main Responsibilities**: Render section header with optional highlighted title text segment, subtitle, "View All" link, and responsive grid of product cards.
- **What It Explicitly Does Not Own**: Product data loading or API calls.
- **State Owned**: Computed title highlight parts.
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Responsive 2-to-5 column grid (`grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6 lg:gap-8`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Highlighted text title rendering logic.
- **Known Architectural Risks**: None.

---

### `<BrandMarquee>`
- **Exact File Location**: `/components/home/BrandMarquee.vue`
- **Component Type**: Domain / Home presentation
- **Scope**: Storefront
- **Purpose**: Continuous sliding brand logo marquee banner displaying brand logos only.
- **Routes/Pages Used**: Homepage (`/`), About Us (`/about-us/`), Delivery Policy (`/delivery-policy/`), Disclaimer (`/disclaimer/`), EMI Information (`/emi-information/`), Privacy Policy (`/privacy-policy/`), Return Policy (`/return-refund-after-sales-policy/`), Warranty Policy (`/warranty-policy/`), Digital Commerce Guidelines (`/digital-commerce-guidelines/`).
- **Main Responsibilities**: Render infinite sliding horizontal track displaying top tech brand logos in centered, aspect-ratio-preserved cards (`p-2 sm:p-3`) without visible text names; renders in full color by default and transitions to grayscale on hover; supports pause-on-hover and reduced-motion accessibility.
- **What It Explicitly Does Not Own**: Brand API query execution.
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: CSS keyframe animations, `decodeHtmlEntities`.
- **Responsive Responsibility**: Responsive logo card containers (`w-32 sm:w-36 md:w-40 h-16 sm:h-20` with `p-2 sm:p-3`), seamless full-width infinite marquee across screen sizes.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Continuous CSS marquee animation, seamless duplicated track loop, pause-on-hover, brand links.
- **#711**: the homepage passes **every** active brand (`useBrandService().getAllBrands()` follows the paginated `/api/v1/brands/` page by page, server-rendered with `useAsyncData`), ordered by product count: the page sends `ordering=-product_count,name,id` (most active products first; name and id keep equal counts stable across pages), and `getAllBrands({ ordering })` keeps the server's order instead of re-sorting by display order. Brands with no products come last. The loop duration scales with the brand count (`getMarqueeDurationSeconds`, set as the `--marquee-duration` CSS variable). A brand with no logo is shown as a text name card, not a stock photo. The track is `w-max` (#713): `translateX(-50%)` is relative to the track's own width, so it must equal the content width or the strip barely moves.
- **Known Architectural Risks**: None.

---

### `<PromoBanner>`
- **Exact File Location**: `/components/home/PromoBanner.vue`
- **Component Type**: Domain / Home presentation
- **Scope**: Storefront
- **Purpose**: Marketing callout promotional banner component.
- **Routes/Pages Used**: Homepage (`/`), Category catalog headers.
- **Main Responsibilities**: Display marketing banner graphics with offer headline and CTA button.
- **What It Explicitly Does Not Own**: Promotion campaign data models.
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Stacked text and button on narrow viewports.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: High visual contrast layout.
- **Known Architectural Risks**: None.

---

### `<QuickLinks>`
- **Exact File Location**: `/components/home/QuickLinks.vue`
- **Component Type**: Domain / Home presentation
- **Scope**: Storefront
- **Purpose**: Grid section displaying quick-access tiles (Repair Hub, Tools, Servicing Center, Raise a Complain, Help Center, AI Mode).
- **Routes/Pages Used**: Homepage (`/`), Product details footer.
- **Main Responsibilities**: Display quick-access cards with icons and descriptive text. Accepts optional `heading`/`items` props (`HomeQuickLinkItem[]` from `/utils/homeCmsContent.ts`) so `pages/index.vue` can pass admin-authored CMS `features` section data; falls back to its own hardcoded 6-item array when no items are given. A free-text CMS `icon` key is resolved through a small allow-list (`ICON_MAP`) to one of this component's existing Lucide icons, defaulting to a generic icon for an unrecognized key. A CMS item's `url` is validated and classified through `resolveNavigationLink` (`/utils/cms.ts`) before use: an internal path renders as a `NuxtLink`, an external `http(s)` URL as an `<a target="_blank" rel="noopener noreferrer">`, and anything invalid (an unparseable value, a `javascript:` scheme, etc.) renders no link at all; the hardcoded defaults remain non-navigational.
- **What It Explicitly Does Not Own**: Store configuration; fetching the CMS page (the parent page does that).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `/utils/homeCmsContent.ts` (`HomeQuickLinkItem` type); `resolveNavigationLink` (`/utils/cms.ts`).
- **Responsive Responsibility**: 2-to-6 column responsive grid (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-6`).
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Standard icon and title pairing; never invent a navigation destination for a CMS item with no valid `url`.
- **Known Architectural Risks**: None.

---

### `<HomeAnnouncementMarquee>`
- **Exact File Location**: `/components/home/HomeAnnouncementMarquee.vue`
- **Component Type**: Domain / Home presentation
- **Scope**: Storefront
- **Purpose**: Scrolling announcement strip above the homepage Quick Links.
- **Routes/Pages Used**: Homepage (`/`).
- **Main Responsibilities**: Render a looping marquee of short messages. Accepts an optional `messages?: string[]` prop (from the CMS `announcement_marquee` section via `/utils/homeCmsContent.ts`); falls back to its own two hardcoded messages when the prop is absent/empty. Whatever list is used is rendered twice back-to-back so the CSS `translateX(-50%)` loop stays seamless regardless of message count.
- **What It Explicitly Does Not Own**: Fetching the CMS page.
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `/utils/homeCmsContent.ts` (`HomeCmsContent.marqueeMessages`).
- **Responsive Responsibility**: Full-width, single row.
- **Reusability Level**: Low (homepage-specific).
- **Important Behavior to Preserve**: The list-duplication technique for the loop animation; respects `prefers-reduced-motion`.
- **Known Architectural Risks**: None.

---

### `<CheckoutDeliveryAreaStep>`
- **Exact File Location**: `/components/commerce/checkout/CheckoutDeliveryAreaStep.vue`
- **Component Type**: Domain component / Form component
- **Scope**: Storefront
- **Purpose**: Step 1 of checkout — radio-card picker for the delivery area (`ShippingZone`, e.g. Inside Dhaka / Outside Dhaka).
- **Routes/Pages Used**: `/checkout/`.
- **Main Responsibilities**: Render active zones from `GET /api/v1/shipping/zones/available/` as an accessible radio group (`<fieldset>`, `sr-only` inputs, `has-[:focus-visible]` rings); loading, error-with-retry and "not configured" empty states.
- **What It Explicitly Does Not Own**: Zone fetching (receives `zones`, `isLoading`, `error` as props; emits `retry`).
- **State Owned**: None (`v-model` = selected zone id).
- **Calls API**: No
- **Related Composables/Services**: `cn`; data comes from `useShippingService.getAvailableZones()` in the page.
- **Responsive Responsibility**: 1-column on mobile, 2-column from `sm:`.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Never fabricates a zone; shows a "contact support" empty state when the backend returns none.
- **Known Architectural Risks**: None.

---

### `<CheckoutBillingAddress>`
- **Exact File Location**: `/components/commerce/checkout/CheckoutBillingAddress.vue`
- **Component Type**: Domain component / Form component
- **Scope**: Storefront
- **Purpose**: Pick or create the order's billing address on the checkout review step, shown when "Billing address same as shipping address" is unticked.
- **Routes/Pages Used**: `/checkout/` (step 4).
- **Main Responsibilities**:
  - Stream saved addresses with `useInfinitePagination` + `<UiInfiniteScroll>` and show only `BILLING` ones as a radio group.
  - New billing address form posting `address_type: 'BILLING'` (phone required, `isBangladeshMobile`, sent normalised), then emitting the created address. Opens automatically when the customer has no billing address.
- **What It Explicitly Does Not Own**: The "same as shipping" checkbox, validation and order placement (the checkout page sends `billing_address_id`).
- **State Owned**: `mode` (`list` | `new`), paginated `addresses`, `newAddress` form model.
- **Calls API**: Yes (`useCustomerAddressService`).
- **Related Composables/Services**: `useCustomerAddressService`, `useInfinitePagination`, `useToast`, `/utils/phone.ts`.
- **Responsive Responsibility**: 1/2-column address grid, scrollable list (`max-h-[18rem]`), stacked form fields on mobile.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: `v-model` emits only a `BILLING` address: the backend refuses any other type as `billing_address_id`.
- **Known Architectural Risks**: The address list API has no type filter, so shipping addresses are fetched and filtered out client-side.

---

### `<CheckoutAddressStep>`
- **Exact File Location**: `/components/commerce/checkout/CheckoutAddressStep.vue`
- **Component Type**: Domain component / Form component
- **Scope**: Storefront
- **Purpose**: Step 2 of checkout — pick a saved `SHIPPING` address for the chosen delivery area or create a new one.
- **Routes/Pages Used**: `/checkout/`.
- **Main Responsibilities**:
  - Stream saved addresses with `useInfinitePagination` + `<UiInfiniteScroll>` (`GET /api/v1/customer-addresses/`, 10 per page).
  - Show only `SHIPPING` addresses tagged with the chosen `zone.id` or not tagged yet; count and mention hidden addresses from other zones.
  - On picking an untagged address, `PATCH` its `shipping_zone` via `useCustomerAddressService.updateCustomerAddress()` before emitting it.
  - A saved address without a valid phone (`isValidPhone`) is marked "Phone number needed". Picking it opens an inline phone form instead of selecting it. Saving `PATCH`es `phone`, plus `shipping_zone` when the address has none yet, and then emits the address. The backend refuses orders to an address without a valid phone.
  - The new-address form requires a Bangladeshi mobile number (`isBangladeshMobile`) and sends it normalised.
  - New-address `<form>` (semantic submit, labelled inputs, autocomplete attributes) posting `address_type: 'SHIPPING'` + `shipping_zone`; opens automatically when nothing reusable exists; prefills names from props.
- **What It Explicitly Does Not Own**: Zone selection, shipping options, totals.
- **State Owned**: `mode` (`list` | `new`), paginated `addresses`, `taggingAddressId`, `newAddress` form model.
- **Calls API**: Yes (`useCustomerAddressService`).
- **Related Composables/Services**: `useCustomerAddressService`, `useInfinitePagination`, `useToast`, `<UiInfiniteScroll>`, `<UiButton>`.
- **Responsive Responsibility**: 1/2-column address grid, scrollable list (`max-h-[22rem]`), stacked form fields on mobile.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: `v-model` emits only a zone-tagged address with a valid phone; `:key="zone.id"` on the parent remounts it when the area changes; `state` is sent as entered (no `'N/A'` filler).
- **Known Architectural Risks**: None.

---

### `<CheckoutShippingOptions>`
- **Exact File Location**: `/components/commerce/checkout/CheckoutShippingOptions.vue`
- **Component Type**: Domain component / Form component
- **Scope**: Storefront
- **Purpose**: Step 3 of checkout — radio-card list of backend-priced delivery methods for the selected address.
- **Routes/Pages Used**: `/checkout/`.
- **Main Responsibilities**: Render `ShippingOption[]` from `GET /api/v1/shipping/options/?address_id=` with method name, charge (`Free` when the backend charge is 0 / `is_free_shipping`), struck-through base charge and free-shipping threshold hint; loading, error-with-retry and empty states.
- **What It Explicitly Does Not Own**: Option fetching or any charge calculation (all values are backend-provided).
- **State Owned**: None (`v-model` = `shipping_method_id`).
- **Calls API**: No
- **Related Composables/Services**: `cn`, `formatCurrency`.
- **Responsive Responsibility**: Single-column cards with wrapping price column.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Displays only backend `shipping_charge` / `base_charge` / `free_shipping_threshold`.
- **Known Architectural Risks**: None.

---

### `<CheckoutOrderSummary>`
- **Exact File Location**: `/components/commerce/checkout/CheckoutOrderSummary.vue`
- **Component Type**: Domain component / Data-display
- **Scope**: Storefront
- **Purpose**: Sticky checkout sidebar listing cart lines and the backend-calculated totals.
- **Routes/Pages Used**: `/checkout/`.
- **Main Responsibilities**: Render cart items (thumbnails/names from `useCartStore`, line totals from `validation.cart.items`), subtotal / delivery / discount / tax / grand total strictly from `CheckoutValidateResponse.pricing`, validation error list when `is_valid` is false, "calculating" state and a delivery note for the chosen option.
- **What It Explicitly Does Not Own**: Any price arithmetic — before validation it shows `—` and a hint instead of client-side sums.
- **State Owned**: None (computed views over props).
- **Calls API**: No
- **Related Composables/Services**: `formatCurrency`, `decodeHtmlEntities`, `toMoney` (`/utils/order.ts`).
- **Responsive Responsibility**: Sticky only from `lg:` (`lg:sticky lg:top-28`), scrollable item list.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Totals come only from `/checkout/validate/` (backend authority).
- **Known Architectural Risks**: None.

---

### `<CmsRichTextSection>`
- **Exact File Location**: `/components/cms/CmsRichTextSection.vue`
- **Component Type**: Domain component / Content presentation
- **Scope**: Storefront
- **Purpose**: Pure presentational renderer for public CMS `rich_text` sections. Sanitizes backend-expanded Wagtail Rich Text HTML and displays it with configurable alignment and standardized typography.
- **Routes/Pages Used**: Storefront dynamic CMS pages (`/pages/[slug].vue`).
  - The homepage (`/pages/index.vue`) no longer uses it: it sanitizes the CMS overview itself and renders it inside the same class constants as its built-in overview, so CMS text looks identical to the built-in text.
- **Main Responsibilities**:
  - Accept `body: string` and optional `alignment: 'left' | 'center' | 'right' | string`.
  - Isomorphic HTML sanitization via `sanitizeCmsHtml` (`isomorphic-dompurify` with strict tag/attribute allowlists, SVG/MathML exclusion, and `data:`/`javascript:` rejection) to neutralize unsafe markup consistently in both SSR and client environments.
  - Resolves relative `/media/` image URLs against configured `runtimeConfig.public.mediaBase` or `runtimeConfig.public.apiBase` origin while preserving external absolute URLs.
  - Render sanitized HTML inside a dedicated `.cms-prose` wrapper styled with semantic design tokens and the standardized H1–H4 scale.
  - Support alignment classes (`text-left mr-auto`, `text-center mx-auto`, `text-right ml-auto`).
  - Handle null, undefined, or empty content gracefully without rendering empty DOM wrappers.
- **What It Explicitly Does Not Own**: Data fetching, API requests, routing, breadcrumbs, layout chrome, or SEO metadata.
- **State Owned**: None (computed views over props and runtime config).
- **Calls API**: No.
- **Related Composables/Services**: `sanitizeCmsHtml`, `resolveOriginFromUrl` (`/utils/cms.ts`), `.cms-prose` (`/assets/css/main.css`).
- **Responsive Responsibility**: Responsive image constraints (`max-w-full h-auto`), table formatting, and fluid typography spacing.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Must sanitize all content before rendering through `v-html`; must preserve `.cms-prose` typography styling and semantic tokens.
- **Known Architectural Risks**: None.

---

### `<SystemBuilderPage>`, `<SystemBuilderWizard>`, `<SystemBuilderStepPanel>`, `<SystemBuilderStepProductCard>`
- **Exact File Location**: `/components/commerce/builder/` (`SystemBuilderPage.vue`, `SystemBuilderWizard.vue`, `SystemBuilderStepPanel.vue`, `SystemBuilderStepProductCard.vue`).
- **Component Type**: Feature component / Storefront workflow
- **Scope**: Storefront
- **Purpose**: Customer-facing PC/CC Builder wizard — pick one eligible product (and, where a step allows more than one, a quantity) per builder step, then add the whole build to the cart.
- **Routes/Pages Used**: `/smart-builder/[slug]/` (`/pages/smart-builder/[slug].vue`) — a thin wrapper that renders `<SystemBuilderPage>` for any builder slug, with `canonical-path`/icon from `useStorefrontBuilders` (`getBuilderPath`, `getBuilderIcon`). `/smart-builder/` (`/pages/smart-builder/index.vue`) lists every active builder. The legacy `/pc-builder/` and `/cc-builder/` URLs and the pre-rename `/system-builder/**` URLs (#232) 301-redirect via `routeRules` in `nuxt.config.ts`.
- **Main Responsibilities**:
  - `SystemBuilderPage`: SSR-fetches the builder by slug (`useSystemBuilderService().getBuilder`), its active steps (`getPublicBuilderSteps`) and step groups (`getPublicBuilderStepGroups`, `[]` on failure), sets `useSeoMeta`/canonical `useHead`, and emits a real 404 (`setResponseStatus(event, 404)`) when the builder is missing or inactive — mirrors `/pages/blog/[slug].vue`'s SSR 404 pattern.
  - `SystemBuilderWizard`: a component list grouped under the builder's step groups (`getPublicBuilderStepGroups`; group order, then an "Other Components" section for ungrouped steps, no headings when the builder has no groups), one row per step with the chosen product or a Choose button; Choose/Change swaps the list for that step's `SystemBuilderStepPanel` with a "Back to build" link (picking a product returns automatically unless the step allows quantity > 1); one selection (`{ product, quantity }`) per step keyed by step id, a sticky summary sidebar (chosen items, client-displayed subtotal from backend `current_selling_price`), and "Add Build to Cart" — awaits `useCartStore().addToCart(product, quantity)` once per selection, in step order, then navigates to `/cart/`. Below it, "Save your build" offers Save as PDF / JPG / PNG (#230): disabled until a component is chosen, spinner on the format being made; each mounts `<SystemBuilderBuildSheet>` off-screen (`aria-hidden`), loads the logo and product photos as data URLs (`fetchImageAsDataUrl`), saves via `useBuildSheetExport` as `<builder-slug>-build-<YYYY-MM-DD>.<ext>`, unmounts the sheet, and toasts on failure.
  - `SystemBuilderStepPanel`: fetches one step's eligible products (`getStepProducts`, `GET /builders/{builder_slug}/steps/{step_slug}/products/`) with 300ms-debounced search, sort (defaults to "Price: High to Low", `ordering=price_high`, #231; "Recommended" = backend order stays selectable), and numbered pagination (`<UiPagination>`); re-keyed (`:key="step.id"`) by the wizard on every step switch so each step gets independent, isolated search/sort/page state without manual cache bookkeeping. Clamps the selected quantity to the step's `minimum_quantity`/`maximum_quantity`.
  - `SystemBuilderStepProductCard`: compact select/selected card (image, name, rating, price, Select button, "view details" link opening `/product/{slug}/` in a new tab so the wizard's in-progress selections are never lost to navigation).
- **What It Explicitly Does Not Own**: Compatibility/build-validation rules (none exist in this iteration), bulk/atomic cart writes (the backend has none — each selection is added individually), stock badges (the step-products response carries no authoritative stock field, so none is shown to avoid fabricating availability).
- **State Owned**: `SystemBuilderWizard` owns the per-step selection map and add-to-cart loading state; `SystemBuilderStepPanel` owns its own search/sort/page/product-list state (reset on step change via component re-keying, not shared global state).
- **Calls API**: Yes — `useSystemBuilderService` (`getBuilder`, `getPublicBuilderSteps`, `getStepProducts`) and, indirectly, `useCartStore`/`useCartService` for add-to-cart.
- **Related Composables/Services**: `useSystemBuilderService`, `useCartStore`, `useBuildSheetExport`, `fetchImageAsDataUrl`, `formatCurrency`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Horizontally scrollable step tabs on mobile, `lg:grid-cols-[1fr_320px]` layout (single column + sticky summary on `lg+`), 2–4 column responsive product grid.
- **Reusability Level**: Medium (purpose-built for the Smart Builder workflow; `SystemBuilderPage` serves every builder through the dynamic `/smart-builder/[slug]/` route).
- **Known Architectural Risks**: A builder page exists only for an active `Builder` record with that slug (admin-created via `/admin/smart-builder/builders/`); an unknown or inactive slug renders the real-404 "Unavailable" state. The `/pc-builder/` and `/cc-builder/` redirects target fixed slugs, so renaming either builder's slug breaks its legacy redirect.

---

### `<SystemBuilderBuildSheet>`
- **Exact File Location**: `/components/commerce/builder/SystemBuilderBuildSheet.vue`
- **Component Type**: Presentational / Export document
- **Scope**: Storefront (Smart Builder)
- **Purpose**: The printable summary of a build that `<SystemBuilderWizard>` saves as PDF, JPG or PNG (#230).
- **Props**: `builderName`, `savedAt` (ISO string), `items: BuildSheetItem[]` (`stepName`, `productName`, `quantity`, `unitPrice`, `lineTotal`, `photo` as a data URL or `null`), `subtotal`, `pageUrl`, `logo` (data URL or `null`).
- **Main Responsibilities**: Header (store logo, or the store name as text when the logo can't load; builder name; "Saved <date>"), component table (step, photo or `Package` placeholder, product, qty, unit price, line total), subtotal, footer (price-as-of note and the builder page URL).
- **What It Explicitly Does Not Own**: Data fetching, price calculation (receives the wizard's backend-derived values), image loading, rendering to a file.
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `useBuildSheetExport`, `fetchImageAsDataUrl`, `formatCurrency`, `formatDateTime`.
- **Responsive Responsibility**: None by design: a fixed `w-[794px]` (A4 width at 96 dpi) so every file has the same layout regardless of screen size.
- **Reusability Level**: Low (Smart Builder only).
- **Important Behavior to Preserve**: The root carries `.theme-light` (light tokens even in dark mode) and a solid `bg-card`; the off-screen positioning must stay on a wrapper, never on the sheet root, or the captured image comes out blank.
- **Known Architectural Risks**: Product photos appear only when the image host allows cross-origin reads (CORS); otherwise the placeholder is shown.

---

## 4. Admin Management & CRUD Components (`/components/admin/` & `/features/admin/`)

> `<AdminCustomerInfoPanel>` also shows the **Promotional SMS** status (Subscribed / Opted out, with when and by whom) and, with `canChangeSmsOptOut` (`customer_api.change_customerprofile`), an Opt out / Opt back in button that emits `toggle-sms-opt-out` (handled by `pages/admin/customers/[id].vue`).

### `<AdminHeaderActions>`, `<AdminHeaderButton>` & `<AdminRefreshButton>`
- **Exact File Location**: `/components/admin/ui/AdminHeaderActions.vue`, `/components/admin/ui/AdminHeaderButton.vue`, `/components/admin/ui/AdminRefreshButton.vue`
- **Component Type**: Admin UI primitives
- **Scope**: Admin
- **Purpose**: The one way to fill the `header-actions` slot of the admin layout (the right side of the header row, next to the breadcrumb). Every admin page that has header buttons uses them.
- **Props / Usage**: `AdminHeaderActions` is the wrapper (default slot). `AdminHeaderButton` takes `variant` (`outline` default, `primary`, `warning`, `warning-outline`, `danger-outline`), `icon` (a lucide component), `loading` (shows a spinner instead of the icon), `to` (renders a link) and `disabled`; the label is the slot; `v-if`, `@click`, `title` fall through. `AdminRefreshButton` takes `loading` (spins the icon) and `disabled` (defaults to `loading`); the label slot defaults to "Refresh".
- **Order Convention**: extra actions, then Refresh, then the primary create button on the far right.
- **What It Explicitly Does Not Own**: Permissions, click handlers and disabled rules (the page passes them).
- **Important Behavior to Preserve**: Pages keep their own `v-if` permission checks and disabled conditions.

---

### `<AdminFilterToggle>`, `<AdminFilterSelect>` & `<AdminStatCard>`
- **Exact File Location**: `/components/admin/ui/`
- **Component Type**: Admin / Presentational building blocks (issue #389)
- **Scope**: Admin
- **`<AdminFilterToggle>`**: pressed / not pressed filter chip for list toolbars. Props `label`, `pressed`; `id`, `title` and `@click` fall through to the button. The page owns the state.
- **`<AdminFilterSelect>`**: compact toolbar select. `v-model` keeps the option's value type; options go in the default slot; `aria-label` falls through.
- **`<AdminStatCard>`**: clickable summary card. Props `label`, `value`, `note?`, `iconClass?`, `active?`, `title?`, slot `icon`; `@click` falls through. Used by `/admin/orders` and `/admin/customers`; other admin pages still carry their own copies and move over later.

### `<BlogPostFormModal>`
- **Exact File Location**: `/components/admin/blog/BlogPostFormModal.vue` (issue #401)
- **Component Type**: Admin / Presentational modal, extracted from `pages/admin/blog/posts/index.vue`
- **Scope**: Admin
- **Props**: a single `form` object (`BlogPostFormBinding`) holding the page's existing refs, computed values and handlers (form fields, category picker state, `modalState`, `handleSavePost`, …). The component destructures it once, so its template, including the `ref="fileInput"` / category dropdown template refs, resolves to the page's own refs and reads exactly as it did in the page.
- Display only: all form state and logic live in `useBlogPostForm` (see below), which returns this binding object.

### `<BlogPostViewModal>` & `<BlogPostDeleteModal>`
- **Exact File Location**: `/components/admin/blog/` (issue #399)
- **Component Type**: Admin / Presentational modals, extracted from `pages/admin/blog/posts/index.vue`
- **Scope**: Admin
- **`<BlogPostViewModal>`**: read-only post details. Props `isOpen`, `isResolving`, `post`, `canEdit`, `categories`, `tags`; emits `close` and `edit(id)`.
- **`<BlogPostDeleteModal>`**: deletion confirmation. Props `isOpen`, `isResolving`, `isDeleting`, `post`; emits `close` and `confirm`.
- Display only: the page owns the modal state, loads the post and performs the delete. `getStorefrontBlogUrl` and `formatBlogDate` live in `/utils/blogPost.ts`. The create/edit modal is `<BlogPostFormModal>`.

### `useBlogPostForm`, `<BlogPostFilterBar>` & `<BlogPostTable>`
- **Exact File Location**: `/features/admin/blog/posts/composables/useBlogPostForm.ts` and `/features/admin/blog/posts/components/` (issue #441)
- **Component Type**: Admin / Composable and presentational components, extracted from `pages/admin/blog/posts/index.vue`
- **Scope**: Admin
- **`useBlogPostForm({ modalState, canEditPost, postsList, isLoading, filterCategories, fetchPosts })`**: all state and logic of the create/edit modal (form fields, modal category picker, featured image upload, lazy option loading, hydration from the active post, save). Returns `blogPostForm` (the binding object for `<BlogPostFormModal>`), `categoriesList`, `tagsList`, `isModalCategoryDropdownOpen`, `modalCategoryDropdownRef` and `closeModalCategoryDropdown`.
- **`<BlogPostFilterBar>`**: filter row. `v-model`s: `search`, `categorySearch`, `categoryIds`, `status`, `publishedAfter`, `publishedBefore`, `authorId`, `tagId`, `itemsPerPage`. Props: `categories`, `isCategoriesLoading`, `hasMoreCategories`, `isFetchingNextCategories`, `categoriesError`, `activeCategoriesButtonLabel`, `hasActiveFilters`. Emits `load-more`, `refresh-categories`, `clear-filters`. Exposes `isCategoryDropdownOpen`, `categoryDropdownRef` and `closeCategoryDropdown` for the page's document click / Escape handlers.
- **`<BlogPostTable>`**: posts table with the row actions. Props `posts`, `loading`, `hasActiveFilters`, `canViewPost`, `canEditPost`, `canDeletePost`, `canPublishPost`, `canUnpublishPost`, `isPublishing`, `isUnpublishing`. Emits `view(id)`, `edit(id)`, `publish(post)`, `unpublish(post)`, `delete(post)`, `clear-filters`.
- The page keeps routing, URL sync, fetching, permission checks and the publish / unpublish / delete flows.

### `<AdminLoadingState>`, `<AdminErrorState>` & `<AdminEmptyState>`
- **Exact File Location**: `/components/admin/ui/` (issue #393)
- **Component Type**: Admin / Presentational building blocks
- **Scope**: Admin
- **`<AdminLoadingState text>`**: centred spinner with a message for a panel that is loading.
- **`<AdminErrorState message>`**: error box with a "Try again" button (emits `retry`).
- **`<AdminEmptyState text>`**: muted "nothing here" message.
- Used by the four customer detail tabs (addresses, cart, wishlist, orders). `UiTable` keeps its own built-in loading and empty states for list pages. Order status colours and icons now come from `orderStatusStyle()` in `/utils/adminStatus.ts` (orders list and status cards); `getOrderStatusBadgeMeta` in `utils/order.ts` is a separate storefront badge-variant helper.

### `<AdminFilterPopover>` & `<AdminActiveFilters>`
- **Exact File Location**: `/components/admin/ui/` (issue #391)
- **Component Type**: Admin / Presentational building blocks
- **Scope**: Admin
- **`<AdminFilterPopover>`**: a "Filters" button with an active-count badge (`activeCount`) that opens a panel for the less-used filters (default slot). Closes on outside click or Escape; the slot stays mounted so ids persist.
- **`<AdminActiveFilters>`**: removable chips (`chips: { key, label }[]`, emits `remove(key)`) plus one "Clear all" (`clear`). Renders nothing when `chips` is empty.
- Both are display only: the page owns the filter state. First used by `/admin/customers`. `<AdminActiveFilters>` alone (no `<AdminFilterPopover>`) is also used by `/admin/products` for its brand filter's selected-brand pills.

### `<AdminCustomersOverviewCard>`
- **Exact File Location**: `/components/admin/customers/AdminCustomersOverviewCard.vue`
- **Component Type**: Admin / Data-display
- **Scope**: Admin
- **Purpose**: One card with the headline figures of `/admin/customers`, above the filters.
- **Routes/Pages Used**: `/admin/customers/`, only for staff with `customer_api.view_customerprofile` and `sale_api.view_sale` (the page checks).
- **Main Responsibilities**:
  - Four sections from `getCustomersOverview`: Total Customers (new in 7 and 30 days), Ordering Customers (count and conversion rate), Repeat Customers (2+ orders and repeat rate out of the ordering customers) and Reachable Contacts (valid phone or email %, with the phone and email %).
  - Loading skeleton, inline error with "Try again" (`retry` event). Rates are formatted with `formatRate` (`/utils/customerSummary.ts`); a null rate shows "—".
- **What It Explicitly Does Not Own**: Fetching (the page does, and its Refresh button reloads it) and the figures' rules (the backend: an order counts unless cancelled or returned).
- **State Owned**: None (props only).
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Important Behavior to Preserve**: The figures cover all active customers and ignore the list's filters and search.
- **Known Architectural Risks**: None.

---

### `<AdminVerifiedBadge>`
- **Exact File Location**: `/components/admin/customers/AdminVerifiedBadge.vue`
- **Component Type**: Admin / Data-display
- **Scope**: Admin
- **Purpose**: A small green shield check beside a customer's email or phone, shown only when it is verified.
- **Routes/Pages Used**: `/admin/customers/`.
- **Main Responsibilities**: Prop `label` ("Email"/"Phone") for the tooltip and `aria-label`.
- **What It Explicitly Does Not Own**: Fetching and the decision to show it: the page loads the flags through `useCustomerVerification` (`GET /api/v1/customers/{id}/verification/`, one request per visible row, four at a time, kept for the visit; Refresh clears them) and renders the badge only for a `true` flag.
- **State Owned**: None (props only).
- **Calls API**: No
- **Reusability Level**: Medium.
- **Important Behavior to Preserve**: Not verified, loading and failed all show nothing.
- **Known Architectural Risks**: None.

---

### `<AdminCustomerInfoPanel>`, `<AdminCustomerOrdersTab>`, `<AdminCustomerCartTab>` & `<AdminCustomerWishlistTab>`
- **Exact File Location**: `/components/admin/customers/`
- **Component Type**: Domain / Display components
- **Scope**: Admin
- **Purpose**: The rest of the admin customer details page (`/admin/customers/{id}`):
  - `<AdminCustomerInfoPanel>`: left panel with email, phone, type and status, Facebook, member since, last updated and the staff note. Takes the `customer` prop and an optional `emailVerified` prop (the page loads it from `GET /api/v1/customers/{id}/verification/`; a "Verified" mark shows beside the email only when true, nothing otherwise) and makes no API call.
  - `<AdminCustomerOrdersTab>`: the customer's orders from `useSalesService().getSales({ customer })`, paginated 10 per page: order number (links to `/admin/orders/{id}`), date, status badge and total.
  - `<AdminCustomerCartTab>`: the current cart from `getCustomerCart`: product, price, quantity, line total and subtotal.
  - `<AdminCustomerWishlistTab>`: the wishlist from `getCustomerWishlist`, paginated: product, price and date added.
  - `<AdminCustomerAddressesTab>`: the customer's saved shipping and billing addresses from `getCustomerAddresses`, as read-only cards (type badge, name, address lines, phone, delivery area), with loading, error-retry and empty states. Shown only with `customer_api.view_customeraddress`.
  - `<AdminCustomerPhoneModal>`: change the account phone (`User.phone`) with the fixed `+880` `UiPhoneInput`, `isValidLocalPhone` validation, the server's message shown inline (e.g. a number another user has) and a note that the new number starts unverified. Opened from the Edit/Add button in `AdminCustomerInfoPanel` (`canEditPhone`, `edit-phone`), which shows only with `customer_api.change_customer_phone` and for a customer account (`role === 'CUSTOMER'`).
- **Props**: `customerId` for the three tabs, `customer` for the panel.
- **Page wiring**:
  - The page shows a tab only with its permission: `sale_api.view_sale`, `cart_api.view_cart` or `wishlist_api.view_wishlist`.
  - It keeps the open tab in `?tab=`, mounts a tab the first time it opens and then keeps it, and supports arrow-key navigation.
- **Read-only**: nothing here changes data.
- **Images**: product images that fail to load fall back to a placeholder icon.

---

### `<AdminCustomerSummaryCards>`
- **Exact File Location**: `/components/admin/customers/AdminCustomerSummaryCards.vue`
- **Component Type**: Domain / Display component
- **Scope**: Admin
- **Purpose**: Five summary cards on the admin customer details page: Net LTV, Total Orders (with the cancelled count), Avg Order Value, Return Rate and Last Order (how long ago, linking to `/admin/orders/{id}`).
- **Routes/Pages Used**: `/admin/customers/{id}/`.
- **Main Responsibilities**: Render a `CustomerSummary`, with skeleton cards while loading, an error with a retry, and `—` for figures the backend returns as `null` (no delivered or returned orders, no orders).
- **What It Explicitly Does Not Own**: Fetching (the page calls `useCustomerService().getCustomerSummary`) and the `sale_api.view_sale` check (the page shows a notice instead of the cards).
- **Props**: `summary: CustomerSummary | null`, `isLoading?: boolean`, `error?: string | null`. **Emits**: `retry`.
- **Calls API**: No.
- **Related Composables/Services**: `/utils/customerSummary.ts`, `formatCurrency`.
- **Responsive Responsibility**: 2 columns on mobile (Last Order spans both), 5 in one row from `lg`.
- **Reusability Level**: Low (admin customer page).
- **Important Behavior to Preserve**: The figures are computed by the backend; do not recompute them from an order list.

---

### `<CategoryDrillDown>`
- **Exact File Location**: `/components/admin/CategoryDrillDown.vue`
- **Component Type**: Domain / Feature component / Admin browse view
- **Scope**: Admin
- **Purpose**: Breadcrumb drill-down browsing of the category hierarchy — one level at a time, instead of an all-expanded recursive tree. Replaced `<CategoryTreeAdmin>`/`<CategoryTreeNode>` (issue #528). Clicking a row drills into its direct subcategories; a product-count badge per row links to `/admin/products/?category={id}` (counts from the narrow `GET /categories/counts/` endpoint, fetched only for the categories currently on screen).
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`, the "Browse" view mode).
- **Main Responsibilities**:
  - Track the current drill position in the URL (`?node=`), with Category/Menu-only sub-filtering and the page's search query applied client-side at the current level.
  - Root-level items are a local snapshot (`getRootCategories`); child-level items are read reactively from `useCategoryService`'s shared `categoryChildrenCache`, so a mutation elsewhere (e.g. `refreshChildrenForParent`) is reflected without a manual re-fetch.
  - Demand-driven lazy child fetching (`categoryService.getCategoryChildrenBatch`) and batched count fetching (`categoryService.getCategoryCounts`).
  - Drag-and-drop reordering within the current level only (every visible row shares the same parent, so there is no cross-parent check to make, unlike the old recursive tree).
  - Renders the shared `<CategoryRowActions>` per row (view/edit/delete/add-subcategory/toggle-menu/toggle-featured/featured-icon) instead of duplicating button markup, unlike the old `<CategoryTreeNode>`.
- **What It Explicitly Does Not Own**: Modal form input state (triggers modals via parent events); permission predicates (reads `useCategoryPermissions`, shared with the List/Grid views on the same page).
- **State Owned**: `currentNodeId` (URL-synced), `rootCategories`, drag-and-drop node state, breadcrumb path, per-category counts cache.
- **Calls API**: Yes (`categoryService.getRootCategories`/`getCategoryChildrenBatch`/`getCategoryPath`/`getCategoryCounts`/`reorderCategory`).
- **Related Composables/Services**: `useCategoryService`, `useCategoryPermissions`, `useToast`.
- **Responsive Responsibility**: Responsive container scrolling and flexible row spacing; secondary cells (menu status, product-count badge) hide below `sm`.
- **Reusability Level**: High
- **Exposes (via `defineExpose`, read by the parent page's template ref)**: `refresh`/`refreshRoots`/`fetchRoots` (aliases of the same reload-current-level function) and `rootCategories` (writable, so the page can patch it directly after a bulk action without a full refetch).

---

### `<BuilderStepCategoriesPanel>`
- **Exact File Location**: `/components/admin/BuilderStepCategoriesPanel.vue`
- **Component Type**: Domain / Feature component / Admin inline panel
- **Scope**: Admin
- **Purpose**: Inline management of one builder step's product-category mappings: list, add one or more categories at once, toggle "include descendants", reorder (drag/arrows, then save), and delete.
- **Routes/Pages Used**: Builder details modal on `/admin/smart-builder/builders?modal=view&slug=…` (inside each expanded step of `<BuilderStepsAccordion>`); Builder Steps View modal on `/admin/smart-builder/steps?modal=view&id=…`.
- **Props**: `step: BuilderStep` (required). Key it by `step.id` when the step can change while mounted.
- **Main Responsibilities**:
  - Fetch the step's mappings (`getBuilderStepCategories({ builder_step, page_size: 1000 })`).
  - Multi-select category picker (`useInfinitePagination` + `<UiInfiniteScroll>`, debounced search) that disables already-mapped categories and submits through `createBuilderStepCategories`.
  - Per-mapping include-descendants toggle, Active/Inactive toggle (`is_active`; an inactive mapping contributes no products), reorder and URL-driven delete confirmation.
  - Per-mapping View/Edit links to the existing Step Category modals (`/admin/smart-builder/step-categories?modal=view|edit&id=…`) rather than duplicating them.
- **State Owned**: Mappings list, add-form selection, reorder snapshot, delete modal state.
- **Calls API**: Yes (`useSystemBuilderService` step-category CRUD/reorder, `useCategoryService.getCategoriesList`).
- **Related Composables/Services**: `useSystemBuilderService`, `useCategoryService`, `useAdminPermissions`, `useAdminModalState`, `useInfinitePagination`, `useToast`.
- **Reusability Level**: Medium (Smart Builder admin only).
- **Important Behavior to Preserve**:
  - Each action is gated by its own permission (`system_builder_api.view/add/change/delete_builderstepcategory`, `category_api.category_view`).
  - The delete dialog uses per-step namespaced query keys, so it can live inside another URL-driven modal without clashing with that modal's `modal`/`id` params.
  - The category dropdown stays in normal flow (never `absolute`/`fixed`); an overlay previously covered the submit button (regression test: `/tests/admin-builder-step-categories-panel.test.ts`).

---

### Step Categories page components (`<StepCategoryFilterBar>`, `<StepCategoryStepContextPrompt>`, `<StepCategoryReorderNotices>`, `<StepCategoryTable>`, `<StepCategoryFormModal>`, `<StepCategoryViewModal>`, `<StepCategoryDeleteModal>`)
- **Exact File Location**: `/features/admin/smart-builder/components/` (one file per component); helpers in `/features/admin/smart-builder/stepCategoryHelpers.ts` (URL/number parsers, `ALLOWED_PAGE_SIZES`, `StatusFilter`, field-error extraction); reorder logic in `/composables/useStepCategoryReorder.ts`.
- **Component Type**: Admin presentational components (props, `v-model`s and emits; no API calls)
- **Scope**: Admin
- **Purpose**: The parts of the Step Categories admin page: the Builder Step selector and status/page-size toolbar, the "step ID required" prompt, the reorder limitation/unsaved-changes notices, the mappings table (reorder arrows, active switch, row actions, empty state, pagination footer), and the create/edit, view and delete modals.
- **Routes/Pages Used**: Admin Step Categories Page (`/admin/smart-builder/step-categories/`).
- **Main Responsibilities**: Render the markup and emit every user action. `StepCategoryFilterBar` and `StepCategoryFormModal` expose their dropdown containers (`toolbarContainer`, `stepContainer`, `categoryContainer`) for the page's outside-click handling and `focus*` helpers for the page's focus management. `StepCategoryTable` builds its own column list from the `can*` props.
- **What They Explicitly Do Not Own**: Data fetching, URL sync, permission checks, form state, validation and submit/delete calls (the page owns them).
- **`useStepCategoryReorder`**: Takes the page's refs (`mappings`, `totalCount`, `currentPage`, `itemsPerPage`, `statusFilter`, `selectedStepId`, `canEditMapping`, `fetchMappings`) and owns the order snapshot, drag and Up/Down moves, discard, save (`reorderBuilderStepCategory`) and the row attrs/classes. Calls the API and toasts.
- **Important Behavior to Preserve**: The markup, wording and behaviour are those of the former inline page code; reordering stays disabled unless a single step's full, unfiltered list is on one page.
- **Known Architectural Risks**: None.

---

### `<FeaturedUnsavedOrderBanner>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedUnsavedOrderBanner.vue`
- **Component Type**: Presentational banner
- **Scope**: Admin
- **Purpose**: The amber "Unsaved Category Order" banner with Discard and Save Order buttons.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Props: `isSaving`. Emits `discard` and `save`.
- **What It Explicitly Does Not Own**: The unsaved-changes state and the save/discard logic (`useFeaturedCategoryReorder`).
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedInfoCard>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedInfoCard.vue`
- **Component Type**: Presentational card
- **Scope**: Admin
- **Purpose**: The "Featured Storefront Categories" info card with the Feature More Categories link.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). No props or emits.
- **What It Explicitly Does Not Own**: Any data or state.
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedFilterBar>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedFilterBar.vue`
- **Component Type**: Admin filter bar
- **Scope**: Admin
- **Purpose**: Search input and list/grid view switch of the featured categories page.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). `v-model`s: `search`, `viewMode`.
- **What It Explicitly Does Not Own**: The debounce and the client-side filtering (the page owns them).
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedRowActions>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedRowActions.vue`
- **Component Type**: Presentational action buttons
- **Scope**: Admin
- **Purpose**: View, Edit and Remove-from-featured icon buttons shared by the table row and the grid card (renders buttons only; the parent supplies the wrapper).
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Props: `canEdit`, `canUnfeature`, `isUnfeaturing`. Emits `view`, `edit`, `unfeature`.
- **What It Explicitly Does Not Own**: Permission checks and the modals the actions open.
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedGridCard>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedGridCard.vue`
- **Component Type**: Presentational card (draggable)
- **Scope**: Admin
- **Purpose**: One draggable featured category card of the grid view, with move up/down buttons and row actions.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Props: `category`, `index`, `total`, `isDragged`, `isDragOver`, `canEdit`, `canUnfeature`, `isUnfeaturing`. Emits `dragstart`, `dragover`, `dragleave`, `drop`, `dragend`, `move-up`, `move-down`, `view`, `edit`, `unfeature`.
- **What It Explicitly Does Not Own**: Drag state and ordering (`useFeaturedCategoryReorder`).
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedGridSkeleton>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedGridSkeleton.vue`
- **Component Type**: Presentational skeleton
- **Scope**: Admin
- **Purpose**: The six pulsing placeholder cards of the grid view while loading.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). No props or emits.
- **What It Explicitly Does Not Own**: Loading state.
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedGridEmptyState>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedGridEmptyState.vue`
- **Component Type**: Presentational empty state
- **Scope**: Admin
- **Purpose**: The "No Featured Categories Found" panel of the grid view with a Go to Categories link.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). No props or emits.
- **What It Explicitly Does Not Own**: The decision when to show it.
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedViewModal>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedViewModal.vue`
- **Component Type**: Presentational admin modal
- **Scope**: Admin
- **Purpose**: Read-only details of a featured category with a storefront preview link.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Props: `isOpen`, `category`. Emits `close`.
- **What It Explicitly Does Not Own**: The open/closed state (the page keeps it).
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `<FeaturedEditModal>`
- **Exact File Location**: `/features/admin/categories/featured/components/FeaturedEditModal.vue`
- **Component Type**: Form component / Admin modal
- **Scope**: Admin
- **Purpose**: Edit form (name, slug, descriptions, featured icon upload) of a featured category.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Props: `isOpen`, `category`, `error`, `isSubmitting`, `iconPreviewUrl`. `v-model:form` (`FeaturedEditForm`). Emits `close`, `submit`, `icon-select`.
- **What It Explicitly Does Not Own**: Validation, the save calls and the icon file handling (`useFeaturedCategoryEdit`).
- **Important Behavior to Preserve**: The markup, wording and classes are those of the former inline block.
- **Known Architectural Risks**: None.

---

### `useFeaturedCategoryReorder`
- **Exact File Location**: `/features/admin/categories/featured/composables/useFeaturedCategoryReorder.ts`
- **Component Type**: Composable
- **Scope**: Admin
- **Purpose**: Local reordering of the featured categories: HTML5 drag and drop handlers, move up/down, discard (reset to the last saved order), save order, the unsaved-changes route-leave confirmation, and the UiTable row attrs/classes and drag flags.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Takes the `featuredCategories` and `initialCategoryIds` refs, a reorder call and a `reload` function; returns `isSavingOrder`, `hasUnsavedOrderChanges` and the handlers.
- **What It Explicitly Does Not Own**: Fetching the list and the saved-order baseline (the page owns them). Not the same as `useCategoryReorder`, which reorders categories optimistically on the main categories page.
- **Important Behavior to Preserve**: Order numbers are renumbered locally; the page asks for confirmation before leaving with unsaved changes.
- **Known Architectural Risks**: None.

---

### `useFeaturedCategoryEdit`
- **Exact File Location**: `/features/admin/categories/featured/composables/useFeaturedCategoryEdit.ts`
- **Component Type**: Composable
- **Scope**: Admin
- **Purpose**: State and submit logic of the featured category edit modal: form, validation, icon file validation/preview and the update and icon upload calls.
- **Routes/Pages Used**: Admin Featured Categories Page (`/admin/categories/featured/`). Takes the category service and an `onSaved` callback.
- **What It Explicitly Does Not Own**: The modal markup (`FeaturedEditModal`) and the list reload (passed as `onSaved`).
- **Important Behavior to Preserve**: Name and slug are required; the icon is uploaded after the update succeeds.
- **Known Architectural Risks**: None.

---

### `<BuilderStepGroupsPanel>`
- **Exact File Location**: `/components/admin/BuilderStepGroupsPanel.vue`
- **Component Type**: Domain / Feature component / Admin inline panel
- **Scope**: Admin
- **Purpose**: Manage one builder's step groups (e.g. "Core Components", "Peripherals & Others"): add, rename, set order, delete.
- **Routes/Pages Used**: Builder details modal on `/admin/smart-builder/builders?modal=view&slug=…`, above the steps list of `<BuilderStepsAccordion>`.
- **Main Responsibilities**:
  - Inline add form, inline name/order edit, and inline delete confirmation (no native dialogs).
  - Emits `changed` after every write; the parent `<BuilderStepsAccordion>` owns the group list, refetches groups and steps (a deleted group's steps become ungrouped), and feeds the same list to the step forms' Group select (`<StepFormFields :groups>`).
- **State Owned**: Add/edit/delete-confirmation form state only; not the group list.
- **Calls API**: Yes (`useSystemBuilderService` `createBuilderStepGroup`/`updateBuilderStepGroup`/`deleteBuilderStepGroup`).
- **Related Composables/Services**: `useSystemBuilderService`, `useAdminPermissions`, `useToast`.
- **Reusability Level**: Low (Smart Builder admin only).
- **Important Behavior to Preserve**:
  - Each action is gated by its own permission (`system_builder_api.add/change/delete_builderstepgroup`); the panel and the Group selects only render with `view_builderstepgroup`.
  - Step edit forms send `group` only when the Group select was shown, so a user without group permission never clears a step's group.
  - Step ordering stays builder-wide; grouping does not renumber steps.

---

### `<StepGroupQuickAdd>`
- **Exact File Location**: `/components/admin/StepGroupQuickAdd.vue`
- **Component Type**: Domain / Feature component / Admin inline control
- **Scope**: Admin
- **Purpose**: "+ New group" under a step form's Group select: creates a step group for the step's builder without leaving the form.
- **Routes/Pages Used**: `<StepFormFields>` (builder details modal's Add/Edit Step) and the Create/Edit modal on `/admin/smart-builder/steps`.
- **Main Responsibilities**:
  - Inline name input with Add/Cancel; Enter adds, Escape cancels (no nested `<form>`, so the step form is never submitted).
  - Emits `created` with the new group; the parent appends it to its group list and selects it.
- **State Owned**: The inline input only.
- **Calls API**: Yes (`useSystemBuilderService.createBuilderStepGroup`).
- **Related Composables/Services**: `useSystemBuilderService`, `useAdminPermissions`, `useToast`.
- **Reusability Level**: Low (Smart Builder admin only).
- **Important Behavior to Preserve**:
  - Renders only with `system_builder_api.add_builderstepgroup` and a builder id.
  - The create response has no `is_active`; the emitted group is marked active (a new group always is).

---
### `<BuilderListToolbar>`
- **Exact File Location**: `/features/admin/smart-builder/builders/components/BuilderListToolbar.vue`
- **Component Type**: Feature component (toolbar)
- **Scope**: Admin
- **Purpose**: Builder count and page-size select.
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Presentational; `v-model:items-per-page`, props `total-count`, `page-sizes`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---

### `<BuildersTable>`
- **Exact File Location**: `/features/admin/smart-builder/builders/components/BuildersTable.vue`
- **Component Type**: Feature component (table)
- **Scope**: Admin
- **Purpose**: Builders table: name/slug/status/created cells, status switch, row actions, empty state and pagination footer.
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Presentational; owns the column list; emits `view`, `edit`, `delete` (slug), `toggle-active` (builder), `create`; `v-model:current-page`. The page owns data and permissions.
- **State Owned**: Column list only.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---

### `<BuilderFormModal>`
- **Exact File Location**: `/features/admin/smart-builder/builders/components/BuilderFormModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Create / Edit Builder modal.
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Presentational; `v-model:name|slug|description|is-active`; emits `close`, `submit`, `clear-field`. Exposes `focus()` for the Name input; derives the live slug error locally.
- **State Owned**: Name input template ref only.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---

### `<BuilderViewModal>`
- **Exact File Location**: `/features/admin/smart-builder/builders/components/BuilderViewModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Builder Details modal (slug, status, description, timestamps, `<BuilderStepsAccordion>`).
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Presentational; emits `close`, `edit`, `delete` (slug).
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---

### `<BuilderDeleteModal>`
- **Exact File Location**: `/features/admin/smart-builder/builders/components/BuilderDeleteModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Soft-delete confirmation for a builder.
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Presentational; emits `close`, `confirm`; shows `delete-error`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---

### `builderForm.ts`
- **Exact File Location**: `/features/admin/smart-builder/builders/builderForm.ts`
- **Component Type**: Feature helper (TypeScript)
- **Scope**: Admin
- **Purpose**: `BuilderFieldErrors` type and `extractFieldErrors(err)`, which pulls the first message per field (`name`, `slug`, `description`, `is_active`) out of a DRF error payload.
- **Routes/Pages Used**: `/admin/smart-builder/builders` only.
- **Main Responsibilities**: Pure function.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builders page only).

---


### `<StepGroupFilterBar>`
- **Exact File Location**: `/features/admin/smart-builder/step-groups/components/StepGroupFilterBar.vue`
- **Component Type**: Feature component (toolbar)
- **Scope**: Admin
- **Purpose**: Step Groups list toolbar: title and count, Builder, Status and page-size selects.
- **Routes/Pages Used**: `/admin/smart-builder/step-groups` only.
- **Main Responsibilities**: Presentational; `v-model:builder-filter`, `v-model:status-filter`, `v-model:items-per-page`. The Builder select is shown only with `canViewBuilders`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Step Groups page only).

---

### `<StepGroupsTable>`
- **Exact File Location**: `/features/admin/smart-builder/step-groups/components/StepGroupsTable.vue`
- **Component Type**: Feature component (table)
- **Scope**: Admin
- **Purpose**: Step Groups table with builder filter links, active switch, row actions, empty state and pagination footer.
- **Routes/Pages Used**: `/admin/smart-builder/step-groups` only.
- **Main Responsibilities**: Presentational; emits `view`, `edit`, `delete`, `create`, `select-builder`, `toggle-active`; `v-model:current-page`. Builds its own columns from the `can*` props.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Step Groups page only).

---

### `<StepGroupFormModal>`
- **Exact File Location**: `/features/admin/smart-builder/step-groups/components/StepGroupFormModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Create / Edit Step Group modal (builder, name, display order, active status).
- **Routes/Pages Used**: `/admin/smart-builder/step-groups` only.
- **Main Responsibilities**: Presentational; every field is a `v-model` (`builder-id`, `name`, `display-order`, `is-active`); emits `close`, `submit`, `clear-field`. Exposes `builderSelectRef` / `nameInputRef` for page focus handling.
- **State Owned**: Template refs only.
- **Calls API**: No
- **Reusability Level**: Low (Step Groups page only).

---

### `<StepGroupViewModal>`
- **Exact File Location**: `/features/admin/smart-builder/step-groups/components/StepGroupViewModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Step Group details modal with the steps in the group and Delete/Edit shortcuts.
- **Routes/Pages Used**: `/admin/smart-builder/step-groups` only.
- **Main Responsibilities**: Presentational; emits `close`, `edit`, `delete`. The page loads the group and its steps.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Step Groups page only).

---

### `<StepGroupDeleteModal>`
- **Exact File Location**: `/features/admin/smart-builder/step-groups/components/StepGroupDeleteModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Delete confirmation for a step group (its steps become ungrouped).
- **Routes/Pages Used**: `/admin/smart-builder/step-groups` only.
- **Main Responsibilities**: Presentational; emits `close`, `confirm`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Step Groups page only).

---

### `stepGroupForm.ts` (helpers)
- **Exact File Location**: `/features/admin/smart-builder/step-groups/stepGroupForm.ts`
- **Purpose**: Pure helpers for the Step Groups page: URL query parsers (`parsePositiveInt`, `parsePositiveIntOrNull`, `parsePageSize`, `parseStatusFilter`), `extractFieldErrors`, `ALLOWED_PAGE_SIZES` and the `GroupFieldErrors` / `StepGroupStatusFilter` types.
- **Used By**: `/admin/smart-builder/step-groups` page and its components only.

---

### `<BuilderStepFilterBar>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepFilterBar.vue`
- **Component Type**: Feature component (filter bar)
- **Scope**: Admin
- **Purpose**: Builder context selector (paginated dropdown, or numeric Builder ID form without `view_builder`), status filter and page-size select.
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; emits `toggle`, `select`, `apply-manual`, `clear-manual`; `v-model:is-open`, `filter-text`, `manual-builder-id-input`, `status-filter`, `items-per-page`. Exposes `toolbarBuilderContainerRef`/`toolbarBuilderSearchRef` for the page's outside-click and focus handling.
- **State Owned**: Template refs only (the page owns the values).
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `<BuilderStepReorderNotices>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepReorderNotices.vue`
- **Component Type**: Feature component (notices)
- **Scope**: Admin
- **Purpose**: Reorder limitation notice and the unsaved display-order banner (Discard / Save Order).
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; emits `show-all-statuses`, `show-all-on-page`, `discard`, `save`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `<BuilderStepsTable>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepsTable.vue`
- **Component Type**: Feature component (table)
- **Scope**: Admin
- **Purpose**: Builder Steps table with reorder, name, builder, rule/status toggles, row actions, empty state and pagination footer.
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; emits `move-up/down`, `view`, `edit`, `delete`, `create`, `select-builder`, `toggle-required`, `toggle-active`; `v-model:current-page`. Row attrs/classes (drag and drop) are passed in as functions.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `<BuilderStepFormModal>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepFormModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Create / Edit Builder Step modal (builder picker, name, slug, group, description, quantities, flags).
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; every field is a `v-model`; emits `close`, `submit`, `toggle-builder-dropdown`, `select-builder`, `group-created`, `clear-error`. Exposes input/dropdown refs used by the page for focus and outside-click handling.
- **State Owned**: Template refs only.
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `<BuilderStepViewModal>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepViewModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Read-only Step Details modal with required toggle, categories panel and Edit/Delete shortcuts.
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; emits `close`, `toggle-required`, `edit`, `delete`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `<BuilderStepDeleteModal>`
- **Exact File Location**: `/features/admin/smart-builder/steps/components/BuilderStepDeleteModal.vue`
- **Component Type**: Feature component (modal)
- **Scope**: Admin
- **Purpose**: Soft-delete confirmation for a builder step.
- **Routes/Pages Used**: `/admin/smart-builder/steps` only.
- **Main Responsibilities**: Presentational; emits `close`, `confirm`.
- **State Owned**: None.
- **Calls API**: No
- **Reusability Level**: Low (Builder Steps page only).

---

### `useBuilderStepReorder` (composable)
- **Exact File Location**: `/features/admin/smart-builder/steps/composables/useBuilderStepReorder.ts`
- **Purpose**: Safe sibling reordering of Builder Steps: drag and drop, Up/Down moves, unsaved-change tracking, discard and save (`reorderBuilderStep`). Also exports `ALLOWED_PAGE_SIZES` and `StepStatusFilter`.
- **Used By**: `/admin/smart-builder/steps` only. Pure helpers for the form live in `/features/admin/smart-builder/steps/stepForm.ts`.

---

### `<NavigationTreeNode>`
- **Exact File Location**: `/components/admin/NavigationTreeNode.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Recursive hierarchical CMS navigation item row renderer supporting expand/collapse, target type/URL preview, visibility toggle, sibling-only drag-and-drop and up/down reordering, and permission-gated CRUD actions.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`).
- **Main Responsibilities**:
  - Render drag handle, expand/collapse chevron, item label, link-type pill (`Page` vs `External`), resolved target summary, `Hidden` and `New tab` badges, and child counts.
  - Provide permission-gated actions (`move-sibling`, `toggle-visibility`, `add-child`, `edit`, `delete`) with accessible `aria-label` and `title` attributes.
  - Handle sibling-only HTML5 drag-and-drop events via `draggedNavItem` / `dragOverNavItemId` injections.
  - Recursively render nested `children` branches.
- **What It Explicitly Does Not Own**: Flat-to-tree assembly, API requests, modal state, or permission checks (receives computed flags and emits events to parent page).
- **State Owned**: Computed target summary, sibling move eligibility, drag-hover highlight injection.
- **Calls API**: No.
- **Related Composables/Services**: `cn` utility (`/utils/index.ts`).
- **Responsive Responsibility**: Responsive depth indentation (`clamp(...)`), stacks action buttons cleanly on small screens.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Sibling-only drop guard (`source.parent === target.parent`) and reordering disablement when search filtering is active or reordering is in-flight.
- **Known Architectural Risks**: None.

---

### `<NavigationMenuFilterBar>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationMenuFilterBar.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Search box, status select and page-size select of the navigation menus list.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). `v-model`s: `search`, `status`, `itemsPerPage`.
- **What It Explicitly Does Not Own**: Filter state, debouncing, URL sync and the menus fetch (the page owns them).
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `<NavigationMenusTable>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationMenusTable.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Navigation menus table (name/key, status, item count, last updated, actions) with its pagination footer.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). Props: `menus`, `loading`, `selectedMenuId`, `canEdit`, `canDelete`, `totalCount`, `totalPages`, `itemsPerPage`; `v-model:currentPage`. Emits `select`, `edit`, `delete`.
- **What It Explicitly Does Not Own**: Fetching, filtering, slicing into pages and permission checks.
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `<NavigationItemsWorkspace>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationItemsWorkspace.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Items workspace of the selected menu: header with expand/collapse, reload, add root item and close, item filter and reorder notice, loading/error/empty states and the `NavigationTreeNode` tree.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). Props: selected menu, item count, parent ids, expanded ids, loading/error/reorder flags, visible tree, `pageLookup`, permission flags; `v-model:itemSearch`. Emits `expand-all`, `collapse-all`, `reload`, `retry`, `add-item`, `close`, `toggle-expand`, `edit`, `delete`, `toggle-visibility`, `move-sibling`, `reorder-drop`.
- **What It Explicitly Does Not Own**: Tree assembly, reordering, API requests and modal state (the page owns them).
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `<NavigationMenuFormModal>` and `<NavigationMenuDeleteModal>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationMenuFormModal.vue`, `/features/admin/cms/navigation/components/NavigationMenuDeleteModal.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Create/edit and delete-confirmation modals for a navigation menu (URL-driven by `useAdminModalState` in the page).
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). Form modal: `v-model:form`, props `isOpen`, `isEdit`, `isResolving`, `entity`, `isSubmitting`, `error`; emits `close`, `submit`, `name-input`, `key-input`. Delete modal: props `isOpen`, `menu`, `isDeleting`; emits `close`, `confirm`.
- **What It Explicitly Does Not Own**: Validation, key slugification, API requests and modal routing state.
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `<NavigationItemFormModal>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationItemFormModal.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Create/edit navigation item modal: label, cycle-safe parent select, link type switch, searchable CMS page picker with infinite scroll, external URL and visibility flags.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). `v-model:form`, `v-model:pagePickerOpen`, `v-model:pageSearch`; props for parent options, selected page summary and the page picker list state. Emits `close`, `submit`, `link-type-change`, `select-page`, `clear-page`, `ensure-pages`, `retry-pages`, `load-more-pages`.
- **What It Explicitly Does Not Own**: Page list fetching (see `useNavigationPageResolver`), validation and API requests.
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `<NavigationItemDeleteModal>`
- **Exact File Location**: `/features/admin/cms/navigation/components/NavigationItemDeleteModal.vue`
- **Component Type**: Admin feature component
- **Scope**: Admin
- **Purpose**: Delete-confirmation modal for a navigation item showing its resolved target and child count.
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`). Props `isOpen`, `item`, `pageLookup`, `isDeleting`; emits `close`, `confirm`.
- **What It Explicitly Does Not Own**: The delete request and permission checks.
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline section of the page.
- **Known Architectural Risks**: None.

---

### `useNavigationTree` and `useNavigationPageResolver` (composables)
- **Exact File Location**: `/features/admin/cms/navigation/composables/useNavigationTree.ts`, `/features/admin/cms/navigation/composables/useNavigationPageResolver.ts` (shared types in `/features/admin/cms/navigation/types.ts`)
- **Component Type**: Admin feature composables
- **Scope**: Admin
- **Purpose**: `useNavigationTree` derives the sorted flat item list, nested tree, search-filtered tree, parent ids, sibling lookup and cycle-safe parent options from the selected menu. `useNavigationPageResolver` owns the paginated CMS page picker and the cache that resolves page ids to title/slug (also exports `formatPageSlugPath`).
- **Routes/Pages Used**: Admin CMS Navigation Page (`/admin/cms/navigation/`) and the navigation components above.
- **What It Explicitly Does Not Own**: Menu/item fetching, permission checks, URL sync and modal state.
- **Calls API**: `useNavigationPageResolver` only (`getPagesList`, `getPageDetail`); `useNavigationTree` is pure.
- **Important Behavior to Preserve**: Items sort by `sort_order` then `id`; an item whose parent is missing is treated as a root; page lookups are batched 8 at a time.
- **Known Architectural Risks**: None.

---

### `<CmsPagesSummaryCards>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPagesSummaryCards.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Two stat cards (total and published CMS pages) for the CMS pages list.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Render the `totalCount` and `publishedCount` props in `UiCard` stat tiles.
- **What It Explicitly Does Not Own**: Counting or fetching.
- **State Owned**: None.
- **Calls API**: No.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Card wording and colour tokens.
- **Known Architectural Risks**: None.

---

### `<CmsPagesFilterBar>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPagesFilterBar.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Search input and status select (`all`, `active`, `archived`) for the CMS pages list.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Expose `v-model:search` and `v-model:status`.
- **What It Explicitly Does Not Own**: Debouncing, URL sync or fetching (the page watches the models).
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `UiSearchInput`.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Select option values and labels.
- **Known Architectural Risks**: None.

---

### `<CmsPagesTable>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPagesTable.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: CMS pages table with title/slug/preview link, template, status badge, last-updated cells, permission-gated row actions and pagination.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Render rows and emit `view`, `edit`, `compose`, `publish`, `unpublish`, `archive`, `restore` and `delete`; expose `v-model:current-page`.
- **What It Explicitly Does Not Own**: Confirmations, API calls, modal state and permission calculation (receives `canEdit` / `canDelete`).
- **State Owned**: Column definitions only.
- **Calls API**: No.
- **Related Composables/Services**: `helpers.ts` status and slug helpers, `UiTable`, `UiPagination`.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Which row actions show for draft, published and archived pages; button `title` texts.
- **Known Architectural Risks**: None.

---

### `<CmsPageCreateModal>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPageCreateModal.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Create-page modal with metadata fields (including a `seo_noindex` checkbox) and a visual content sections builder.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Edit the `form` prop in place, list the pending `sections`, emit `submit`, `close`, `add-section`, `edit-section`, `duplicate-section`, `remove-section` and `move-section`; expose `scrollToTop()` for validation errors.
- **What It Explicitly Does Not Own**: Validation, submission, section state (see `useCreatePageSections`).
- **State Owned**: Scroll container ref.
- **Calls API**: No.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Draft-only creation note; template seed ignored when sections exist.
- **Known Architectural Risks**: None.

---

### `<CmsPageEditModal>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPageEditModal.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Edit-page modal with metadata (including a `seo_noindex` checkbox), status/publish controls and the page's content sections list.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Edit the `form` prop in place; emit `submit`, `close`, `publish`, `unpublish`, `add-section`, `edit-section`, `duplicate-section`, `delete-section` and `move-section`.
- **What It Explicitly Does Not Own**: API calls, permission checks, section persistence (see `useCmsPageComposition`).
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `helpers.ts` status helpers.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Status badge colours and the Publish/Unpublish buttons shown per state.
- **Known Architectural Risks**: None.

---

### `<CmsPageViewModal>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPageViewModal.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Read-only page details modal with SEO metadata, section previews and publish/edit shortcuts.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Render page overview and a `<CmsSectionPreviewCard>` per section; emit `close`, `edit`, `publish`, `unpublish`.
- **What It Explicitly Does Not Own**: Loading the page or sorting sections.
- **State Owned**: None.
- **Calls API**: No.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Public-page link only for published pages with a slug.
- **Known Architectural Risks**: None.

---

### `<CmsSectionPreviewCard>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsSectionPreviewCard.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Admin preview of one saved page section (hero banner, rich text, product/brand collection, FAQ, image gallery, CTA, features, announcement marquee, JSON fallback).
- **Routes/Pages Used**: Admin CMS Pages view modal.
- **Main Responsibilities**: Render the numbered header, type badge, inactive badge and a per-type preview from props `sec` and `idx`.
- **What It Explicitly Does Not Own**: Sanitising storefront output (it renders admin-authored rich text with `v-html`, as before).
- **State Owned**: None.
- **Calls API**: No.
- **Related Composables/Services**: `helpers.ts` (`getSectionType`, `getSectionBlockValue`, `getSectionTypeLabel`).
- **Reusability Level**: Low
- **Important Behavior to Preserve**: Per-type markup and fallbacks.
- **Known Architectural Risks**: `v-html` of admin-authored content.

---

### `<CmsPageDeleteModal>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsPageDeleteModal.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: Delete confirmation modal for a CMS page.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Show title and slug path; emit `close` and `confirm`; disable actions while `isDeleting`.
- **What It Explicitly Does Not Own**: The delete call.
- **State Owned**: None.
- **Calls API**: No.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Wording and button states.
- **Known Architectural Risks**: None.

---

### `<CmsCompositionModal>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsCompositionModal.vue`
- **Component Type**: Domain / Feature component
- **Scope**: Admin
- **Purpose**: "Manage Sections" modal listing a page's sections with reorder, edit, duplicate and remove actions and a revision-conflict banner.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Render `sections` and `error` props; emit `close`, `refresh` (shown for 409 errors), `add-section`, `edit-section`, `duplicate-section`, `delete-section`, `move-section`.
- **What It Explicitly Does Not Own**: API calls (see `useCmsPageComposition`).
- **State Owned**: None.
- **Calls API**: No.
- **Reusability Level**: Low (page-specific)
- **Important Behavior to Preserve**: Refresh button only when the error contains `409`.
- **Known Architectural Risks**: None.

---

### `<CmsSectionFormModal>`, `<CmsCreateSectionModal>` & `<CmsSectionConfigFields>`
- **Exact File Location**: `/features/admin/cms/pages/components/CmsSectionFormModal.vue`, `CmsCreateSectionModal.vue`, `CmsSectionConfigFields.vue`
- **Component Type**: Domain / Feature components
- **Scope**: Admin
- **Purpose**: Add/edit modals for a saved page section (`CmsSectionFormModal`, with active toggle and submit state) and for a not-yet-saved section on page create (`CmsCreateSectionModal`), both built on one shared per-type field set (`CmsSectionConfigFields`).
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **Main Responsibilities**: Edit the `form` / `section` prop in place; emit `close`, `save`, `type-change`; the config fields expose `v-model:rich-text-content` and `v-model:rich-text-alignment` and take `section-type` and `value`.
- **What It Explicitly Does Not Own**: Saving, default values per type (`getDefaultValueForType`).
- **State Owned**: None.
- **Calls API**: No.
- **Reusability Level**: Medium (fields), Low (modals)
- **Important Behavior to Preserve**: Type change resets the section value to that type's defaults; the section type labels and field wording.
- **Known Architectural Risks**: Edits props' nested objects in place (as the page did with its local refs).

---

### `useCmsPageComposition` & `useCreatePageSections`
- **Exact File Location**: `/features/admin/cms/pages/composables/useCmsPageComposition.ts`, `/features/admin/cms/pages/composables/useCreatePageSections.ts`
- **Component Type**: Feature composables
- **Scope**: Admin
- **Purpose**: `useCmsPageComposition(selectedPage)` owns the saved-sections state and actions of a CMS page (open, add, edit, duplicate, delete, reorder, revision-conflict handling); `useCreatePageSections()` owns the in-memory section list used while creating a page.
- **Routes/Pages Used**: Admin CMS Pages (`/admin/cms/pages/`).
- **State Owned**: Composition sections, modal open flags, section form, rich-text values; pending create sections and the draft being edited.
- **Calls API**: `useCmsPageComposition` via `useCmsService` (section endpoints); `useCreatePageSections` no.
- **Related Composables/Services**: `helpers.ts` (`getSectionType`, `getSectionBlockValue`, `getDefaultValueForType`, status/slug helpers) and `types.ts` in the same feature folder.
- **Important Behavior to Preserve**: 409 conflict message and toast; section refetch after save.
- **Known Architectural Risks**: None.

---

### `<ProductDisclaimer>`
- **Exact File Location**: `/components/product/ProductDisclaimer.vue`
- **Purpose**: "Disclaimer" chip in the product page chip row (#707). It opens a "Product Disclaimer" modal (`UiAdminModal`) with four short points about stock, images, price changes and information accuracy. The text is a static constant in the component, the same for every product; there is no backend or per-product editing.
- **Routes/Pages Used**: `/product/[slug]`.
- **Calls API**: No.
- **Tests**: `/tests/product-disclaimer.test.ts`.

### `<ProductStickyBuyBar>`
- **Exact File Location**: `/components/product/ProductStickyBuyBar.vue`
- **Component Type**: Storefront / Commerce UI
- **Scope**: Storefront
- **Purpose**: Mobile-only bar (below `md`) pinned above `<BottomNav>` with the price and the buy button, so a shopper reading the description or specs does not scroll back up.
- **Routes/Pages Used**: `/product/{slug}/`.
- **Main Responsibilities**: Props `price`, `inCart` (label "Add More to Cart" instead of "Buy Now"), `outOfStock`, `upcoming`, `pricePlaceholder` and `visible`; emits `buy`. Out of stock and upcoming disable the button (labels "Out of Stock" / "Coming Soon", via `getProductAvailability`). When `pricePlaceholder` is set (the product page passes its `pricePlaceholderLabel`: "Price to be announced" for upcoming, "Price unavailable" for out of stock), it is rendered instead of the price — the price rule itself stays on the page.
- **What It Explicitly Does Not Own**: Cart logic and when to show: the page calls its own `addToCart` on `buy` and passes `visible` only while the in-page buy row is out of view (an `IntersectionObserver` on that row).
- **State Owned**: None (props only).
- **Calls API**: No
- **Reusability Level**: Low (product page).
- **Important Behavior to Preserve**: Hidden at `md` and up; sits at `bottom-[calc(3.5rem+safe-area)]`, above `<BottomNav>` (`h-14`); mirrors the in-page button's behavior exactly.
- **Known Architectural Risks**: None.

---

### `<ProductImageGallery>`
- **Exact File Location**: `/components/admin/ProductImageGallery.vue`
- **Component Type**: Domain / Feature component / Image Management
- **Scope**: Admin
- **Purpose**: Comprehensive product image gallery manager supporting drag-and-drop uploads, batch image processing, primary thumbnail selection, alt text editing, and image deletion.
- **Routes/Pages Used**: Admin Product Create/Edit forms (`/admin/products/`), Standalone Product Images Manager (`/admin/product-images/`).
- **Main Responsibilities**:
  - Render product image grid with primary feature thumbnail indicators.
  - Provide drag-and-drop image upload dropzone with progress indicator.
  - Support setting primary product image (`setPrimaryProductImage`).
  - Support editing image alt text and reordering gallery images.
  - Trigger image deletion with confirmation modal.
- **What It Explicitly Does Not Own**: Product record creation.
- **State Owned**: Upload progress state, active submodal state, staging image array.
- **Calls API**: Yes (`productService.uploadProductImage`, `productService.deleteProductImage`, `productService.setPrimaryProductImage`).
- **Related Composables/Services**: `useProductService`, `useAdminPermissions`, `useToast`.
- **Responsive Responsibility**: Responsive thumbnail grid (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6`), touch-friendly upload box.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Primary image indicator badge and drag-and-drop file upload handlers.
- **Known Architectural Risks**: File size is large (~1,560 lines) owing to inline upload dialogs and gallery drag-and-drop reordering logic.

---

### `<ProductImageCropModal>`
- **Exact File Location**: `/components/admin/ProductImageCropModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Interactive image crop and scale dialog allowing admins to crop non-square images to a 1:1 canvas before uploading or replacing product images.
- **Routes/Pages Used**: Admin Product Images Manager (`/admin/product-images/`), `<ProductImageGallery>`.
- **Main Responsibilities**:
  - Render source image preview with adjustable zoom scale and drag-to-reposition pan controls.
  - Execute offscreen canvas cropping and resizing via `cropAndResizeSquareImage`.
  - Submit cropped image file payload to backend product image API.
- **What It Explicitly Does Not Own**: Gallery list state.
- **State Owned**: `cropX`, `cropY`, `cropSize`, `zoomScale`, drag coordinates.
- **Calls API**: Yes (`productService.replaceProductImage`).
- **Related Composables/Services**: `cropAndResizeSquareImage`, `useProductService`, `useToast`.
- **Responsive Responsibility**: Centered modal canvas sizing with touch/mouse drag support.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Safe crop bounding box clamping and maximum output dimension capping (500x500px).
- **Known Architectural Risks**: None.

---

### `<ProductImageStatCards>`
- **Exact File Location**: `/features/admin/product-images/components/ProductImageStatCards.vue`
- **Component Type**: Admin summary cards (presentational)
- **Scope**: Admin
- **Purpose**: The four summary cards of the product images page: Total Products, Total Images, High Resolution and Non-Square Ratio. The last three are buttons that clear or toggle the image status filters.
- **Routes/Pages Used**: Admin Product Images Page (`/admin/product-images/`). Props: `summary`, `isHighResolutionFilter`, `isRatioMismatchFilter`. Emits `select-all`, `toggle-high-resolution` and `toggle-ratio-mismatch`.
- **What It Explicitly Does Not Own**: The summary request, the filter state and the permission check (the page owns them).
- **Calls API**: No.
- **Important Behavior to Preserve**: The markup, the `aria-pressed` states and the Enter/Space key handling are those of the former inline cards.
- **Known Architectural Risks**: None.

---

### `<ProductImageFilterBar>`, `<ProductImageProductFilter>` and `<ProductImageActiveFilters>`
- **Exact File Location**: `/features/admin/product-images/components/ProductImageFilterBar.vue`, `ProductImageProductFilter.vue`, `ProductImageActiveFilters.vue`
- **Component Type**: Admin filter bar, product multi-select dropdown and active-filter badges
- **Scope**: Admin
- **Purpose**: The filter row of the product images page (select-all checkbox, grid/list switch, product multi-select, High Resolution and Non-Square Ratio toggles, page size) and the "Filtered by" badge bar below it.
- **Routes/Pages Used**: Admin Product Images Page (`/admin/product-images/`). `ProductImageFilterBar` has `v-model`s `viewMode`, `selectedProductIds`, `isHighResolutionFilter`, `isRatioMismatchFilter`, `itemsPerPage`; props `isAllPageSelected`, `isSomePageSelected`, `getProductName`; emits `toggle-select-all` and `products-loaded`. `ProductImageProductFilter` has `v-model` (selected product ids), prop `getProductName`, emits `products-loaded`. `ProductImageActiveFilters` has props `selectedProductIds`, `isHighResolutionFilter`, `isRatioMismatchFilter`, `getProductName` and emits `remove-product`, `clear-high-resolution`, `clear-ratio-mismatch`, `clear-all`.
- **Main Responsibilities**: `ProductImageProductFilter` owns the product dropdown (infinite-scroll product search, outside click, Escape, focus return).
- **What It Explicitly Does Not Own**: Filter state, URL sync and the image fetch (the page owns them).
- **Calls API**: Yes (`getProductsList`, in `ProductImageProductFilter`, for the dropdown options).
- **Related Composables/Services**: `useProductImageProductNames` (page), `useInfinitePagination`.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline filter row and badge bar.
- **Known Architectural Risks**: None.

---

### `<ProductImageGrid>` and `<ProductImageTable>`
- **Exact File Location**: `/features/admin/product-images/components/ProductImageGrid.vue`, `/features/admin/product-images/components/ProductImageTable.vue`
- **Component Type**: Admin list views (presentational)
- **Scope**: Admin
- **Purpose**: The grid view (cards with a loading skeleton and an empty state) and the list view (`UiTable` with the select, image, product, alt text, resolution, size, order, default, created and action columns) of the product images page.
- **Routes/Pages Used**: Admin Product Images Page (`/admin/product-images/`). Shared props: `images`, `isFetching`, `hasActiveFilters`, `selectedImageIds`, `optimizingId`, `imageMetadataCache`; shared emits `toggle-selection`, `view-product`, `optimize`, `crop`. The grid also has `itemsPerPage` and emits `clear-filters`. The table also has `isAllPageSelected`, `isSomePageSelected`, `canReplaceProductImage`, `isReplacingImage`, `replacingImageId` and emits `toggle-select-all` and `replace`.
- **What It Explicitly Does Not Own**: Image fetching, selection state, optimise/replace/crop actions and the modals (the page and its composables own them).
- **Calls API**: No.
- **Related Composables/Services**: `/utils/productImage.ts` helpers.
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline grid and table, including the warning and action buttons for high-resolution and non-square images.
- **Known Architectural Risks**: None.

---

### `useProductImageMetadata`, `useProductImageSelection`, `useProductImageOptimize` and `useProductImageProductNames`
- **Exact File Location**: `/composables/useProductImageMetadata.ts`, `/composables/useProductImageSelection.ts`, `/composables/useProductImageOptimize.ts`, `/composables/useProductImageProductNames.ts`; pure helpers in `/utils/productImage.ts`
- **Component Type**: Page composables
- **Scope**: Admin
- **Purpose**: Logic of the product images page: the cached natural size and byte size per image URL; the checkbox selection and the high-resolution subset eligible for bulk optimise; single and bulk optimise; remembering the products seen by the product filter so selected ids show by name.
- **Routes/Pages Used**: Admin Product Images Page (`/admin/product-images/`).
- **Calls API**: `useProductImageOptimize` (`optimizeProductImage`, `bulkOptimizeProductImages`) and `useProductImageProductNames` (`getProductDetails`).
- **Known Architectural Risks**: None.

---

### `<ProductFormModal>`
- **Exact File Location**: `/features/admin/products/components/ProductFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin; also opened from the storefront category page by authorised staff
- **Purpose**: Modal dialog form for creating and editing catalog product records.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`), and the storefront category page (`/product-category/{slug}/`) in create mode for an Owner/Staff user with `product_api.add_product`, lazy-loaded via `defineAsyncComponent` so ordinary visitors never download it. Optional prop `initialCategories: Array<{ id, name }>` preselects categories when the create form opens (the category page passes its own category; names show without waiting for the category list); ignored in edit mode, and the admin page passes none.
- **Main Responsibilities**:
  - Encapsulate Product Create and Edit form UI, inputs, categories picker, a single-select nullable brand picker, Out of Stock and Upcoming toggles, and RichText editors (Short Description, Full Description, Specifications).
  - Manage form state initialization, pre-population, and field validation.
  - Formulate minimal PATCH update payloads by comparing modified fields against original values (`isHtmlEquivalent`), including `is_out_of_stock`, `is_upcoming` and `brand` (sent as explicit `null` when cleared, since PATCH only includes changed fields).
  - Hold structured attributes through `<ProductAttributesEditor>` and send `attribute_value_ids` (the full replacement set) on create when non-empty, and on edit only when the sorted id set changed.
  - Dispatch create (`productService.createProduct`) and update (`productService.updateProduct`) API mutations.
- **What It Explicitly Does Not Own**: URL query parameter resolution or active product resolution (handled by parent page's `useAdminModalState`).
- **State Owned**: Form field refs, field validation errors, original form values baseline, category and brand dropdown pagination state, submission loading state.
- **Calls API**: Yes (`productService.createProduct`, `productService.updateProduct`, `categoryService.getCategoriesList`, `brandService.getBrandsPaginatedList`).
- **Related Composables/Services**: `useProductService`, `useCategoryService`, `useAdminPermissions`, `useInfinitePagination`, `useToast`.
- **Responsive Responsibility**: Max-width desktop sizing (`max-w-xl` or `max-w-3xl`), scrollable modal body (`max-h-[70vh]`), responsive grid controls.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Strict PATCH delta submission logic and HTML entity / empty paragraph cleaning.
- **Known Architectural Risks**: None.

---

### `<ProductAttributesEditor>`
- **Exact File Location**: `/features/admin/products/components/ProductAttributesEditor.vue`
- **Component Type**: Form sub-component / Admin
- **Scope**: Admin
- **Purpose**: Edits a product's structured attributes inside `<ProductFormModal>`: add an attribute from a searchable picker, then pick or type its values (shown as removable chips).
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`, create and edit modals).
- **Props / Model**: `v-model: ProductAttribute[]` (same shape as product detail `attributes`), `disabled?`.
- **Main Responsibilities**:
  - Attribute picker and per-attribute value picker, both `useInfinitePagination` + `<UiInfiniteScroll>`, fetched only when opened (`autoFetch: false`), search debounced 300ms.
  - "Create attribute '…'" (`product_api.add_attribute`) and "Add '…'" value (`product_api.add_attributevalue`, get-or-create, so "16 gb" reuses "16GB").
- **What It Explicitly Does Not Own**: Saving the product (the parent derives `attribute_value_ids`); attribute/value rename or delete (the `/admin/attributes` page).
- **Calls API**: Yes (`useAttributeService`: list attributes/values, create attribute, get-or-create value).
- **Related Composables/Services**: `useAttributeService`, `useAdminPermissions`, `useInfinitePagination`.
- **Reusability Level**: Medium (product forms).
- **Important Behavior to Preserve**: Attributes left without a value are not saved (they contribute no ids).

---

### `<ProductFilterBar>`, `<ProductCategoryFilter>` and `<ProductBrandFilter>`
- **Exact File Location**: `/features/admin/products/components/ProductFilterBar.vue`, `/features/admin/products/components/ProductCategoryFilter.vue`, `/features/admin/products/components/ProductBrandFilter.vue`
- **Component Type**: Admin filter components (presentational)
- **Scope**: Admin
- **Purpose**: The products filter row (search, grid/list toggle, an Availability select (All / In stock / Out of stock / Upcoming), ZERO price and the other toggles, clear, items per page) with a `category-filter` slot and a `brand-filter` slot, and the two structurally-identical multi-select popovers (search, infinite list, outside-click and Escape dismissal, focus handling) that fill them. The Availability select is one choice over the page's three flags (`is_out_of_stock`, `is_in_stock`, `is_upcoming`); the page maps it with `availabilityFromFlags`/`flagsFromAvailability` (`/utils/productAvailabilityFilter.ts`), so the overview cards and the old URL parameters keep working, and a URL combining flags resolves to one option. Out of Stock and In Stock are opposite ends of the same backend `is_out_of_stock` flag; the parent page keeps them mutually exclusive.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`). `<ProductFilterBar>` takes `v-model:search`, `v-model:view-mode`, `v-model:is-zero`, `v-model:availability`, `v-model:items-per-page` and `hasActiveFilters`, and emits `clear`. `<ProductCategoryFilter>` takes `v-model:search`, `selectedCategoryIds`, `buttonLabel`, `categories`, `isLoading`, `hasMore`, `isFetchingNext`, `error`, emits `open`, `toggle`, `clear`, `load-more`, and exposes `close(restoreFocus?)`. `<ProductBrandFilter>` is the same contract with `selectedBrandIds`/`brands` in place of `selectedCategoryIds`/`categories`; selected brands are also shown as removable pills via `<AdminActiveFilters>` rendered by the page just below `<ProductFilterBar>` (Category keeps its own trigger-button badge only, no pills, per an explicit decision not to retrofit it). Each brand row also shows its `product_count` (falling back to the mock-only `productCount`) and the list carries one extra pseudo-row, sentinel id `"0"`, for "No brand" — toggled and stored in `selectedBrandIds` exactly like a real brand id, resolved to the label "No brand" by the page's `brandNameById` rather than a brand lookup.
- **What It Explicitly Does Not Own**: Fetching categories/brands, the button labels and URL sync (the page owns them).
- **Known Architectural Risks**: None.

---

### `<ProductGridCard>`, `<ProductRowActions>`, `<ProductNameCell>`, `<ProductCategoryCell>`, `<ProductPriceCell>` and `<ProductStockCell>`
- **Exact File Location**: `/features/admin/products/components/ProductGridCard.vue`, `ProductRowActions.vue`, `ProductNameCell.vue`, `ProductCategoryCell.vue`, `ProductPriceCell.vue`, `ProductStockCell.vue` (same folder)
- **Component Type**: Admin grid card, row actions and table cells (presentational)
- **Scope**: Admin
- **Purpose**: The grid-view product card, the storefront/view/edit/delete buttons shared by the card (`variant="card"`) and the list row (`variant="row"`), and the Product, Category, Price and Availability cells of the list table. `<ProductStockCell>` renders the three-state availability badge (`getAvailabilityStatus`: Upcoming / Out of Stock / In Stock), not a stock quantity — there is no numeric stock field. On the products list table it is the read-only fallback: product editors get `<ProductAvailabilityMenu>` in that cell instead.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`), and `<ProductStockCell>` is reused directly on `/admin/inventory/` (Out of Stock management list). Card and name cell take `product`, `imageUrl`, `canView` (card also `canEdit`, `canDelete`) and emit `image-error`, `view` (card also `edit`, `delete`); actions take `variant`, `storefrontUrl`, `canView`, `canEdit`, `canDelete`; the category cell takes `selectedCategoryIds` and emits `filter` with the category; the price and stock cells take `product`.
- **What It Explicitly Does Not Own**: Permission checks and the actions themselves (the page passes the `can*` flags and handles the emits).
- **Known Architectural Risks**: None.

---

### `<ProductAvailabilityMenu>`
- **Exact File Location**: `/features/admin/products/components/ProductAvailabilityMenu.vue`
- **Component Type**: Admin cell component (interactive status menu)
- **Scope**: Admin
- **Purpose**: The interactive availability status control for product rows and the product page: the three-state availability badge doubles as a menu trigger (badge + chevron) opening the three statuses — In Stock (`is_out_of_stock: false, is_upcoming: false`), Out of Stock (`is_out_of_stock: true, is_upcoming: false`), Upcoming (`is_upcoming: true, is_out_of_stock: false`). A status **setter**: exactly one state at a time (the both-flags combo stays reachable through the product form's independent toggles). Emits `change(flags)` with the exact pair to PATCH; a no-op selection emits nothing.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`) `#cell-stock` and the Storefront Product Page (`/product/{slug}/`) availability chip, in both places **only for product editors** — the admin page gates on `canEditProduct` (`product_api.change_product`), the storefront on its triple-gated `canEditProductFromStorefront` (authenticated + Owner/Staff + `product_api.change_product`/`canEditInModule`); everyone else gets the read-only badge/chip (Zero Exposure). Each consumer's `change*` handler also refuses without the permission, and the backend `PATCH` is the enforcement boundary. Props `product`, `toggling` (per-row busy state); emits `change`.
- **What It Explicitly Does Not Own**: The PATCH itself and success/error feedback (the consuming page owns them: `changeAvailability` on the products table mirrors `/admin/inventory/`'s optimistic toggle; the product page follows its inline-editing flow — minimal PATCH, shared toasts, response applied to the live product object).
- **State Owned**: Popover open state (closes on outside click, Escape and selection).
- **Calls API**: No
- **Known Architectural Risks**: None.

---

### `<ProductBrandMenu>`
- **Exact File Location**: `/features/admin/products/components/ProductBrandMenu.vue`
- **Component Type**: Storefront chip component (interactive searchable picker)
- **Scope**: Storefront (issue #659)
- **Purpose**: The interactive brand control for the Storefront Product Page's "Brand" chip — same trigger+popover shell as `ProductAvailabilityMenu.vue` (badge + chevron, closes on outside click/Escape/selection), but the option list is a searchable, paginated set rather than a fixed handful of statuses: it reuses the `useBrandService().getBrandsPaginatedList` + `useInfinitePagination<Brand>` + `UiInfiniteScroll` pattern already used by `ProductFormModal.vue`'s brand picker, with the same "No brand" row. Emits `change(brand)` with the full selected `Brand` (or `null`) rather than just an id — the write endpoint returns `brand` as a bare numeric id, not a nested object, so the caller needs the already-known name/slug from the list to update its local state correctly instead of trusting the PATCH response's shape.
- **Routes/Pages Used**: Storefront Product Page (`/product/{slug}/`) brand chip only, gated on the page's triple-gated `canEditProductFromStorefront` (authenticated + Owner/Staff + `product_api.change_product`/`canEditInModule`); everyone else gets the pre-existing read-only chip (Zero Exposure). The page's `changeBrand` handler also refuses without the permission, and the backend `PATCH` is the enforcement boundary. Props `product`, `toggling`; emits `change`.
- **What It Explicitly Does Not Own**: The PATCH itself and success/error feedback (the product page's `changeBrand` owns them — minimal `{ brand: id | null }` PATCH, shared toasts, optimistic `brandObj`/`brand` update from the chosen `Brand`). `ProductFormModal.vue` keeps its own separate, already-shipped brand picker markup rather than sharing this component — different trigger chrome (modal box vs. compact chip), left untouched to avoid risk to that existing admin flow.
- **State Owned**: Popover open/search state and its own brand pagination (independent of the admin form's).
- **Calls API**: Yes — read-only (`getBrandsPaginatedList`).
- **Known Architectural Risks**: None.

---

### `<ProductDeleteModal>`
- **Exact File Location**: `/features/admin/products/components/ProductDeleteModal.vue`
- **Component Type**: Admin confirmation modal (presentational)
- **Scope**: Admin
- **Purpose**: The "Confirm Product Deletion" dialog.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`). Props `isOpen`, `product`, `isResolving`, `isDeleting`; emits `close`, `confirm`.
- **What It Explicitly Does Not Own**: Deleting the product (the page's `executeDeleteProduct`).
- **Known Architectural Risks**: None.

---

### `productDisplay` helpers
- **Exact File Location**: `/features/admin/products/utils/productDisplay.ts`
- **Component Type**: Utility module
- **Scope**: Admin
- **Purpose**: Pure display helpers for admin product rows and cards: `getProductImageUrl` (with fallback), `getProductImageAlt`, `getCategoryName`, `getClickableCategories`, `isUncategorizedProduct`, `getProductPrice`, `getProductRating`, `getProductReviews`, `getAvailabilityStatus` (three-state label/class for `is_out_of_stock`/`is_upcoming`: Upcoming / Out of Stock / In Stock, no numeric stock) and `getStorefrontProductUrl`.
- **Routes/Pages Used**: Admin Products Page (`/admin/products/`), Admin Inventory Page (`/admin/inventory/`). Used by the product grid card, table cells, and the admin Out of Stock details.
- **What It Explicitly Does Not Own**: State; the broken-image map stays in the page.
- **Known Architectural Risks**: None.
- **Known Architectural Risks**: None.

---

### `<AttributeFilterBar>`
- **Exact File Location**: `/features/admin/attributes/components/AttributeFilterBar.vue`
- **Component Type**: Toolbar / Admin
- **Scope**: Admin
- **Purpose**: Attribute list toolbar: total count, search, storefront-filter select and page-size select.
- **Routes/Pages Used**: Admin Attributes Page (`/admin/attributes/`).
- **Props / Model**: `v-model:search-query`, `v-model:filterable-filter` (`all|yes|no`), `v-model:items-per-page`; props `totalCount`, `pageSizes`.
- **Main Responsibilities**: Renders the controls only.
- **What It Explicitly Does Not Own**: URL sync, debouncing and fetching (parent page).
- **Calls API**: No.
- **Reusability Level**: Low (attributes page only).
- **Important Behavior to Preserve**: Markup, wording and accessibility attributes are unchanged from the former inline page markup.
- **Known Architectural Risks**: None.

---

### `<AttributeTable>`
- **Exact File Location**: `/features/admin/attributes/components/AttributeTable.vue`
- **Component Type**: Table / Admin
- **Scope**: Admin
- **Purpose**: Attributes table with name, group, value count, storefront-filter switch, order and row actions, empty state and pagination footer.
- **Routes/Pages Used**: Admin Attributes Page (`/admin/attributes/`).
- **Props / Model**: `v-model:current-page`; props `attributes`, `isLoading`, `togglingId`, `totalPages`, `totalCount`, `itemsPerPage`, `canView`, `canCreate`, `canEdit`, `canDelete`; emits `view`, `edit`, `delete` (id), `create`, `toggle-filterable` (attribute).
- **Main Responsibilities**: Builds the permission-dependent columns and renders cells.
- **What It Explicitly Does Not Own**: Fetching, modal routing and the filterable toggle request (parent page).
- **Calls API**: No.
- **Reusability Level**: Low (attributes page only).
- **Important Behavior to Preserve**: Markup, wording and accessibility attributes are unchanged from the former inline page markup.
- **Known Architectural Risks**: None.

---

### `<AttributeFormModal>`
- **Exact File Location**: `/features/admin/attributes/components/AttributeFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Create / edit attribute modal.
- **Routes/Pages Used**: Admin Attributes Page (`/admin/attributes/`).
- **Props / Model**: `isOpen`, `isCreate`, `isEdit`, `isResolving`, `attribute`; emits `close`, `saved`.
- **Main Responsibilities**: Owns form state, field validation, minimal PATCH payload and the create/update requests; focuses the name field on open.
- **What It Explicitly Does Not Own**: Modal URL state and refreshing the list (parent page, on `saved`).
- **Calls API**: Yes (`useAttributeService`: create/update attribute).
- **Reusability Level**: Low (attributes page only).
- **Important Behavior to Preserve**: Markup, wording and accessibility attributes are unchanged from the former inline page markup.
- **Known Architectural Risks**: None.

---

### `<AttributeViewModal>`
- **Exact File Location**: `/features/admin/attributes/components/AttributeViewModal.vue`
- **Component Type**: Detail Modal / Admin
- **Scope**: Admin
- **Purpose**: View attribute modal with the values panel (add, search, rename, delete values with infinite scroll).
- **Routes/Pages Used**: Admin Attributes Page (`/admin/attributes/`).
- **Props / Model**: `isOpen`, `attribute`, `isResolving`, `canEdit`; emits `close`, `edit` (id), `values-changed`.
- **Main Responsibilities**: Header, values panel template and edit/close footer; calls `useAttributeValues`.
- **What It Explicitly Does Not Own**: Refreshing the attribute list (parent reacts to `values-changed`).
- **Calls API**: Yes (through `useAttributeValues`).
- **Reusability Level**: Low (attributes page only).
- **Important Behavior to Preserve**: Markup, wording and accessibility attributes are unchanged from the former inline page markup.
- **Known Architectural Risks**: None.

---

### `<AttributeDeleteModal>`
- **Exact File Location**: `/features/admin/attributes/components/AttributeDeleteModal.vue`
- **Component Type**: Confirmation Modal / Admin
- **Scope**: Admin
- **Purpose**: Delete attribute confirmation with backend error display.
- **Routes/Pages Used**: Admin Attributes Page (`/admin/attributes/`).
- **Props / Model**: `isOpen`, `attribute`, `isResolving`, `isDeleting`, `error`; emits `close`, `confirm`.
- **Main Responsibilities**: Renders the confirmation only.
- **What It Explicitly Does Not Own**: The delete request and permission check (parent page).
- **Calls API**: No.
- **Reusability Level**: Low (attributes page only).
- **Important Behavior to Preserve**: Markup, wording and accessibility attributes are unchanged from the former inline page markup.
- **Known Architectural Risks**: None.

---

### `useAttributeValues`
- **Exact File Location**: `/features/admin/attributes/composables/useAttributeValues.ts`
- **Component Type**: Composable / Admin
- **Scope**: Admin
- **Purpose**: State and actions for the attribute values panel: paginated list, add (get-or-create), rename and delete.
- **Routes/Pages Used**: Admin Attributes Page, through `<AttributeViewModal>`.
- **Props / Model**: `useAttributeValues(viewAttributeId: Ref<number | null>, onChanged)`; also exports `PERM_VIEW_VALUES`.
- **Main Responsibilities**: Value permissions, `useInfinitePagination` list (20 per page, fetched only while an attribute is open), panel reset when the attribute changes.
- **What It Explicitly Does Not Own**: Modal open state and the attribute list (`onChanged` is called after add/delete).
- **Calls API**: Yes (`useAttributeService`: value list, get-or-create, update, delete).
- **Related Composables/Services**: `useAttributeService`, `useAdminPermissions`, `useInfinitePagination`, `useToast`.
- **Reusability Level**: Low.
- **Important Behavior to Preserve**: A value used by active products cannot be deleted (backend error is shown).
- **Known Architectural Risks**: None.

---

### `<BannerFormModal>`
- **Exact File Location**: `/features/admin/banners/components/BannerFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Modal dialog form for creating and editing storefront promotional banner records.
- **Routes/Pages Used**: Admin Banners Page (`/admin/banners/`).
- **Main Responsibilities**:
  - Render form fields for banner zone placement selection, display order, active toggle, headline title, promo description, CTA label, CTA action link, desktop & mobile image drag-and-drop dropzones with live preview/replacement, and scheduling date window.
  - Handle client-side field validation (required placement, required desktop image for new banners, non-negative order integer, schedule end date after start date).
  - Dispatch create (`bannerService.createBanner`) and update (`bannerService.updateBanner`) API mutations with multipart `FormData` (when uploading or replacing image assets) or JSON payload (when retaining existing image URLs).
  - Manage object URL lifecycle cleanup on unmount or file replacement to prevent memory leaks.
- **What It Explicitly Does Not Own**: Banner list table, placement zone manager, drag-and-drop display order reordering, or URL modal query parameter resolution (managed by parent page's `useAdminModalState`).
- **State Owned**: Form payload ref, file upload refs & preview URLs, drag-over states, field validation errors, submission loading state.
- **Calls API**: Yes (`bannerService.createBanner`, `bannerService.updateBanner`).
- **Related Composables/Services**: `useBannerService`, `useAdminPermissions`, `useToast`.
- **Responsive Responsibility**: Max-width desktop modal sizing (`max-w-3xl`), scrollable form body (`max-h-[60vh]`), responsive 2-column image dropzones (`grid-cols-1 md:grid-cols-2`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Object URL memory cleanup on unmount and image drag-and-drop file replacement behavior.
- **Known Architectural Risks**: None.

---

### `<BrandStatCards>`
- **Exact File Location**: `/features/admin/brands/components/BrandStatCards.vue`
- **Component Type**: Admin summary cards (presentational)
- **Scope**: Admin
- **Purpose**: The three summary cards at the top of the brands page (total, active and inactive brands). The page feeds it from `GET /api/v1/brands/summary/` (real totals), not from the loaded rows. Also shows "With Products" and "Without Products" (`withProducts` / `withoutProducts` props, `—` until the backend sends them).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Props: `total`, `active`, `inactive`.
- **What It Explicitly Does Not Own**: Computing the counts; the page derives them from the active view.
- **Important Behavior to Preserve**: The markup is that of the former inline cards.
- **Known Architectural Risks**: None.

---

### `<BrandFilterBar>`
- **Exact File Location**: `/features/admin/brands/components/BrandFilterBar.vue`
- **Component Type**: Admin filter row (presentational)
- **Scope**: Admin
- **Purpose**: Search box, grid/list view toggle, status select and, in list view, the items-per-page select. Has a "No products" toggle (`v-model:no-product-filter`) that the page sends as `no_product=true` and keeps in the URL as `?no_product=true`, and a Sort select (`v-model:sort-order`: Display order, Alphanumeric (A-Z), Products count (most first)) kept in the URL as `?ordering=` (absent for the default).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). `v-model:search-query`, `v-model:view-mode`, `v-model:status-filter`, `v-model:items-per-page`.
- **What It Explicitly Does Not Own**: URL query sync and refetching; the page watches the models.
- **Important Behavior to Preserve**: The page-size select is shown in list view only.
- **Known Architectural Risks**: None.

---

### `<BrandGridCard>`
- **Exact File Location**: `/features/admin/brands/components/BrandGridCard.vue`
- **Component Type**: Admin grid card (presentational)
- **Scope**: Admin
- **Purpose**: One brand card of the grid view: logo, status pill, name, slug, description, item count, order and view/edit/delete buttons. Has the same activate/deactivate toggle (`toggle-active` event); an inactive brand is not draggable. Shows the same "View on Storefront" link (from `getStorefrontBrandUrl`, hidden for an inactive brand).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Props: `brand`, `isDragged`, `isDragOver`, `reorderable` (drag-and-drop is on: Display order sort and edit permission); emits `view`, `edit`, `delete` with the brand id. Drag listeners passed by the page fall through to the root.
- **What It Explicitly Does Not Own**: Drag-and-drop state and reordering (see `useBrandReorder`).
- **Important Behavior to Preserve**: The root is `draggable` and the drag classes follow `isDragged` / `isDragOver`.
- **Known Architectural Risks**: None.

---

### `<BrandNameCell>`
- **Exact File Location**: `/features/admin/brands/components/BrandNameCell.vue`
- **Component Type**: Admin table cell (presentational)
- **Scope**: Admin
- **Purpose**: The Brand column cell of the list table: grip handle, logo, name and one-line description.
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Prop: `brand`.
- **What It Explicitly Does Not Own**: Row drag behaviour (row attrs come from `useBrandReorder`).
- **Important Behavior to Preserve**: Fallback logo URL and `group-hover` classes depend on the table row being `group`.
- **Known Architectural Risks**: None.

---

### `<BrandStatusCell>`
- **Exact File Location**: `/features/admin/brands/components/BrandStatusCell.vue`
- **Component Type**: Admin table cell (presentational)
- **Scope**: Admin
- **Purpose**: The Status column cell of the list table: coloured dot plus Active/Inactive label (`is_active !== false` is active).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Prop: `brand`.
- **What It Explicitly Does Not Own**: Changing the status.
- **Important Behavior to Preserve**: A missing `is_active` counts as active.
- **Known Architectural Risks**: None.

---

### `<BrandRowActions>`
- **Exact File Location**: `/features/admin/brands/components/BrandRowActions.vue`
- **Component Type**: Admin table row actions (presentational)
- **Scope**: Admin
- **Purpose**: View, edit and delete icon buttons of a list table row. Shows an activate/deactivate toggle (`isActive` prop, `toggle-active` event) for users who can edit. Shows a "View on Storefront" link (`storefrontUrl` prop, hidden when `null`, opens a new tab).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Emits `view`, `edit`, `delete` (no payload; the page binds the row).
- **What It Explicitly Does Not Own**: Opening the modals; the page calls `modalState`.
- **Important Behavior to Preserve**: Button titles and aria labels.
- **Known Architectural Risks**: None.

---

### `<BrandFormModal>`
- **Exact File Location**: `/features/admin/brands/components/BrandFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: The create and edit brand modal (one component, `mode` of `create` or `edit`): name, slug (editable with auto-slug when creating, read-only when editing), logo dropzone with preview, description and display order.
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Props: `isOpen`, `mode`, `formError`, `isSubmitPending`, `selectedLogoFile`, `logoPreviewUrl`; `v-model:form` (`BrandFormPayload`), `v-model:is-logo-drag-active`; emits `close`, `submit`, `logo-select`, `logo-drop`, `logo-remove`.
- **What It Explicitly Does Not Own**: Validation, the create/update API calls and logo state; the page and `useBrandLogoUpload` own them.
- **Important Behavior to Preserve**: Focuses the name input when the modal opens; the slug follows the name only in create mode; the submit label and header differ per mode.
- **Known Architectural Risks**: None.

---

### `<BrandViewModal>`
- **Exact File Location**: `/features/admin/brands/components/BrandViewModal.vue`
- **Component Type**: Admin Modal (presentational)
- **Scope**: Admin
- **Purpose**: Read-only brand details modal (logo, name, slug, status, description, id, mapped products and display order).
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Props: `isOpen`, `brand`; emits `close`. Renders only while a brand is resolved.
- **What It Explicitly Does Not Own**: Resolving the brand by id (`useAdminModalState` in the page).
- **Important Behavior to Preserve**: Open only when `isOpen` and a brand is present.
- **Known Architectural Risks**: None.

---

### `<BrandDeleteModal>`
- **Exact File Location**: `/features/admin/brands/components/BrandDeleteModal.vue`
- **Component Type**: Admin Modal (presentational)
- **Scope**: Admin
- **Purpose**: Delete-brand confirmation modal.
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`). Props: `isOpen`, `brand`, `isSubmitPending`; emits `close`, `confirm`.
- **What It Explicitly Does Not Own**: The delete call and list refresh; the page owns them.
- **Important Behavior to Preserve**: Both buttons are disabled while submitting; the spinner shows on Delete.
- **Known Architectural Risks**: None.

---

### `useBrandLogoUpload` and `useBrandReorder` (composables)
- **Exact File Location**: `/features/admin/brands/composables/useBrandLogoUpload.ts`, `/features/admin/brands/composables/useBrandReorder.ts`
- **Component Type**: Admin composables
- **Scope**: Admin
- **Purpose**: `useBrandLogoUpload(formError)` holds the brand form's logo file, preview URL (blob or saved URL) and dropzone state, validates type (image) and size (5 MB) and writes messages to `formError`. `useBrandReorder({ brandService, viewMode, gridBrands, brandsList, isLoading, refreshActiveView, canEdit, canReorder })` (`canReorder`: re-ordering is off unless the sort is Display order) owns the drag state, the grid/list drag handlers, the optimistic display-order permutation, persistence through one `reorderBrands` call, and the table row class/attrs helpers.
- **Routes/Pages Used**: Admin Brands Page (`/admin/brands/`).
- **Calls API**: `useBrandReorder` through the page's `brandService` (`reorderBrands`, `POST /api/v1/brands/reorder/`); `useBrandLogoUpload` does not.
- **Important Behavior to Preserve**: A failed reorder save refreshes the active view; the page's service instance is passed in so its error state is kept.
- **Known Architectural Risks**: None.

---

### `<CategoryFormModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Modal dialog form for creating and editing catalog category records.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`).
- **Main Responsibilities**:
  - Render form fields for classification name, slug code, parent category picker (`<CategoryParentPicker>`), order priority index, visual symbol icon emoji, image URL, short description title, short description text, and operational memo rich text editor.
  - Create mode: the slug is a read-only preview from `previewCategorySlug(name)` and is not sent; the backend generates it and adds a number if taken, and the success toast shows the saved slug. Edit mode: editable slug, required.
  - Formulate minimal PATCH update payloads by comparing modified fields against original baseline values.
  - Dispatch create (`categoryService.createCategory`) and update (`categoryService.updateCategory`) API mutations.
- **What It Explicitly Does Not Own**: Category list table, category tree hierarchy view, bulk CSV import modal, featured categories icon manager, or URL modal query parameter resolution (managed by parent page's `useAdminModalState`).
- **State Owned**: Form payload ref, original details baseline ref, validation error state, submit pending loading state.
- **Calls API**: Yes (`categoryService.createCategory`, `categoryService.updateCategory`).
- **Related Composables/Services**: `useCategoryService`, `useToast`, `UiRichTextEditor`.
- **Responsive Responsibility**: Max-width desktop modal sizing (`max-w-xl`), scrollable form body (`max-h-[60vh]`), responsive grid inputs.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Minimal PATCH delta submission for edit updates; create never sends a slug (the backend owns slug generation and uniqueness). The category detail response has no parent, so edit mode loads the current parent from `categoryService.getCategoryPath` (second-last path item) and sets it on both the form and the baseline, so an untouched picker sends no `parent`.
- **Known Architectural Risks**: None.

---

### `<CategoryParentPicker>`
- **Exact File Location**: `/features/admin/categories/components/CategoryParentPicker.vue`
- **Component Type**: Form control / Searchable dropdown
- **Scope**: Admin
- **Purpose**: Choose a category's parent from every category, not only root categories.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`) via `<CategoryFormModal>`.
- **Main Responsibilities**:
  - `v-model` of the parent id (`''` = top-level); "None (top-level category)" is always the first option.
  - Search through `GET /api/v1/categories/?search=` (debounced by `useInfinitePagination`), 10 per page, loading more on scroll via `<UiInfiniteScroll>`; each option shows its slug, since nested categories often share a name.
  - `excludeId` hides the category being edited; `loading` disables the control while the current parent is looked up.
  - Shows the selected parent's name, fetching it with `getCategoryDetails` when it is not in the loaded page.
  - Esc and outside click close the list; Esc does not reach the modal while the list is open.
- **What It Explicitly Does Not Own**: Loop prevention (the backend rejects a parent that is a descendant), saving.
- **State Owned**: Open state, search query, paginated options, selected label.
- **Calls API**: Yes (`categoryService.getCategoriesList`, `categoryService.getCategoryDetails`).
- **Related Composables/Services**: `useCategoryService`, `useInfinitePagination`, `@vueuse/core` `onClickOutside`.
- **Responsive Responsibility**: Full-width trigger; list capped at `max-h-60` with its own scroll.
- **Reusability Level**: Medium (category-specific).
- **Important Behavior to Preserve**: Searches all levels, not only roots.
- **Known Architectural Risks**: None.

---

### `<CategoryFeaturedIconModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryFeaturedIconModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Modal dialog form for uploading, replacing, validating, and deleting category featured icon assets.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`).
- **Main Responsibilities**:
  - Render category summary header, current custom featured icon status card with deletion action, new icon file preview card, drag-and-drop file upload dropzone, and validation error banner.
  - Handle client-side file validation (PNG, WebP, SVG format validation, max 100KB file size limit, required 64x64px square dimensions for PNG/WebP via `validateFeaturedCategoryIcon`).
  - Manage image object URL lifecycle cleanup (`URL.revokeObjectURL`) on unmount or file selection changes.
  - Handle icon upload mutation (`categoryService.uploadFeaturedCategoryIcon`) and icon deletion mutation (`categoryService.deleteFeaturedCategoryIcon`) with deletion confirmation dialog (`isDeleteIconConfirmOpen`).
  - Prevent deletion if the category is currently marked as featured.
- **What It Explicitly Does Not Own**: Category list table, category tree hierarchy view, featured category reordering (handled by `/admin/categories/featured/`), or feature/unfeature toggle operations.
- **State Owned**: File selection refs, image preview object URL ref, validation error state, drag-and-drop active state, upload loading state, deletion loading state, delete confirmation modal state.
- **Calls API**: Yes (`categoryService.uploadFeaturedCategoryIcon`, `categoryService.deleteFeaturedCategoryIcon`).
- **Related Composables/Services**: `useCategoryService`, `validateFeaturedCategoryIcon`, `useToast`, `UiAdminModal`, `Button`.
- **Responsive Responsibility**: Max-width desktop modal sizing (`max-w-lg`), scrollable modal body.
- **Reusability Level**: High
- **Important Behavior to Preserve**: 64x64px square validation, object URL disposal, drag-and-drop file dropzone behavior, and blocking icon deletion while category is featured.
- **Known Architectural Risks**: None.

---

### `<CategoryViewModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryViewModal.vue`
- **Component Type**: Presentation component / Admin Modal
- **Scope**: Admin
- **Purpose**: Read-only modal dialog for inspecting taxonomy category node properties, metadata, and relationships.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`).
- **Main Responsibilities**:
  - Render read-only category taxonomy properties: name, slug, icon/image, parent category resolution, short description title, short description, HTML full description, UUID identifier, display order priority, sub-category count, and nested identifiers.
  - Render internal modal loading/resolving overlay indicator when category details are resolving (`isResolving`).
  - Handle backdrop click, close button click, and "Acknowledge & Close" action button click emitting `@close`.
- **What It Explicitly Does Not Own**: Category details API fetching, state resolution, route modal sync, or category dataset management.
- **State Owned**: Presentation-only state (parent category name lookup from passed category list).
- **Calls API**: No.
- **Related Composables/Services**: None (pure presentation modal component).
- **Responsive Responsibility**: Max-width desktop modal sizing (`max-w-lg`), scrollable body (`max-h-[60vh]`).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Strict read-only presentation, html description rendering (`v-html`), line-break pre-wrap styling, parent category lookup resolution, and resolving overlay presentation.
- **Known Architectural Risks**: None.

---

### `<CategoryBulkImportModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryBulkImportModal.vue`
- **Component Type**: Admin Modal (UI state, no API calls of its own)
- **Scope**: Admin
- **Purpose**: Bulk category import: choose a file type (CSV, JSON, XLSX) and a file (browse or drag and drop), then submit.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). Props: `isOpen`, `importFile(format, file)`; emits `close` and `imported`.
- **Main Responsibilities**: Check the file extension against the chosen type, show the file name and size, show the loading, success-count and per-row error panels, close itself 1.5 seconds after a clean import, and reset when reopened.
- **What It Explicitly Does Not Own**: The upload call (the page passes `importFile`, built on its own `useCategoryService`, so the page's loading and error state behave as before) and refreshing the category list (the page does it on `imported`).
- **State Owned**: Format, selected file, drag state, loading, success count, error list.
- **Calls API**: Indirectly, through the page's `importFile`.
- **Important Behavior to Preserve**: The markup and messages are those of the former inline modal.
- **Known Architectural Risks**: None.

---

### `<CategoryFilterBar>`
- **Exact File Location**: `/features/admin/categories/components/CategoryFilterBar.vue`
- **Component Type**: Admin filter bar
- **Scope**: Admin
- **Purpose**: The filter row of the categories page: search, grid/list/tree switch, Only Parents and Only Menus, the Level and Menu dropdowns, ordering, page size, the "No ..." relationship toggles, refresh and clear.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). `v-model`s: `search`, `viewMode`, `onlyParents`, `onlyMenus`, `parent`, `menu`, `ordering`, `itemsPerPage`, `noSubcategory`, `noProduct`, `noBlogPost`, `noSupplier`. Props: `categories`, `hasActiveFilters`. Emits `refresh` and `clear`. Exposes `parentItems`.
- **Main Responsibilities**: Load the Level and Menu dropdown options (infinite scroll), open and close the two dropdowns (outside click, Escape, focus return) and label the selected option.
- **What It Explicitly Does Not Own**: Filter state, URL sync and the category fetch (the page owns them).
- **Calls API**: Yes (`getCategoriesList` for the dropdown options).
- **Important Behavior to Preserve**: The markup and behaviour are those of the former inline filter row. The page reads `parentItems` to show a parent's name.
- **Known Architectural Risks**: None.

---

### `<CategoryDeleteModal>` and `<CategoryUnfeatureModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryDeleteModal.vue`, `/features/admin/categories/components/CategoryUnfeatureModal.vue`
- **Component Type**: Admin confirmation modals (presentational, no API calls)
- **Scope**: Admin
- **Purpose**: Ask the admin to confirm deleting a category, or removing it from the featured list.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`) and Admin Featured Categories Page (`/admin/categories/featured/`, unfeature only). Delete props: `isOpen`, `category`, `isResolving`, `isDeleting`, `blockers?` (every reason the backend says the category cannot be deleted; when not empty they are listed and Delete is disabled), `isChecking?` (the dry run is loading; Delete is disabled). Unfeature props: `isOpen`, `category` (anything with a `name`), `isProcessing`. Both emit `close` and `confirm`.
- **Main Responsibilities**: Show the message, the resolving state (delete) and the busy state, and disable the buttons while busy.
- **What It Explicitly Does Not Own**: The delete and unfeature calls, the open/closed state and the URL modal state; the page keeps them.
- **Important Behavior to Preserve**: The markup and messages are those of the former inline modals. The page fills `blockers` from a dry run (`bulkDeleteCategories([id], true)`) when the modal opens, and from the refused delete's error as a fallback; if the dry run cannot be loaded the modal behaves as before and the backend still enforces the rule.
- **Known Architectural Risks**: None.

---

### `<CategoryStatCards>`
- **Exact File Location**: `/features/admin/categories/components/CategoryStatCards.vue`
- **Component Type**: Admin summary cards (presentational)
- **Scope**: Admin
- **Purpose**: The five summary cards at the top of the categories page (total, main, sub, menu and sub-menu categories).
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). Prop: `summary`.
- **What It Explicitly Does Not Own**: Fetching the summary; the page does it.
- **Important Behavior to Preserve**: The markup is that of the former inline cards; the menu and sub-menu counts fall back to 0.
- **Known Architectural Risks**: None.

---

### `<CategoryBulkActionBar>`
- **Exact File Location**: `/features/admin/categories/components/CategoryBulkActionBar.vue`
- **Component Type**: Admin bulk action bar (presentational)
- **Scope**: Admin
- **Purpose**: Shows how many categories are selected with "Mark as Menu", "Remove from Menu", "Delete" (only when `canDelete`) and clear-selection buttons.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`), grid view (`variant="card"`, default), the list view table header (`variant="bar"`) and `<CategoryDrillDown>`. Props: `selectedCount`, `isUpdating`, `variant`, `canDelete` (default `false`; the page passes `canDeleteCategory`). Emits `bulk-menu-update` (boolean), `bulk-delete` and `clear`.
- **What It Explicitly Does Not Own**: The selection state, the bulk update call and the delete flow (see `<CategoryBulkDeleteModal>`).
- **Known Architectural Risks**: None.

---

### `<CategoryBulkDeleteModal>`
- **Exact File Location**: `/features/admin/categories/components/CategoryBulkDeleteModal.vue`
- **Component Type**: Admin confirmation modal (presentational)
- **Scope**: Admin
- **Purpose**: Previews a bulk category delete before anything is deleted: how many of the selected categories can be deleted, the names that will be, and for each one that cannot, every blocking reason (featured, subcategories, products, blog posts, suppliers, System Builder steps). The confirm button reads "Delete N categories" and is disabled while previewing or when none can be deleted.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`), opened by the bulk bar's Delete button. Props: `isOpen`, `selectedCount`, `isPreviewing`, `isDeleting`, `preview` (`BulkDeleteResult | null`, the backend's dry run), `errorMessage?`. Emits `close`, `confirm`.
- **What It Explicitly Does Not Own**: The delete rule (the backend owns it and answers the dry run), the API calls, the selection and the refresh after deleting; the page does those. It does not delete anything itself.
- **Known Architectural Risks**: None.

---

### `<OrderBulkStatusBar>`
- **Exact File Location**: `/components/admin/orders/OrderBulkStatusBar.vue`
- **Component Type**: Admin bulk action bar (presentational)
- **Scope**: Admin
- **Purpose**: Shown above the Admin Orders table (List view, via `<UiTable>`'s `#header` slot) once 1+ rows are selected: selected count, a "Change status to…" `<AdminFilterSelect>` populated with only the target statuses every selected order can jointly reach, an Apply button, and clear-selection. Shows "No common next status for this selection" instead of the select when the intersection is empty (e.g. a mixed selection including a terminal `CANCELLED`/`RETURNED` order).
- **Routes/Pages Used**: Admin Orders Page (`/admin/orders/`), table view only. Props: `selectedCount`, `targetOptions: OrderStatusOption[]`, `isApplying`, `blockedReason?` (why Apply is unavailable: more than 25 orders, or point-of-sale orders that need a payment method to confirm; shown as a note and disables Apply). `v-model:target` (chosen status value). Emits `apply`, `clear`.
- **What It Explicitly Does Not Own**: The selection state, computing which statuses are reachable (the page does, via `resolveOrderStatusPath` per selected order — see utility-inventory.md), and the actual status-update calls.
- **Known Architectural Risks**: None.

---

### `<OrderBulkStatusConfirmModal>`
- **Exact File Location**: `/components/admin/orders/OrderBulkStatusConfirmModal.vue`
- **Component Type**: Admin confirmation / progress / results modal (presentational)
- **Scope**: Admin
- **Purpose**: The three phases of the Admin Orders bulk status action: `confirm` (target status, selected count, and a warning that orders not already one step away are walked through up to `maxSteps` intermediate statuses each, since the backend has no bulk or skip-ahead endpoint — issue #569/#820), `processing` (a step `completed`/`total` progress bar; backdrop/Escape disabled so the run can't be hidden mid-flight), and `done` (succeeded count plus a scrollable list of any per-order failures with their reasons).
- **Routes/Pages Used**: Admin Orders Page (`/admin/orders/`). Props: `isOpen`, `phase: 'confirm' | 'processing' | 'done'`, `targetLabel`, `selectedCount`, `maxSteps`, `progress: { completed, total }`, `results: { succeeded, failed: Array<{ orderNumber, error }>, notProcessed } | null`, `retryableCount`, `isStopping`. Emits `confirm`, `close`, `stop` (Stop button while processing: finishes the order in progress, skips the rest), `retry` (shown when done if failed/not-processed orders remain).
- **What It Explicitly Does Not Own**: Computing the per-order status paths, running the sequential `update-status` calls, or refreshing the order list/stats after close (the page does all three).
- **Known Architectural Risks**: None.

---

### `<CategoryGridCard>`
- **Exact File Location**: `/features/admin/categories/components/CategoryGridCard.vue`
- **Component Type**: Admin grid card (presentational)
- **Scope**: Admin
- **Purpose**: One category card of the categories grid view: grip, checkbox, icon, featured and menu badges, name, slug, parent, description and order, with an `actions` slot for the footer buttons.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). Props: `category`, `selected`, `isDragged`, `isDragOver`, `parentName`. Emits `toggle-select`. Drag listeners passed by the page fall through to the root element.
- **What It Explicitly Does Not Own**: Selection and drag state, and the action buttons (see `<CategoryRowActions>`).
- **Known Architectural Risks**: None.

---

### `<CategoryRowActions>`
- **Exact File Location**: `/features/admin/categories/components/CategoryRowActions.vue`
- **Component Type**: Admin row actions (presentational)
- **Scope**: Admin
- **Purpose**: The storefront link, menu toggle, featured toggle, view, featured icon, edit and delete buttons of a category, in the grid card (`variant="card"`) or list row (`variant="row"`) sizing.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). Props: `category`, `variant`, `storefrontUrl`, `togglingMenuSlug`, `processingFeaturedCategoryId`, `canToggleMenu`, `canToggleFeatured`, `canView`, `canEdit`, `canDelete`. Emits `toggle-menu`, `toggle-featured`, `view`, `featured-icon`, `edit`, `delete` (each with the category).
- **What It Explicitly Does Not Own**: Permission checks and the actions themselves; the page passes the `can*` flags and handles the emits.
- **Known Architectural Risks**: None.

---

### `<CategoryNameCell>` and `<CategoryMenuStatusCell>`
- **Exact File Location**: `/features/admin/categories/components/CategoryNameCell.vue`, `/features/admin/categories/components/CategoryMenuStatusCell.vue`
- **Component Type**: Admin table cells (presentational)
- **Scope**: Admin
- **Purpose**: The "Classification" cell (icon, name, featured badge, id) and the "Menu" cell (In Menu / Hidden) of the categories list view.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`). Prop: `category`.
- **Known Architectural Risks**: None.

---

### `useCategorySelection` and `useCategoryReorder` (composables)
- **Exact File Location**: `/features/admin/categories/composables/useCategorySelection.ts`, `/features/admin/categories/composables/useCategoryReorder.ts`
- **Component Type**: Admin page composables
- **Scope**: Admin
- **Purpose**: `useCategorySelection(categories)` owns the selected ids and the select-all, indeterminate, toggle and clear logic. `useCategoryReorder(categories, reorderCategory, reload)` owns the drag-and-drop state and handlers (reorder only within the same parent level, optimistic update, reload on failure) and `getTableRowAttrs` for the list rows.
- **Routes/Pages Used**: Admin Categories Page (`/admin/categories/`).
- **What They Explicitly Do Not Own**: Fetching categories (the page passes the list ref and a reload callback) and clearing the selection on view-mode change.
- **Known Architectural Risks**: None.

---

### `<UserFormModal>`
- **Exact File Location**: `/components/admin/UserFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Modal dialog form for creating, editing, viewing, and managing User & Staff account records.
- **Routes/Pages Used**: Admin Users & Staff Page (`/admin/users/`).
- **Main Responsibilities**:
  - Render form fields for user account details (username, email, password, first name, last name, phone, role selection dropdown, active flag, staff flag).
  - Handle client validation and backend API error extraction.
  - Dispatch create (`userService.createUser`) and update (`userService.updateUser`) API mutations.
- **What It Explicitly Does Not Own**: User list table state or URL modal query parameter resolution (wrapped in `<UiAdminModal>`).
- **State Owned**: Form field refs, form validation errors, submission loading state.
- **Calls API**: Yes (`userService.createUser`, `userService.updateUser`, `roleService.getRoles`).
- **Related Composables/Services**: `useUserService`, `useRoleService`, `useToast`.
- **Responsive Responsibility**: 2-column grid layout on desktop (`grid-cols-1 sm:grid-cols-2`), scrollable modal body.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Role option selection and backend error payload message extraction via `useToast`.
- **Known Architectural Risks**: None.

---

### `<RoleFormModal>`
- **Exact File Location**: `/components/admin/RoleFormModal.vue`
- **Component Type**: Form component / Admin Modal
- **Scope**: Admin
- **Purpose**: Modal dialog form for creating, editing, viewing, and assigning permission matrices to RBAC roles.
- **Routes/Pages Used**: Admin Roles Page (`/admin/roles/`).
- **Main Responsibilities**:
  - Render role name input field.
  - Provide permission matrix picker with live search filtering and infinite scroll option loading (`useInfinitePagination` + `<UiInfiniteScroll>`).
  - Provide "Select All" / "Deselect All" category permission toggles.
  - Dispatch create (`roleService.createRole`) and update (`roleService.updateRole`) API mutations.
- **What It Explicitly Does Not Own**: Role list table state (wrapped in `<UiAdminModal>`).
- **State Owned**: `formName`, `selectedPermissionIds`, `searchQuery`, `activeCategory`, submission loading state.
- **Calls API**: Yes (`roleService.createRole`, `roleService.updateRole`, `permissionService.getPermissionsPage`).
- **Related Composables/Services**: `useRoleService`, `usePermissionService`, `useInfinitePagination`, `useToast`.
- **Responsive Responsibility**: Responsive permission checkbox grid (`grid-cols-1 md:grid-cols-2`), scrollable modal body.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Paginated permission option loading via `useInfinitePagination` and category filter debouncing.
- **Known Architectural Risks**: None.

---

### `<DashboardStatCard>`
- **Exact File Location**: `/features/admin/components/DashboardStatCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Metric summary card for Admin Dashboard metric indicators (Total Revenue, Total Orders, Average Order Value, Today's Orders). Also used directly (not through `<DashboardKpiGrid>`) by Admin Analytics for its own stats row (Net Revenue, Total Orders, Avg. Order Value, New Customers, Retention Rate, Live Visitors).
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), Admin Analytics (`/admin/analytics/` — Retention Rate reuses `useCustomerService().getCustomersOverview()`'s `repeat_rate`, formatted with `formatRate` from `/utils/customerSummary.ts`; Live Visitors is driven by `useLiveVisitors()`'s own 30s poll, not the page's days-driven reports).
- **Main Responsibilities**: Render metric title, icon, formatted value, optional inline loading shimmer (`isLoading`), trend percentage badge with optional comparison tooltip (`trendTooltip`), optional stretched `<NuxtLink>` card navigation (`to`), optional `#background` decorative slot layered behind foreground content, and optional `#footer` slot for compact secondary breakdown rows (such as Delivered amount and reporting period context).
- **What It Explicitly Does Not Own**: Analytics data fetching.
- **State Owned**: None (receives metric props).
- **Calls API**: No
- **Related Composables/Services**: Uses `formatCurrency` utility when displaying monetary amounts.
- **Responsive Responsibility**: Flexible card width fitting responsive dashboard bento grid.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Color-coded trend percentage indicators and accessible stretched link navigation when `to` is provided.
- **Known Architectural Risks**: None.

---

### `<RecentOrdersTable>`
- **Exact File Location**: `/features/admin/components/RecentOrdersTable.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Compact recent order activity table widget on the Admin Dashboard.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Display recent 5 orders with order ID, customer name, date, total amount, payment status badge, fulfillment status badge, and quick link to order details.
- **What It Explicitly Does Not Own**: Full orders pagination list view.
- **State Owned**: None (receives orders array prop).
- **Calls API**: Indirectly via order service if fetching dashboard widget data.
- **Related Composables/Services**: `useOrderService`, `formatCurrency`.
- **Responsive Responsibility**: Embedded horizontal scrolling table container wrapper.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Status badge color mapping and trailing slash order link URLs (`/admin/orders/${order.id}/`).
- **Known Architectural Risks**: None.

---

### `<AdminLineChart>`
- **Exact File Location**: `/features/admin/components/AdminLineChart.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Reusable, theme-aware Chart.js line chart wrapper powered by `vue-chartjs` with selective Chart.js registration, SSR-safe `<ClientOnly>` rendering, and bounded responsive sizing.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), Admin Analytics (`/admin/analytics/`).
- **Main Responsibilities**:
  - Selectively register only required Chart.js modules (`CategoryScale`, `LinearScale`, `PointElement`, `LineElement`, `LineController`, `Tooltip`, `Legend`, `Filler`) without importing `chart.js/auto`.
  - Render single or multi-series line charts (including dashed and area-filled datasets) with configurable axis/tooltip formatters and `ChartOptions<'line'>` overrides.
  - Wrap `<Line>` in `<ClientOnly>` with a fixed-height `#fallback` container to prevent SSR canvas errors, hydration mismatches, and layout shifts.
  - Resolve semantic CSS HSL theme tokens (`--primary`, `--border`, `--muted-foreground`, `--popover`, `--foreground`) dynamically and reactively update on `useUIStore().themeMode` (`light` / `dark` / `system`) and `.dark` class mutations without page reload.
  - Safely handle empty datasets (clean empty state) and single-point datasets (visible point markers).
- **What It Explicitly Does Not Own**: API fetching, permission checks, mock data generation, or metric calculations.
- **State Owned**: `themeRevision` ref, `MutationObserver` on `<html>` class attribute, `prefers-color-scheme` media listener.
- **Calls API**: No.
- **Related Composables/Services**: `useUIStore` (`/stores/ui.ts`), `cn` (`/utils/index.ts`), `parseHslChannelsToCss` (`/utils/chart.ts`).
- **Responsive Responsibility**: Explicit height container via `heightClass` (`relative w-full min-w-0`), `responsive: true`, `maintainAspectRatio: false`, allowing smooth resizing across viewports and admin sidebar collapse/expansion.
- **Reusability Level**: High
- **Important Behavior to Preserve**: `<ClientOnly>` SSR boundary with height-matched fallback, selective Chart.js registration, live theme reactivity, and safe empty/single-point rendering.
- **Known Architectural Risks**: None.

---

### `<AdminBarChart>`
- **Exact File Location**: `/features/admin/components/AdminBarChart.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Reusable, theme-aware Chart.js vertical bar chart wrapper powered by `vue-chartjs` with selective Chart.js registration, SSR-safe `<ClientOnly>` rendering, auto-skipped date axis ticks, zero-based integer Y-axis scaling, and bounded responsive sizing.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**:
  - Selectively register only required Chart.js modules (`CategoryScale`, `LinearScale`, `BarElement`, `BarController`, `Tooltip`, `Legend`) without importing `chart.js/auto`.
  - Render single or multi-series vertical bar charts with configurable axis/tooltip formatters, bounded bar thickness (`maxBarThickness`), and `ChartOptions<'bar'>` overrides.
  - Wrap `<Bar>` in `<ClientOnly>` with a fixed-height `#fallback` container to prevent SSR canvas errors, hydration mismatches, and layout shifts.
  - Resolve semantic CSS HSL theme tokens (`--primary`, `--border`, `--muted-foreground`, `--popover`, `--foreground`) dynamically and reactively update on `useUIStore().themeMode` (`light` / `dark` / `system`) and `.dark` class mutations without page reload.
  - Safely handle empty datasets (clean empty state) and all-zero datasets (zero-based integer Y-axis ticks).
- **What It Explicitly Does Not Own**: API fetching, permission checks, mock data generation, or metric calculations.
- **State Owned**: `themeRevision` ref, `MutationObserver` on `<html>` class attribute, `prefers-color-scheme` media listener.
- **Calls API**: No.
- **Related Composables/Services**: `useUIStore` (`/stores/ui.ts`), `cn` (`/utils/index.ts`), `parseHslChannelsToCss` (`/utils/chart.ts`).
- **Responsive Responsibility**: Explicit height container via `heightClass` (`relative w-full min-w-0`), `responsive: true`, `maintainAspectRatio: false`, and `autoSkip` + `autoSkipPadding` on the X-axis to keep long-period date ticks readable across mobile, tablet, and desktop.
- **Reusability Level**: High
- **Important Behavior to Preserve**: `<ClientOnly>` SSR boundary with height-matched fallback, selective Chart.js registration, live theme reactivity, zero-based integer Y-axis, and safe empty/zero rendering.
- **Known Architectural Risks**: None.

---

### `<AdminPieChart>`
- **Exact File Location**: `/features/admin/components/AdminPieChart.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Reusable, theme-aware Chart.js doughnut chart component with an integrated `Sales Revenue` / `Units Sold` segmented control and compact ranked breakdown legend for Categories (`variant="category"`) and Brands (`variant="brand"`).
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**:
  - Selectively register only required Chart.js modules (`ArcElement`, `DoughnutController`, `Tooltip`, `Legend`) without importing `chart.js/auto`.
  - Switch immediately between `Sales Revenue` (`sales_amount`) and `Units Sold` (`units_sold`) client-side without triggering additional API calls (supports optional `v-model:metric`).
  - Normalize category or brand rows, calculate frontend percentage shares strictly from returned item sums, decode HTML entities in names, and format monetary/unit values via `buildCategorySalesChartData` / `buildBrandSalesChartData` (`/utils/chart.ts`) and `formatCurrency`.
  - Wrap `<Doughnut>` in `<ClientOnly>` with a responsive `#fallback` skeleton and empty/single-item handling.
  - Dynamically observe `useUIStore().themeMode` (`light` / `dark` / `system`), `.dark` class mutations, and system media queries to keep slice borders and tooltips aligned with semantic CSS tokens.
- **What It Explicitly Does Not Own**: API fetching, period selection state, or permission checks.
- **State Owned**: `internalMetric`, `themeRevision`, `MutationObserver` on `<html>` class attribute, `prefers-color-scheme` media listener.
- **Calls API**: No.
- **Related Composables/Services**: `useUIStore` (`/stores/ui.ts`), `cn` & `formatCurrency` (`/utils/index.ts`), `buildCategorySalesChartData`, `buildBrandSalesChartData` & `parseHslChannelsToCss` (`/utils/chart.ts`).
- **Responsive Responsibility**: Compact centered doughnut with ranked legend below on mobile and desktop 4-column sidebar cards (`sm:flex-row lg:flex-col`), or customizable via `layoutClass` (e.g., side-by-side at `xl:` inside 6-column dashboard cards).
- **Reusability Level**: High
- **Important Behavior to Preserve**: Single doughnut chart with two client-side metrics, selective Chart.js registration, `<ClientOnly>` SSR boundary, zero division-by-zero risks, and live theme reactivity.
- **Known Architectural Risks**: None.

---

### `<ProductOverviewCards>`
- **Exact File Location**: `/features/admin/products/components/ProductOverviewCards.vue`
- **Component Type**: Admin / Data-display
- **Scope**: Admin
- **Purpose**: Catalog summary cards of `/admin/products`, above the filters.
- **Routes/Pages Used**: `/admin/products/`, for staff with `product_api.view_product`.
- **Main Responsibilities**:
  - Cards from `getProductsOverview`: Total (new in 30 days), Available, Out of Stock (manual flag), Upcoming, Zero Price, Needs Attention (no image / category / brand), Awaiting Response (pending reviews + unanswered questions) and Best Seller (30 days). The last two show only when the API returns them (the caller holds that app's view permission).
  - Total, Available, Out of Stock, Upcoming and Zero Price map to list filters (`PRODUCT_CARD_FILTERS`); the page applies them through the `select` event. Loading skeleton and inline error with "Try again" (`retry`).
- **What It Explicitly Does Not Own**: Fetching and filter state (the page), and the figures' rules (the backend). No stock figure is shown: stock is not real-time.
- **State Owned**: None (props only).
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Important Behavior to Preserve**: The figures cover the whole catalog and ignore the list's filters and search.
- **Known Architectural Risks**: None.

---

### `<ProductWarrantyChip>`
- **Exact File Location**: `/features/admin/products/components/ProductWarrantyChip.vue`
- **Component Type**: Storefront / Metadata chip (with inline edit)
- **Scope**: Storefront product page (editor controls for authorized staff)
- **Purpose**: "Warranty: 1 Year" chip after the SKU chip. Visitors see it only when the product has a warranty; authorized editors always see it ("Add warranty" when empty) and edit the short text inline (Enter saves, Escape cancels, max 100 characters).
- **Routes/Pages Used**: `/product/[slug]`.
- **What It Explicitly Does Not Own**: The permission check and the PATCH (the page's `changeWarranty` does both).
- **State Owned**: Draft text and edit mode.
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<ProductBulkBrandBar>`
- **Exact File Location**: `/features/admin/products/components/ProductBulkBrandBar.vue`
- **Component Type**: Admin / Action bar
- **Scope**: Admin
- **Purpose**: Bulk action bar of `/admin/products`, shown while products are selected ("N products selected", "Change brand", "Change warranty", and, with `canDiscount`, "Set discount" / "Remove discount", "Clear").
- **Routes/Pages Used**: `/admin/products/` (table header slot, `variant="bar"`; above the grid, `variant="card"`), only for users with `product_api.change_product`.
- **What It Explicitly Does Not Own**: The selection (`useRowSelection`, in the page) and the dialog.
- **State Owned**: None (props and events).
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<ProductBulkDiscountModal>`
- **Exact File Location**: `/features/admin/products/components/ProductBulkDiscountModal.vue`
- **Component Type**: Admin / Modal
- **Scope**: Admin
- **Purpose**: "Set discount" / "Remove discount" dialog for the selected products (`mode` `set` | `remove`). Set: step 1 is the discount form (type, value, permanent or scheduled with start/end, validated by `buildDiscountPayload`), step 2 the server dry-run preview. Remove: the dry-run preview is the only step. Products the server refuses (upcoming, out of stock, amount not below the price, no effect) are listed with the server's reason and Apply is disabled.
- **Routes/Pages Used**: `/admin/products/`, only for users with `product_api.set_product_discount`.
- **Main Responsibilities**: Emit `preview` / `back` / `apply` / `close`; render the preview and the blocked list the page passes in.
- **What It Explicitly Does Not Own**: The bulk API calls, the selection and the refresh (the page does them; the change is all-or-nothing on the server).
- **State Owned**: The form values.
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<ProductDiscountSection>`
- **Exact File Location**: `/features/admin/products/components/ProductDiscountSection.vue`
- **Component Type**: Admin / Form section
- **Scope**: Admin
- **Purpose**: Discount of one product inside the product edit form: current state ("15% off is live now: customers pay Tk 850", or not applying), type, value, permanent or scheduled (browser local time), "Set / Update discount" and "Remove discount". Saves on its own, separately from the rest of the form; the regular price is never changed here.
- **Routes/Pages Used**: `<ProductFormModal>` (edit mode only), only for users with `product_api.set_product_discount`.
- **Main Responsibilities**: Validate with `buildDiscountPayload`, call `useProductService().setProductDiscount` / `removeProductDiscount`, show server errors, emit `changed` so the list refreshes. For an upcoming or out-of-stock product it shows why a discount is not allowed instead of the form.
- **State Owned**: The form values and the last product returned by the server.
- **Calls API**: Yes (`PUT` / `DELETE /api/v1/products/{id}/discount/`).
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<ProductBulkWarrantyModal>`
- **Exact File Location**: `/features/admin/products/components/ProductBulkWarrantyModal.vue`
- **Component Type**: Admin / Modal
- **Scope**: Admin
- **Purpose**: "Change warranty" dialog for the selected products. Step 1: type the warranty text (max 100) or "Clear warranty". Step 2: the dry-run preview ("N will be set to X, M already have it") with Back and Apply.
- **Routes/Pages Used**: `/admin/products/`.
- **Main Responsibilities**: Emit `preview` / `back` / `apply` / `close`; render the preview the page passes in; focus the input on open, Apply on the preview step, and return focus to the opener on close. Apply is disabled when nothing would change.
- **What It Explicitly Does Not Own**: The bulk API calls, the selection and the refresh (the page does them; the change is all-or-nothing on the server).
- **State Owned**: The typed text.
- **Calls API**: No
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<ProductBulkBrandModal>`
- **Exact File Location**: `/features/admin/products/components/ProductBulkBrandModal.vue`
- **Component Type**: Admin / Modal
- **Scope**: Admin
- **Purpose**: "Change brand" dialog for the selected products. Step 1: a searchable, paginated brand list with a "No brand" option (clears the brand). Step 2: the dry-run preview ("N will be set to X, M already on it") with Back and Apply.
- **Routes/Pages Used**: `/admin/products/`.
- **Main Responsibilities**: Fetch brands (own `useInfinitePagination`), emit `choose` / `back` / `apply` / `close`; render the preview the page passes in. Apply is disabled when nothing would change.
- **What It Explicitly Does Not Own**: The bulk API calls, the selection and the success refresh (the page does them; the change is all-or-nothing on the server).
- **State Owned**: Brand search text.
- **Calls API**: Brands list only (`getBrandsPaginatedList`).
- **Reusability Level**: Low (page-specific).
- **Known Architectural Risks**: None.

---

### `<DashboardAttentionPanel>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardAttentionPanel.vue`
- **Component Type**: Admin / Data-display
- **Scope**: Admin
- **Purpose**: "Needs attention" panel at the very top of the admin dashboard.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), for staff with `product_api.view_product`.
- **Main Responsibilities**: Render the attention items (each links to the products page already filtered; `/admin/products` reads `?no_image=true` and `?no_category=true` as its "No Image" / "No Category" toggles) (count, label, hint, link) from `useDashboardAttention`; loading placeholder, error with retry, and a "Nothing needs attention" state.
- **What It Explicitly Does Not Own**: Fetching and building items (`useDashboardAttention`, `buildProductAttentionItems`). Add a new attention source there, not here.
- **State Owned**: None (props only).
- **Calls API**: No
- **Related Composables/Services**: `useDashboardAttention`.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Items with a zero or not-permitted count are never listed.
- **Known Architectural Risks**: None.

---

### `<DashboardPeriodHeader>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardPeriodHeader.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Sales Performance Report header with the shared 7D-365D period selector.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Render the title, the "Last N days" label and the period buttons; update the period through `v-model:days`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None (period is the page-owned `v-model:days`).
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Period options (7, 30, 60, 90, 180, 365) and active-button styling.
- **Known Architectural Risks**: None.

---

### `<DashboardKpiGrid>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardKpiGrid.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: KPI row of the dashboard: Total Revenue (with delivered-revenue watermark), Total Orders, Average Order Value, Today's Orders and the Last Order card.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Derive overview metrics, growth, today count and last order (with snapshot fallback) from the performance report props; format the last-order timestamp and tooltip.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: `currentNow` (`useNow`, 60s tick).
- **Calls API**: No
- **Related Composables/Services**: `DashboardStatCard`, `useNow`, `toMoney` and related helpers (`/utils/order.ts`), `formatSaleDate`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Em-dash placeholders when the report failed and has no data; watermark colour/size thresholds; stale-snapshot fallback for Today's Orders and Last Order.
- **Known Architectural Risks**: None.

---

### `<DashboardSalesTrendCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardSalesTrendCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Daily Sales Trend card with Revenue/Orders toggle, loading, error, empty and line-chart states.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), Admin Analytics (`/admin/analytics/` — reused as-is, paired with `<DashboardTopSellingCard>` in the same 12-col row, replacing the page's former `generateMockRevenueSeries()` fabricated chart).
- **Main Responsibilities**: Build the trend series, datasets, axis/tooltip formatters and peak summary; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: `activeTrendMetric`.
- **Calls API**: No
- **Related Composables/Services**: `AdminLineChart`, `buildSalesTrendSeries` (`/utils/chart.ts`), `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Metric toggle colours and integer precision for the Orders axis.
- **Known Architectural Risks**: None.

---

### `<DashboardCategorySalesCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardCategorySalesCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Sales by Category card wrapping `AdminPieChart` with totals footer.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Derive items, total sales, units total and period days from the category report; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: `activeCategoryMetric`.
- **Calls API**: No
- **Related Composables/Services**: `AdminPieChart`, `buildCategorySalesChartData`, `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Revenue vs units footer total.
- **Known Architectural Risks**: None.

---

### `<DashboardNewCustomersCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardNewCustomersCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: New Customers daily bar chart card; takes half or full row width through `sharesRow`.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Build the bar series, options, formatters, date range and peak summary; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None (derived only).
- **Calls API**: No
- **Related Composables/Services**: `AdminBarChart`, `buildNewCustomersSeries`, `formatPeriodDateRange`, `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: `lg:col-span-6` vs `lg:col-span-12` depending on whether the Brand card is shown.
- **Known Architectural Risks**: None.

---

### `<DashboardBrandSalesCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardBrandSalesCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Sales by Brand doughnut card; takes half or full row width through `sharesRow`.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Derive items, totals, units total, period days and date range from the brand report; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: `activeBrandMetric`.
- **Calls API**: No
- **Related Composables/Services**: `AdminPieChart`, `buildBrandSalesChartData`, `formatPeriodDateRange`, `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Total falls back to the chart-data revenue total when the report has no `total_sales`.
- **Known Architectural Risks**: None.

---

### `<DashboardRecentOrdersCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardRecentOrdersCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Recent Orders card with a desktop table and a stacked mobile list.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Render the latest orders with item links (first two items, "+N more" tooltip), status badges, loading skeletons and empty state; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None (columns and item helpers are local constants).
- **Calls API**: No
- **Related Composables/Services**: `UiTable`, `UiBadge`, `getOrderStatusBadgeMeta`, `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Desktop table vs mobile list split at `md`; guest-customer and unnamed-product fallbacks.
- **Known Architectural Risks**: None.

---

### `<DashboardTopSellingCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardTopSellingCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Top Selling Products card with ranked table, product images and date range.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), Admin Analytics (`/admin/analytics/` — reused as-is, replacing the page's former hardcoded `topProducts` array).
- **Main Responsibilities**: Resolve product image URLs against the media origin, track failed images through the `failedImages` prop and `image-error` emit, format counts; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None (failed-image map is owned by the page/composable).
- **Calls API**: No
- **Related Composables/Services**: `UiTable`, `resolveOriginFromUrl` (`/utils/cms.ts`), `formatPeriodDateRange`, `DashboardPanelError`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Failed-image map is reset at the start of each fetch; slug links use trailing-slash product URLs.
- **Known Architectural Risks**: None.

---

### `<DashboardRestockInsightCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardRestockInsightCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Full-width Admin Analytics card ranking products at risk of stocking out, from a plain rule-based threshold (recent sales velocity vs. current stock) — explicitly not an AI/ML prediction.
- **Routes/Pages Used**: Admin Analytics (`/admin/analytics/` only).
- **Main Responsibilities**: Render a `<UiTable>` of at-risk products (product name linked to `/product/{slug}/`, sold units, current stock, days-of-cover badge colored by urgency), loading/error/empty states, period badge; emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`, gated `canViewSalesPerformance`).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `UiTable`, `formatPeriodDateRange`, `DashboardPanelError`, `decodeHtmlEntities`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid as its own full-width row.
- **Reusability Level**: Low (Analytics-specific)
- **Important Behavior to Preserve**: The `@extend_schema` wording on the backing endpoint, and this card's own copy, both label this a rule-based heuristic, not a prediction — don't let future edits imply ML/AI framing.
- **Known Architectural Risks**: None.

---

### `<DashboardTrafficCard>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardTrafficCard.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Full-width Admin Analytics card showing sessions, conversion rate, top channels and top countries, read back from Google Analytics 4 via the backend's `analytics_api` app — not a duplicate tracker.
- **Routes/Pages Used**: Admin Analytics (`/admin/analytics/` only).
- **Main Responsibilities**: Render two stat tiles (sessions, conversion rate) plus two ranked mini-lists (channels, countries); show an explicit "GA4 is not connected yet" empty state when the backend reports `configured: false` (distinct from its loading/error states); emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`, gated `canViewSalesPerformance` since no finer-grained domain permission applies to this external data source).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `formatPeriodDateRange`, `DashboardPanelError`, `useAnalyticsService`.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid as its own full-width row.
- **Reusability Level**: Low (Analytics-specific)
- **Important Behavior to Preserve**: `configured: false` (and the matching 503 from `GET /api/v1/analytics/traffic/`) is a normal "not set up yet" response, not an error — never routed through the error/retry path.
- **Known Architectural Risks**: GA4 data itself can't be verified without a real GA4 property + service account; only the "not configured" path is verifiable in a dev environment without one.

---

### `<DashboardPanelError>`
- **Exact File Location**: `/features/admin/dashboard/components/DashboardPanelError.vue`
- **Component Type**: Data-display / Feature component
- **Scope**: Admin
- **Purpose**: Shared centred error panel with Retry button for dashboard report cards.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Render the message and a Retry button (optional `disabled`/`spinning`, configurable `minHeightClass`); emit `retry`.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: None.
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Destructive-tint styling shared by every dashboard card error state.
- **Known Architectural Risks**: None.

---

### `useDashboardReports`
- **Exact File Location**: `/features/admin/dashboard/composables/useDashboardReports.ts`
- **Component Type**: Composable
- **Scope**: Admin
- **Purpose**: Owns the admin dashboard report requests (performance, category, brand, top selling, new customers, recent orders, customer overview, restock insight, GA4 traffic).
- **Routes/Pages Used**: Admin Dashboard (`/admin/`), Admin Analytics (`/admin/analytics/` — calls `fetchPerformance`/`fetchTopSellingProducts`/`fetchNewCustomersReport`/`fetchCustomerOverview`/`fetchRestockInsight`/`fetchTrafficReport` directly, skipping `fetchDashboardReports`'s bundled category/brand-sales calls and `fetchRecentOrders`, since Analytics doesn't display those reports — demand-driven fetching, not a composable change).
- **Main Responsibilities**: Hold data/loading/error state per report, guard against stale responses with per-report request sequence numbers, validate the 1-365 day period for brand and new customers reports, and keep today-orders / last-order snapshots. `fetchCustomerOverview` wraps the already-existing `useCustomerService().getCustomersOverview()` (no new backend endpoint — retention rate reuses the Customers page's own overview report). `fetchRestockInsight` and `fetchTrafficReport` call the new `useProductService().getRestockInsight()` and `useAnalyticsService().getTrafficReport()`.
- **What It Explicitly Does Not Own**: Period selection, permission computation and fetch triggers (page-owned; the page passes `days` and the permission refs). Live-visitor polling (owned by the separate `useLiveVisitors`, since it isn't period-driven).
- **State Owned**: All report refs, snapshots and the failed top-selling image map.
- **Calls API**: Yes (through `useSalesService`, `useProductService`, `useCustomerService`, `useAnalyticsService`).
- **Related Composables/Services**: `useSalesService`, `useProductService`, `useCustomerService`, `useAnalyticsService`, `extractErrorMessage`.
- **Responsive Responsibility**: None.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Stale-response guards, data reset when the requested period changes, and independent per-report errors.
- **Known Architectural Risks**: None.

---

### `useAnalyticsService`
- **Exact File Location**: `/composables/useAnalyticsService.ts`
- **Component Type**: Domain service composable
- **Scope**: Admin + Storefront
- **Purpose**: Talks to the backend's `analytics_api` app: storefront visitor heartbeats, the admin live-visitor count, and the admin GA4 traffic/conversion/geography report.
- **Routes/Pages Used**: Admin Analytics (`/admin/analytics/`, via `useDashboardReports` and `useLiveVisitors`), every tracked storefront route (via `useVisitorPresence`/`plugins/visitor-presence.ts`).
- **Main Responsibilities**: `recordHeartbeat(sessionId)` (public POST), `getLiveVisitors()` (staff GET), `getTrafficReport(days)` (staff GET; reads the backend's `configured: false` response — including its 503 status — as normal data, not an error, so callers never see a thrown error for "GA4 not set up yet").
- **What It Explicitly Does Not Own**: Session-id generation and heartbeat scheduling (owned by `useVisitorPresence`), polling cadence (owned by `useLiveVisitors`).
- **State Owned**: None (stateless request functions).
- **Calls API**: Yes (`/api/v1/analytics/heartbeat/`, `/api/v1/analytics/live-visitors/`, `/api/v1/analytics/traffic/`).
- **Related Composables/Services**: `useApiClient`.
- **Responsive Responsibility**: None.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: `getTrafficReport`'s 503-as-data handling — do not let a future refactor turn `configured: false` into a thrown error.
- **Known Architectural Risks**: None.

---

### `useLiveVisitors`
- **Exact File Location**: `/composables/useLiveVisitors.ts`
- **Component Type**: Composable
- **Scope**: Admin
- **Purpose**: Polls the admin live-visitor count every 30s while the calling component is mounted.
- **Routes/Pages Used**: Admin Analytics (`/admin/analytics/` only).
- **Main Responsibilities**: Fetch on mount, re-fetch every 30s via `setInterval`, clear the interval on unmount; stop polling after a 404 (the server has no live-visitor endpoint yet) and show a plain "not available on this server yet" message, resuming if a manual retry succeeds; expose `count`/`isLoading`/`error`/`fetchLiveVisitors` for a manual retry.
- **What It Explicitly Does Not Own**: The heartbeat that produces the count (storefront-side, see `useVisitorPresence`).
- **State Owned**: `count`, `isLoading`, `error`.
- **Calls API**: Yes (through `useAnalyticsService`).
- **Related Composables/Services**: `useAnalyticsService`, `extractErrorMessage`.
- **Responsive Responsibility**: None.
- **Reusability Level**: Low (Analytics-specific)
- **Important Behavior to Preserve**: Not period-driven and deliberately kept outside `useDashboardReports`; interval is cleared on unmount to avoid leaking timers across page navigations.
- **Known Architectural Risks**: None.

---

### `useVisitorPresence` / `plugins/visitor-presence.ts`
- **Exact File Location**: `/composables/useVisitorPresence.ts`, wired from `/plugins/visitor-presence.ts`
- **Component Type**: Composable + Nuxt plugin
- **Scope**: Storefront
- **Purpose**: Feeds the admin "Live Visitors" count with a real, anonymous presence signal from the storefront, mirroring how `plugins/tag-manager.ts` wires `trackPageView`.
- **Routes/Pages Used**: Every tracked storefront route (excludes `/admin/*` via `isTrackedPath()` reuse from `/utils/analytics.ts`).
- **Main Responsibilities**: Generate a `sessionStorage`-scoped anonymous session id (not a persistent cookie, cleared when the tab closes — no PII, aggregate count only, so no cookie-consent gate is needed), POST a heartbeat on first tracked navigation and every ~25s after. The heartbeat stops for the rest of the page session after the first 404 (no analytics endpoint on that server yet); other failures keep it going. A hidden (background) tab sends nothing (`shouldSendHeartbeat` in `/utils/visitorPresence.ts`), and a tab that becomes visible again pings once immediately.
- **What It Explicitly Does Not Own**: Reading the resulting count back (owned by `useLiveVisitors`/the admin Analytics page).
- **State Owned**: The `sessionStorage` session id (client-side only).
- **Calls API**: Yes (through `useAnalyticsService().recordHeartbeat`).
- **Related Composables/Services**: `useAnalyticsService`, `isTrackedPath` (`/utils/analytics.ts`).
- **Responsive Responsibility**: None.
- **Reusability Level**: Low (single plugin entry point, by design — not meant to be called per-page).
- **Important Behavior to Preserve**: Never runs on the server, never on admin routes, and never surfaces a heartbeat failure to the visitor.
- **Known Architectural Risks**: The visitor table grows with the count of distinct anonymous sessions ever seen (an intentional, stated tradeoff in backend PR #833 — rows are upserted per session, not inserted per heartbeat).

---

### `formatSaleDate / formatPeriodDateRange`
- **Exact File Location**: `/features/admin/dashboard/formatters.ts`
- **Component Type**: Utility
- **Scope**: Admin
- **Purpose**: Dashboard date helpers: date-only strings formatted as `D Mon, YYYY` without timezone shift, and report period ranges as `start – end`.
- **Routes/Pages Used**: Admin Dashboard (`/admin/`).
- **Main Responsibilities**: Format sale dates and report period ranges, returning an empty string when either end is missing.
- **What It Explicitly Does Not Own**: Data fetching and permission checks (owned by the page and `useDashboardReports`).
- **State Owned**: None.
- **Calls API**: No
- **Related Composables/Services**: `formatDate` (`/utils/index.ts`).
- **Responsive Responsibility**: Fits the dashboard 12-column bento grid.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Date-only strings parsed as local dates; "N/A" fallback.
- **Known Architectural Risks**: None.

---

### Content Security Rule Management Components
- **Exact File Locations**: 
  - `/features/admin/content-security/components/DetectionRuleCreateModal.vue`
  - `/features/admin/content-security/components/ScanRunModal.vue`
  - `/features/admin/content-security/components/KeywordRulesTab.vue`
  - `/features/admin/content-security/components/DomainRulesTab.vue`
  - `/features/admin/content-security/components/HiddenContentRulesTab.vue`
  - `/features/admin/content-security/components/ObfuscationRulesTab.vue`
  - `/features/admin/content-security/components/RedirectRulesTab.vue`
  - `/features/admin/content-security/components/HtmlAttributeRulesTab.vue`
  - `/features/admin/content-security/components/HtmlTagRulesTab.vue`
- **Component Type**: Feature component / Data-display / Form component
- **Scope**: Admin
- **Purpose**: Decomposed, modular detection-rule and scan-run management sections extracted from `/pages/admin/content-security/index.vue` to handle security inspection criteria and execution (Scan Modal, Keywords, Domains, Hidden Content, Obfuscation, Redirects, HTML Attributes, HTML Tags).
- **Routes/Pages Used**: Content Security Rule Admin (`/admin/content-security/`).
- **Main Responsibilities**:
  - Independent rule search, filtering, and numbered pagination.
  - Creation and editing of security rules via customized modals with full permission enforcement.
  - Interactive rule activation toggles and risk score visual indicators.
  - Executing content security scans across specific items, content types, or entire system via `<ScanRunModal>`.
  - Redirect rules (`mechanism` + `mechanism_type`: `JAVASCRIPT` | `META_REFRESH`) and HTML attribute rules (`pattern` + `pattern_type`: `ATTRIBUTE` | `SCHEME`) show, filter, order and send exactly the fields the backend stores; their choice lists (categories, severities, types) come from `/constants/content-security-rules.ts`.
  - Keyword rules (`match_type`: `WORD` | `SUBSTRING`), domain rules (`match_type`: `EXACT` | `SUBDOMAIN`), hidden content rules (`pattern`, a CSS declaration), HTML tag rules (`tag` only) and obfuscation rules (`indicator`: `HTML_ENTITY` | `PERCENT_ENCODING` | `JS_ESCAPE` | `BASE64`, plus `min_length` for `BASE64` only; filterable and orderable by `indicator`, searchable by description only) follow the same constants. Every category select lists the 11 backend categories; no rule accepts a user-supplied regular expression.
- **What They Explicitly Do Not Own**: Content Security dashboard page structure.
- **State Owned**: Local query states (search, categories, severities, page, page size, list arrays, scan mode and object search).
- **Calls API**: Yes, via `useContentSecurityService`, `useProductService`, `useCategoryService`, `useBrandService`, `useBlogService`.
- **Related Composables/Services**: `useContentSecurityService`, `useAdminPermissions`, `useAdminModalState`.
- **Responsive Responsibility**: Clean tabular scaling, overflow-x-auto containers, unified responsive dialog actions.
- **Reusability Level**: Medium
- **Important Behavior to Preserve**: Real backend REST communications, Trailing slashes in navigation, Permission-gated administrative CRUD actions.
- **Known Architectural Risks**: None.

---

### Content Security Page Section Components
- **Exact File Locations**:
  - `/features/admin/content-security/components/ContentSecurityHeader.vue`
  - `/features/admin/content-security/components/ScanProgressBanner.vue`
  - `/features/admin/content-security/components/ContentSecurityMainTabs.vue`
  - `/features/admin/content-security/components/ContentSecurityOverviewTab.vue`
  - `/features/admin/content-security/components/ContentScanResultsPanel.vue`
  - `/features/admin/content-security/components/DetectionRulesSubTabBar.vue`
  - `/features/admin/content-security/components/FindingDetailModal.vue`
  - `/features/admin/content-security/components/FindingReviewModal.vue`
  - `/features/admin/content-security/components/FindingResolveModal.vue`
  - `/features/admin/content-security/components/ContentScanDetailModal.vue`
  - `/composables/useContentSecurityOverview.ts`
- **Component Type**: Feature component / Data-display / Modal / Composable
- **Scope**: Admin
- **Purpose**: Presentational sections of `/pages/admin/content-security/` extracted from the page: header with Run Scan button, scan progress banner, main tab navigation (`v-model`), overview cards and recent findings, scan results filters/table/pagination, detection-rule sub-tab bar with the Add button, and the finding details, finding review, finding resolve and scan details modals. `useContentSecurityOverview` supplies the overview tab's static sample findings and derived summary metrics.
- **Routes/Pages Used**: Content Security Admin (`/admin/content-security/`).
- **Main Responsibilities**:
  - Render props and emit events (`run`, `go-to-rules`, `go-to-results`, `open-finding`, `reset`, `view-detail`, `add`, `close`, `review`, `resolve`, `submit`); two-way values use `v-model` (`mainTab`, scan filters and pagination, rules sub-tab, review decision and notes).
  - `FindingDetailModal` owns the severity and review-status badge styling and date formatting; `ContentScanResultsPanel` owns the scan table columns and status/risk cells; `DetectionRulesSubTabBar` owns the Add button label/type mapping and its scrollbar styles.
- **What They Explicitly Do Not Own**: Routing and URL query sync, data fetching, permission checks, review/resolve submission and validation (kept in the page).
- **State Owned**: None (all state is passed in via props/`v-model`).
- **Calls API**: No.
- **Related Composables/Services**: `useContentSecurityOverview`; types `SecurityFinding` and `OverviewSummaryMetrics` in `/types/content-security.ts`; `FindingActionTarget` exported by `FindingReviewModal.vue`.
- **Responsive Responsibility**: Unchanged from the original page markup.
- **Reusability Level**: Low (page-specific decomposition)
- **Important Behavior to Preserve**: Markup, classes, wording, permission-gated buttons, `v-show` on the overview/results/rules sections applied by the page, review/resolve note limit of 2000 characters.
- **Known Architectural Risks**: The overview cards still use static sample data and a never-set `isScanning` flag in the page (pre-existing).


---

### `<ChangePasswordForm>`
- **Exact File Location**: `/components/commerce/ChangePasswordForm.vue`
- **Component Type**: Form component / Feature
- **Scope**: Storefront
- **Purpose**: Authenticated user password update form.
- **Routes/Pages Used**: Account page (`/account/`) Security tab.
- **Main Responsibilities**:
  - Provide current password, new password, and confirm new password fields.
  - Implement show/hide password toggle.
  - Dispatch change password request (`userService.changePassword`).
  - Provide validation feedback.
- **What It Explicitly Does Not Own**: User authentication session management.
- **State Owned**: Form field values, field visibility toggle states, submission loading state.
- **Calls API**: Yes (`userService.changePassword`).
- **Related Composables/Services**: `useUserService`, `useToast`.
- **Responsive Responsibility**: Responsive form layout for password fields.
- **Reusability Level**: High
- **Important Behavior to Preserve**: Password field show/hide toggles and `isSubmitting` submission guard.
- **Known Architectural Risks**: None.

---

### `<SupplierFilterBar>`, `<SupplierTable>`, `<SupplierFormModal>` & `<SupplierDeleteModal>`
- **Exact File Location**: `/features/admin/suppliers/components/`
- **Component Type**: Admin CRUD list (filter bar, table, create/edit modal, delete modal — same four-part pattern as Attributes)
- **Scope**: Admin
- **Purpose**: First page of the Accounting module (admin panel roadmap Tier 4, item 17 — `docs/agent-context/admin-panel-roadmap.md`). Full CRUD over `supplier_api` (`/api/v1/suppliers/`): name, contact person, phone, email, address, notes, payment terms (Cash on Delivery / Credit / Prepaid), and credit days (15/30/45, only shown and required when payment terms is Credit). Feeds the Purchases page (item 16) via a supplier picker.
- **Routes/Pages Used**: `/admin/accounting/suppliers/` (`pages/admin/accounting/suppliers/index.vue`). URL-driven modal (`?modal=create|edit|delete&id=`) via `useAdminModalState`. Permission-gated through `useAdminPermissions` (`supplier_api.view_supplier`/`.add_supplier`/`.change_supplier`/`.delete_supplier`).
- **What It Explicitly Does Not Own**: The backend's `categories` (product category) M2M field on `Supplier` is not yet exposed in this form — deliberately deferred (not a data-integrity gap, just not built this pass). Delete soft-deletes (sets `is_active=false`) rather than removing the row, per the backend.
- **Known Architectural Risks**: None.

---

### `<ChartOfAccountFilterBar>`, `<ChartOfAccountTable>`, `<ChartOfAccountFormModal>`, `<AccountParentPicker>` & `<ChartOfAccountDeleteModal>`
- **Exact File Location**: `/features/admin/chart-of-accounts/components/`
- **Component Type**: Admin CRUD list (filter bar, table, create/edit modal, delete modal — same four-part pattern as Attributes/Suppliers) plus a searchable parent picker
- **Scope**: Admin
- **Purpose**: Second page of the Accounting module (admin panel roadmap Tier 4, item 14). Full CRUD over `account_api` (`/api/v1/chart-of-accounts/`): name, account type (Asset/Liability/Equity/Revenue/Expense), parent account, description, active flag. Feeds Transactions (item 15) and Purchases (item 16), which post against these accounts.
- **Routes/Pages Used**: `/admin/accounting/chart-of-accounts/` (`pages/admin/accounting/chart-of-accounts/index.vue`). URL-driven modal (`?modal=create|edit|delete&id=`) via `useAdminModalState`. Permission-gated through `useAdminPermissions` (`account_api.view_chartofaccount`/`.add_chartofaccount`/`.change_chartofaccount`/`.delete_chartofaccount`).
- **`<AccountParentPicker>`**: Searchable infinite-scroll dropdown (`useInfinitePagination` + `<UiInfiniteScroll>`) filtered to the chosen `account_type` (the backend rejects a parent of a different type); same structural pattern as `<CategoryParentPicker>`. Used only in Create — see below.
- **`<ChartOfAccountPicker>`**: A second, *unfiltered* account picker (any `account_type`, no "none" option), living here because it queries `useChartOfAccountService` directly. Originally built as `<TransactionAccountPicker>` under the Transactions feature folder; relocated here and renamed when Purchases (item 16) needed the identical picker for its optional funding-account field, per the reuse-over-duplication rule — duplicating it would have meant two copies of the same `useInfinitePagination` wiring to keep in sync. Takes an optional `placeholder` prop so each caller can customize the empty-state text (e.g. Transactions' journal-line cell vs. Purchases' "Select account..."/"Can be set later, at confirm"). The `label` prop only reads `code`/`name`, so it structurally accepts any account-shaped summary (a full `ChartOfAccount`, a `TransactionLineAccount`, or a `PurchaseAccountSummary`) without a cast. Used by `<TransactionFormModal>` (journal lines) and `<PurchaseFormModal>`/`<PurchaseViewModal>` (funding account) — see their own sections below.
- **What It Explicitly Does Not Own**: Changing `account_type` or `parent` after creation. The detail/list serializers return `parent` as a display string ("CODE - Name"), never the parent's id, so there is no reliable way to prefill a picker with the current parent in Edit mode; Edit instead shows type and parent as read-only text and only name/description/active are editable. Also does not expose opening balance/date or the `set-opening-balance` action (deferred — needs a contra-account concept not yet designed in the UI).
- **Known Architectural Risks**: A chart-of-account record created directly in the database (not through this form or any `ChartOfAccount.save()` call) can have a null `code`; a child created under such a parent gets a literal `"None-01"`-style code because the backend's `generate_next_code` does not guard against a null parent code. Pre-existing backend data-quality issue, not a frontend bug — the table shows `—` for a null code rather than hiding the row.

---

### `<TransactionFilterBar>`, `<TransactionTable>`, `<TransactionFormModal>`, `<TransactionViewModal>` & `<TransactionDeleteModal>`
- **Exact File Location**: `/features/admin/transactions/components/`
- **Component Type**: Admin CRUD list (filter bar, table, create/edit modal, delete modal) plus a dedicated view modal
- **Scope**: Admin
- **Purpose**: Third page of the Accounting module (admin panel roadmap Tier 4, item 15). Full lifecycle over `transaction_api` (`/api/v1/transactions/`): manual double-entry journal entries — date, type (Journal/Payment/Receipt/Investment/Owner Withdrawal/Purchase/Sale/Adjustment/Opening Balance/Transfer), reference, description, and a dynamic set of ≥2 debit/credit lines against the Chart of Accounts. Posts (`POST /api/v1/transactions/{id}/post/`) move a transaction from Draft to Posted; only Draft transactions can be edited, deleted or posted (backend-enforced via `transaction_api/services.py`).
- **Routes/Pages Used**: `/admin/accounting/transactions/` (`pages/admin/accounting/transactions/index.vue`). URL-driven modal (`?modal=create|edit|view|delete&id=`) via `useAdminModalState`. Permission-gated through `useAdminPermissions` (`transaction_api.view_accountingtransaction`/`.add_accountingtransaction`/`.change_accountingtransaction`/`.delete_accountingtransaction`) — **cosmetic only** until `KrystalSoftwareBangladesh/Ecommerce-Backend#827` is fixed (the ViewSet currently uses bare `IsAuthenticated`, not `ModelPermissionAccess`).
- **`<TransactionFormModal>`**: Dynamic line editor (add/remove rows, min 2) with a live client-side balance check (total debit == total credit) that blocks submit before it ever reaches the API — the backend's own balance/line validation errors are genericized into a plain "Unable to create/update transaction." detail (`KrystalSoftwareBangladesh/Ecommerce-Backend#829`), so this client check is the primary UX guard, not just a nicety. Unlike Chart of Accounts, the account on each line is the full nested object (id/code/name/account_type) on every read, so Edit prefills real account ids with no reverse-lookup needed. Its per-line account field uses the shared `<ChartOfAccountPicker>` (Chart of Accounts section above) — this component used to own a private copy of that picker (`<TransactionAccountPicker>`), relocated when Purchases needed the same unfiltered picker.
- **`<TransactionViewModal>`**: Full line breakdown with the Post action (Draft only); also used as the destination for the table's row-level Post icon button, so posting always goes through a confirmation-bearing view rather than a silent inline action. Also the deep-link target Purchases' view modal opens for a confirmed/cancelled purchase's posted/cancellation transaction (`?modal=view&id=`), so a purchase-generated journal entry is always one click from the purchase that created it.
- **What It Explicitly Does Not Own**: Nothing significant deferred — the full nested account object on every line removed the need for any Chart-of-Accounts-style create-only field restriction.
- **Known Architectural Risks**: Some real accounts have a null `code` (same pre-existing backend data-quality issue as Chart of Accounts); the table and view modal show `—` rather than the literal string `"null"`.

---

### `<PurchaseFilterBar>`, `<PurchaseTable>`, `<PurchaseFormModal>`, `<PurchaseViewModal>`, `<PurchaseDeleteModal>`, `<PurchaseSupplierPicker>` & `<PurchaseVariantPicker>`
- **Exact File Location**: `/features/admin/purchases/components/`
- **Component Type**: Admin CRUD list (filter bar, table, create/edit modal, delete modal) plus a dedicated view modal, a supplier picker and a product-variant picker
- **Scope**: Admin
- **Purpose**: Fourth and final page of the Accounting module Phase 1 build (admin panel roadmap Tier 4, item 16). Full lifecycle over `purchase_api` (`/api/v1/purchases/`): supplier purchases with a Draft → Confirmed → Cancelled status lifecycle. Draft purchases hold a supplier, optional funding account, date, optional invoice number (backend auto-generates `PUR-{date}-{id}` if left blank), discount/tax/notes, and a dynamic set of line items (product variant, quantity, unit cost). `POST .../confirm/` posts a 2-line Dr Inventory Asset / Cr funding-account transaction (reusing `transaction_api`) and creates one `InventoryMovement` per item; `POST .../cancel/` reverses it with an opposite-side transaction and negative movements. Only Draft purchases can be edited or deleted; the funding account must be an Asset or Liability type account (backend-validated).
- **Routes/Pages Used**: `/admin/accounting/purchases/` (`pages/admin/accounting/purchases/index.vue`). URL-driven modal (`?modal=create|edit|view|delete&id=`) via `useAdminModalState`. Permission-gated through `useAdminPermissions` (`purchase_api.view_purchase`/`.add_purchase`/`.change_purchase`/`.delete_purchase`) — **cosmetic only** until `KrystalSoftwareBangladesh/Ecommerce-Backend#827` is fixed (same bare-`IsAuthenticated` gap already filed for Transactions, which explicitly covers `purchase_api` too).
- **`<PurchaseFormModal>`**: Used for both Create and Draft-only Edit. Supplier via `<PurchaseSupplierPicker>`, funding account via the shared `<ChartOfAccountPicker>` (optional — can be deferred to confirm time), and a dynamic item-line editor (`<PurchaseVariantPicker>` + quantity + unit cost per row, minimum one row). Shows a client-side-only subtotal/total preview computed from the in-progress rows — **never sent to the API**; the backend is the sole authority on `subtotal_amount`/`total_amount`, computed server-side from the saved items, mirroring how Transactions' live balance check is validation/preview-only.
- **Scope decision — Edit is Draft-only in the UI**: the backend's `PurchaseUpdateSerializer` technically allows a narrower edit on a non-Draft purchase (only `discount_amount`/`tax_amount`/`notes`; `items` and everything else stays blocked), but the UI does not expose that narrower in-between state — Edit is offered only while Draft, for the same reason Transactions' Edit is Draft-only: a single, consistent "Draft is the only mutable state" rule is simpler to reason about than two different edit surfaces for two different statuses.
- **`<PurchaseViewModal>`**: Full detail — supplier, funding account, item table with per-line totals, subtotal/discount/tax/total breakdown, and (once set) the posted/cancellation transaction as a deep link into `<TransactionViewModal>` (`/admin/accounting/transactions?modal=view&id=`). Also owns the Confirm action (Draft only — with an inline `<ChartOfAccountPicker>` to set/override the funding account at confirmation time, since the account can be deferred until then) and the Cancel action (Confirmed only), following the same "actions live in the view modal, not as silent row buttons" pattern as `<TransactionViewModal>`'s Post button.
- **`<PurchaseSupplierPicker>`**: Searchable `useInfinitePagination` dropdown over `useSupplierService().getSuppliersPage`, unfiltered. Same structural pattern as `<ChartOfAccountPicker>`/`<AccountParentPicker>`, but the label is plain `supplier.name` (no code-style prefix).
- **`<PurchaseVariantPicker>`**: Searchable dropdown over the brand-new `useProductVariantService().getVariantsPage` (see `utility-inventory.md`), searching SKU/product/color/size per the backend's `search_fields`. Each option shows the SKU, product name (plus variant name when set) and a live `Stock: {current_stock}` hint. Unlike the other pickers here, it emits both `update:modelValue` (the id, for `v-model`) **and** a `select` event carrying the full `ProductVariant` object, so a line-item row can capture the variant's SKU/stock context immediately without a second fetch.
- **What It Explicitly Does Not Own**: Any product-variant *management* UI (create/edit/delete variants) — `useProductVariantService` is deliberately read-only; variant management belongs to a future, separate Products/Inventory admin feature, not Purchases. Also does not expose a line-item removal below one row (at least one item is always required, matching the backend's `validate()` rule).
- **Known Architectural Risks**: The backend auto-creates a system-managed "Inventory Asset" account (`get_or_create_inventory_asset_account`) the first time any purchase is confirmed; it does not appear in the Chart of Accounts list until that happens, which could look like a missing account to anyone checking the ledger before the first confirm. No frontend action needed — this is backend-authoritative, idempotent, system-managed behavior, not a bug — but worth knowing when reading early Chart of Accounts output in a fresh environment.

---


## 5. Architectural Inferences & Source Code Authority

1. **Inferred Classifications**: All components documented above have been verified directly against source code files in `/components/`, `/layouts/`, and `/features/`. No speculative or unverified components are included.
2. **Source Code Authority**: If a component is refactored, renamed, or updated, the source code remains authoritative. AI coding agents must update this inventory file to reflect structural changes.

---

### `<CompetitorLinkModal>`, `<CompetitorFormModal>` & `<PriceWatchDeleteModal>`
- **Exact File Location**: `/features/admin/price-watch/components/CompetitorLinkModal.vue`, `CompetitorFormModal.vue`, `PriceWatchDeleteModal.vue`
- **Component Type**: Admin dialogs (URL-driven CRUD modals)
- **Scope**: Admin (competitor price insights, issue #542)
- **Purpose**: The three dialogs of competitor price tracking — link a competitor product page to our product (`CompetitorLinkModal`: competitor select + URL; saves the URL **only**, never fetches — the copy says the price arrives via background refresh), manage competitor records (`CompetitorFormModal`: name, website, fetcher, optional price selector; competitors are **data**, never hardcoded), and the shared remove confirmation (`PriceWatchDeleteModal`: heading + label props; collected history is kept).
- **Routes/Pages Used**: `/admin/price-insights/` (link modal + delete), `/admin/competitors/` (form modal + delete), through `useAdminModalState` (URL-driven) on each page. Permissions gate rendering and actions (`price_watch_api.*` via `useAdminPermissions`).
- **What It Explicitly Does Not Own**: The comparison table and history panel (the page owns them); any fetching (background tasks only).
- **State Owned**: Form fields, validation message, submission loading; competitor options load demand-driven when the link dialog opens.
- **Calls API**: Yes, through `usePriceWatchService`.
- **Known Architectural Risks**: None.

### `Price Insights` and `Competitors` admin pages
- **Exact File Location**: `/pages/admin/price-insights/index.vue`, `/pages/admin/competitors/index.vue`
- **Component Type**: Admin pages
- **Scope**: Admin (issue #542; default linked-products list and `?productId=` deep link added in issue #544; list simplified to one row per product in issue #548)
- **Purpose**: `Price Insights` — with no product selected, shows a paginated **"All linked products"** table with one row per product (product, its linked competitor names, last updated), grouped client-side from every existing competitor link (`GET /price-watch/product-links/` fetched once with `page_size: 1000`, since there is no backend endpoint for a distinct-products query; `latest_snapshot` per link feeds the "last updated" timestamp only — no per-product recomputation), using the standard `<UiPagination />` + `AdminFilterSelect` page-size controls over the grouped, client-paginated array. Selecting a product (from that list, from search, or via a `?productId=` query param) drops into the per-product comparison, which is unchanged and still shows every linked competitor individually: our price next to each competitor's latest known price, backend-computed difference/percent (undercut highlighted), fetch status chips (`Fetched`/`No price published`/`Blocked`/`Stale`/`Paused`/…), "last fetched" age, a **Refresh** button that only *queues* a background fetch ("the price appears after the background fetch runs"), a per-link price history panel (every attempt, failures included as honest gaps), link create/edit/remove, and a "← All linked products" control to return to the list. Per-link actions (refresh/edit/delete/history) only ever live in this per-product view, never on the grouped product list. `Competitors` — CRUD for the watched shops. Missing prices render as `—` (see `utils/priceWatchDisplay.ts`), never as an invented amount.
- **Routes/Pages Used**: Admin routes `/admin/price-insights/` (nav: Catalog → Price Insights; accepts `?productId=<id>` to open that product's comparison directly, used by the product view modal's "Open in Price Insights" link) and `/admin/competitors/` (linked from the Price Insights header). Registered in `ADMIN_MODULES` with `price_watch_api` model permissions.
- **What It Explicitly Does Not Own**: Fetching (the backend's background tasks do), and any client-side recomputation of deltas (values come computed).

### `ProductDetailsModal` — Competitor Prices panel
- **Exact File Location**: `/components/admin/ProductDetailsModal.vue`
- **Component Type**: Admin modal section (read-only, permission-gated)
- **Scope**: Admin (issue #544)
- **Purpose**: Inside the product view modal (`/admin/products?modal=view&id=…`), a "Competitor Prices" section gated on `price_watch_api.view_competitorproductlink` (same check as the Price Insights page) shows each linked competitor's latest status/price/fetch age at a glance, fetched via `usePriceWatchService().getProductPrices(product.id)` **only while the modal is open for that product** (demand-driven; nothing fetched on the Products list or on page load). A link out to `/admin/price-insights/?productId=<id>` opens the full comparison table, history, and link CRUD — this panel never duplicates those actions (no create/edit/delete/refresh here). The modal's Classifications Grid also shows a read-only "Brand" box (`product.brandObj?.name`, "No brand assigned." fallback) next to Assigned Categories — the same `product` object the Edit modal (`ProductFormModal.vue`) reads its brand picker's initial value from, both resolved via the identical `productService.getProductDetails()` call, so no endpoint change was needed to add it.
- **Routes/Pages Used**: `/admin/products?modal=view&id=…`.
- **Calls API**: Yes — read-only (`getProductPrices`).
- **What It Explicitly Does Not Own**: Link management, refresh queuing, and price history (all stay on `/admin/price-insights/`).

### `OrderInvoiceButtons` (`/components/commerce/OrderInvoiceButtons.vue`)
- **Purpose**: Download and print the backend-generated invoice (or order summary) of one order (#689). `variant`: `full` (Download + Print), `compact` (one labelled button for list cards) or `icon` (admin table row). `scope` picks the customer or staff endpoint.
- **Routes/Pages Used**: `/my-account/orders`, `/my-account/orders/[id]`, `/admin/orders` (icon), `/admin/orders/[id]` (inside `AdminOrderActions`).
- **Calls API**: Yes, `GET /api/v1/orders/{id}/invoice/` or `/api/v1/sales/{id}/invoice/` through the `useOrderInvoice` composable (blob download, hidden-frame print).
- **What It Explicitly Does Not Own**: PDF layout and seller details (backend), and who may see the buttons (the parent page).
- **#704**: the `full` variant also has a **View** button that opens `OrderInvoicePreviewModal`.

### `OrderPackingSlipButtons` (`/components/commerce/OrderPackingSlipButtons.vue`)
- **Purpose**: Staff-only View, Print and Download of the backend-generated packing slip of one order (#709). It uses `useOrderInvoice('staff', 'packing-slip')` and `OrderInvoicePreviewModal` with `kind="packing-slip"`; no PDF or print code is duplicated.
- **Routes/Pages Used**: `/admin/orders/[id]` (inside `AdminOrderActions`, below the invoice buttons). Never on the customer pages.
- **Calls API**: Yes, `GET /api/v1/sales/{id}/packing-slip/`.
- **What It Explicitly Does Not Own**: PDF layout and what is printed (backend), and who may see the buttons (the parent panel checks `sale_api.view_sale`).
- **Tests**: `/tests/order-invoice.test.ts`.

### `OrderInvoicePreviewModal` (`/components/commerce/OrderInvoicePreviewModal.vue`)
- **Purpose**: Previews the backend invoice (or order summary) PDF in an embedded viewer inside `UiAdminModal` (#704), with Download, Print and "Open in new tab" actions, a loading state and a retry on error. Props: `isOpen`, `order`, `scope` and an optional `kind` (`invoice` default, or `packing-slip`); emits `close`. The PDF is fetched once when the modal opens and reused by the three actions; the object URL is revoked on close.
- **Routes/Pages Used**: through `OrderInvoiceButtons` (full variant) on `/my-account/orders/[id]` and `/admin/orders/[id]`.
- **Calls API**: Yes, the same invoice endpoints as `OrderInvoiceButtons`, through `useOrderInvoice().fetchPdf`.
- **What It Explicitly Does Not Own**: PDF layout and seller details (backend), and an HTML copy of the invoice (there is none by design).
- **Tests**: `/tests/order-invoice-preview.test.ts`.

### `OrderCancelConfirmModal` (`/components/commerce/OrderCancelConfirmModal.vue`)
- **Purpose**: Confirmation modal before a customer cancels their own pending order (#690); replaces the browser `confirm()` dialog. Cannot be dismissed while the request runs.
- **Routes/Pages Used**: `/my-account/orders/[id]`.
- **Calls API**: No (the page calls `POST /api/v1/orders/{id}/cancel/`).

### `OrderDetailView` (`/components/commerce/OrderDetailView.vue`) — #690 changes
- Prop `staff` (default false): customer type/ID/status/note and the Accounting block render only for staff (`/admin/orders/[id]` passes it). The status card shows the placed date, a progress strip and, for a pending order on the customer page, a **Cancel order** button that emits `cancel`. Also shows payment method, order notes and item variant; zero discount and tax rows are hidden.
- **#695**: item lines in `OrderDetailView` show the product image from the order API (`product_image`) and fall back to the placeholder icon when there is none.

### `/admin` dashboard Refresh button (#700)
- **Purpose**: `pages/admin/index.vue` has `<AdminRefreshButton>` in the header actions, like the other admin routes. It calls `refreshDashboard`, which re-calls every dashboard source (attention items, sales performance, category sales, brand sales, top selling, recent orders, new customers) under the same permission checks as the first load, and spins while any of them is loading. The first load uses the same function.
- **Tests**: `/tests/admin-dashboard-refresh.test.ts`.

### `ProductPriceHistory` (`/components/admin/ProductPriceHistory.vue`)
- **Purpose** (#715): read-only price history panel (price, changed at, changed by, newest first) for the admin product screens. Loads `useProductService().getProductPriceHistory()` (`GET /api/v1/products/{id}/price-history/`, staff only) when it becomes `active` for a product, 20 rows a page with "Load more", a loading line, an error line with Retry (for example a missing `view_product` permission) and the empty text "No price modification history records available.". A newer request (another product or a reopen) wins over a stale response.
- **Props**: `productId`, `active` (fetch only while true, so nothing loads on the Products list or on page load).
- **Used by**: `ProductDetailsModal` (`active = isOpen && !isResolving`) and the edit mode of `ProductFormModal` (`active = isOpen`). The product details response no longer carries `price_histories`, and the storefront product page has no price history card.
- **Tests**: `/tests/product-price-history.test.ts`.

---

### Sales campaigns (#751)
- **Admin pages**: `/pages/admin/campaigns/index.vue` (list: phase badge, schedule, rule, product count, actions by phase and permission) and `/pages/admin/campaigns/[id].vue` (create at `/admin/campaigns/new`, edit; a live campaign locks rule/start/products, ended and cancelled are read-only except that banners and the page can be unlinked (nothing can be added); shows the 400 `errors.conflicts` and `left_out`).
- **Admin components** (`/features/admin/campaigns/components/`): `CampaignSelectionPicker` (products with per-product override, categories with sub-categories, brands, excludes) built on `CampaignEntitySearch` (debounced type-ahead); `CampaignPublishModal` (preview first, then publish and report `left_out`); `CampaignConfirmModal` (cancel, delete, refresh, clone); `CampaignWorkflowModals` (both modals driven by `useCampaignWorkflows` in `/features/admin/campaigns/composables/`); `CampaignSkippedList` (skip reasons from the API).
- **Storefront**: `/pages/campaign/[slug].vue` (linked CMS text first via `collectRichTextBlocks`, then countdown and the `?campaign=<slug>` product grid; the API's 404 shows the not-found page), `/components/commerce/CampaignCountdown.vue` (server-time offset, `ended` event), `/components/home/HomeLiveCampaigns.vue` and a "Live campaigns" row in `/components/layout/Footer.vue` (both via `useLiveCampaigns`; hidden when none).
- **Changed**: `ProductCard`, `RelatedProductCard` and the product page badge read "<campaign> -N%" when `product.campaign` is set; the product page counts down to `campaign.ends_at`; `OrderDetailView` prints "Campaign: <name>" on a line sold under one (customer and staff; never in public tracking); `ProductPriceCell` links the live and scheduled campaign.
- **Calls API**: Yes (`useCampaignService`). **Tests**: `/tests/campaign-utils.test.ts`, `/tests/campaign-wiring.test.ts`.

### `<OrderPeriodCards>`
- **File Location**: `/components/admin/orders/OrderPeriodCards.vue`
- **Scope**: Admin orders page (`/admin/orders`), above `<OrderStatistics>`
- **Purpose**: Three display-only cards: today's, this week's and this month's order count, each with the change against yesterday, last week and last month (same span so far). Exposes `refresh()`, called by the page's Refresh button and after a bulk status update.
- **Important Behavior to Preserve**: Not clickable and not affected by the list filters; cancelled and returned orders are not counted (backend rule). Uses `useSalesService.getOrderPeriodCounts`.

### `<AnalyticsMonthlyBarCard>`
- **File Location**: `/features/admin/dashboard/components/AnalyticsMonthlyBarCard.vue`
- **Scope**: Admin analytics page (`/admin/analytics`)
- **Purpose**: A month-wise bar chart (last 12 months, no filters) built on `<AdminBarChart>`. Props: `title`, `noun` (singular, plural), `fetcher`, `color`, `chartLabel`. Loads its own data, shows loading/error (with retry), exposes `refresh()` for the page's refresh button. Used for "Customer Sign-ups by Month" and "Orders by Month".
- **Important Behavior to Preserve**: The newest bar is the current, unfinished month (tooltip says "so far"); it does not react to the page's 7/30/90-day selector; each card is gated by its own permission on the page.
