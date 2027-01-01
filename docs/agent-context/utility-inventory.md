# Frontend Utility & Helper Function Inventory

This document provides a verified inventory of reusable utility functions, helpers, composables, and service boundaries across the Best Computer Hub application codebase.

---

## Important Boundary & Architectural Distinctions

When selecting or implementing helper functions, agents must respect these structural boundaries established in the codebase:

1. **Pure Utilities vs. Reactive Composables**:
   - Pure utilities (`cn`, `formatCurrency`, `decodeHtmlEntities`) are stateless, side-effect-free functions that accept inputs and return calculated outputs synchronously.
   - Composables (`useApiClient`, `useToast`, `useAdminPermissions`, `useInfinitePagination`, `useAdminModalState`) manage Vue reactive state (`ref`, `computed`), lifecycle hooks (`onMounted`, `onBeforeUnmount`), or browser cookies/storage.

2. **HTML Entity Decoding vs. Content Sanitization**:
   - `decodeHtmlEntities` in `/utils/index.ts` is purely a text decoder that converts character entity references (e.g., `&amp;` -> `&`, `&#039;` -> `'`) into plain text for clean UI display.
   - It **does not** sanitize executable HTML scripts, strip unsafe tags, or enforce Content Security Policies. Rich text HTML rendering or policy scanning is handled separately by `<UiRichTextEditor>` and `useContentSecurityService`.

3. **Display Formatting vs. API Payload Transformation**:
   - `formatCurrency` in `/utils/index.ts` formats numbers for UI presentation (e.g., `Tk 1,500`).
   - It **must never** be sent to backend API payloads, which require unformatted numbers (`1500` or `1500.00`).

4. **Authentication Checks vs. Action Permission Checks**:
   - `authStore.isLoggedIn` checks if an active session or valid access/refresh token exists.
   - `authStore.isAdmin` evaluates top-level role flags (`OWNER`, `STAFF`, `is_superuser`, `is_superadmin`).
   - `useAdminPermissions().hasPermission()` / `canViewModule()` performs action-specific, non-transitive RBAC authorization against the user permission set from `GET /api/v1/users/me/`.

5. **API Domain Services vs. Pagination Helpers**:
   - Domain services (`useProductService`, `useCategoryService`, `useBrandService`) own endpoint URLs, request payload mapping, trailing slash enforcement (`/`), and domain logic.
   - `useInfinitePagination` orchestrates reactive page iteration, search debouncing (`refDebounced`), and item deduplication without hardcoding domain endpoint signatures.

---

## 1. Core Pure & Formatting Utilities

### `cn`
- **File Location**: `/utils/index.ts`
- **Category**: Pure utility
- **Scope**: Shared
- **Purpose**: Combines and merges Tailwind CSS classes dynamically, resolving class conflicts via `tailwind-merge` and conditional class objects via `clsx`.
- **Parameters & Return Value**:
  - `...inputs: ClassValue[]` — Variable list of class strings, objects, or arrays.
  - Returns `string` — Merged, conflict-free Tailwind CSS class string.
- **Example Usage**:
  ```ts
  const classes = cn('px-4 py-2 bg-primary', isSelected && 'bg-primary/80', className);
  ```
- **Files or Features Currently Using It**: Almost all UI components (`/components/ui/*`), layouts, storefront sections, and admin views.
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: None.
- **What It Explicitly Does Not Do**: Does not validate CSS syntax or apply inline styles.
- **Reusability Level**: High.
- **Edge Cases & Behavior**: Correctly handles undefined, null, boolean conditions, and array class inputs. Preserves order while overriding conflicting Tailwind utility utilities (e.g. `p-4` over `p-2`).

---

### `formatCurrency`
- **File Location**: `/utils/index.ts`
- **Category**: Formatter
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: Formats numeric monetary values into standard Bangladeshi Taka currency display strings (`Tk X,XXX`).
- **Parameters & Return Value**:
  - `value: number` — Numeric price or total value.
  - Returns `string` — Formatted currency string with `Tk ` prefix and integer rounding.
- **Example Usage**:
  ```ts
  const formattedPrice = formatCurrency(12500.50); // "Tk 12,501"
  ```
- **Files or Features Currently Using It**: `<CommerceProductCard>`, `<CartDrawer>`, `<RecentOrdersTable>`, product detail pages, checkout summary, invoice listings, admin order tables.
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: None.
- **What It Explicitly Does Not Do**: Does not convert currency rates, format decimals (rounds to nearest integer), or format backend API numeric request payloads.
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - If `value` is non-numeric, `NaN`, `null`, or `undefined`, returns `'Tk 0'`.
  - Uses `Math.round(value)` and `toLocaleString('en-US')` with 0 fraction digits.

---

### `formatDecimalCurrency`
- **File Location**: `/utils/index.ts`
- **Category**: Formatter
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: Formats decimal monetary strings or finite numbers into `Tk X,XXX.XX` without floating-point precision loss or `NaN` output.
- **Parameters & Return Value**:
  - `value: string | number | null | undefined` — Decimal string or finite number.
  - `options?: { fallback?: string }` — Fallback string when empty or invalid (defaults to `'Tk 0.00'`).
  - Returns `string` — Formatted currency string preserving at least 2 fractional digits and full decimal precision.
- **Files or Features Currently Using It**: `<TrackOrderDetails>` (`/track-order/`).
- **Side Effects**: None (Pure function).

---

### `getProductAvailability`, `UPCOMING_PRICE_LABEL` & `OUT_OF_STOCK_PRICE_LABEL`
- **File Location**: `/utils/productAvailability.ts`
- **Category**: Domain presentation helper (pure)
- **Scope**: Shared (Storefront, Builder & Admin-facing components)
- **Purpose**: Single source of truth for a product's availability/price presentation on every catalog/browsing surface — badge label, buy-control label and disabled state, and whether a price may be rendered at all. Wraps the backend-authoritative `is_upcoming` (price must never be displayed, not purchasable — "Coming Soon") and `is_out_of_stock` (manual stop-selling override — "Out of Stock") flags. Both flags hide the price identically (revisited from an earlier product-page-only out-of-stock rule, issue #536 — see `docs/agent-context/ecommerce-domain.md` section 9). When both are set, out-of-stock wins the badge/buy-label (matching the backend's error precedence) while upcoming wins the price placeholder text; the price stays hidden either way.
- **Parameters & Return Value**:
  - `product: { is_upcoming?: boolean; is_out_of_stock?: boolean }`, optional `buyLabel` (default `'Buy Now'`).
  - Returns `{ badge: string | null, buyLabel: string, buyDisabled: boolean, priceVisible: boolean, priceLabel: string | null }`.
  - `priceLabel` is `UPCOMING_PRICE_LABEL` or `OUT_OF_STOCK_PRICE_LABEL` when `priceVisible` is false, else `null` — callers should render it instead of duplicating the upcoming/out-of-stock precedence themselves.
  - `UPCOMING_PRICE_LABEL` (`'Price to be announced'`) and `OUT_OF_STOCK_PRICE_LABEL` (`'Price unavailable'`) are also exported standalone for direct use (e.g. cart surfaces that intentionally don't call this helper — see below).
- **Files or Features Currently Using It (catalog/browsing surfaces — follow `priceVisible`/`priceLabel`)**: `<ProductCard>`, `<RelatedProductCard>`, `<RelatedProductRow>`, `<ProductStickyBuyBar>`, `<HeaderSearchOverlay>`, `pages/offers.vue`, `pages/new-arrivals.vue`, `pages/product/[slug].vue` (its `pricePlaceholderLabel` computed just delegates to `availability.priceLabel`), the System Builder step's selectable grid (`<SystemBuilderStepProductCard>`).
- **Surfaces deliberately NOT following this rule**: `pages/cart.vue`, `<CartDrawer>`, and a System Builder step's *already-selected* product in `<SystemBuilderStepPanel>` show the price the customer already committed to even if the item later becomes out-of-stock or upcoming, so a later checkout rejection stays legible; these check `is_upcoming` directly rather than calling this helper for price display. `stores/cart.ts`'s `addToCart` guard still uses `getProductAvailability(...).buyDisabled` (enforcement, not display, so it is unaffected by this distinction).
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `formatCurrency` (numeric display only, never for upcoming/out-of-stock products); the admin's `getAvailabilityStatus` in `features/admin/products/utils/productDisplay.ts` returns the three-state badge (Upcoming / Out of Stock / In Stock) with badge CSS classes.
- **What It Explicitly Does Not Do**: No enforcement (the backend refuses cart-add/checkout), no price formatting, no cart state.
- **Reusability Level**: High — use it instead of ad-hoc `is_upcoming`/`is_out_of_stock` checks in catalog/browsing product surfaces.
- **Edge Cases & Behavior**: `undefined` flags are treated as `false` (safe for partial fixtures); `priceVisible` is false when either flag is set, so a product that is both upcoming and out of stock still never shows a price.

---

### `decodeHtmlEntities`
- **File Location**: `/utils/index.ts`
- **Category**: Normalizer / HTML utility
- **Scope**: Shared
- **Purpose**: Safely decodes HTML character entities (named entities like `&amp;`, `&lt;`, `&quot;`, `&trade;` and numeric/hex entities like `&#39;`, `&#x27;`) in plain-text strings or object name properties.
- **Parameters & Return Value**:
  - `value: string | { name?: string } | any` — Input string or object containing a `name` string property.
  - Returns `string` — Plain text string with decoded characters.
- **Example Usage**:
  ```ts
  const title = decodeHtmlEntities('Laptops &amp; Accessories'); // "Laptops & Accessories"
  ```
- **Files or Features Currently Using It**: `<UiBreadcrumbs>`, `<CommerceProductCard>`, `<HeaderMegaMenu>`, product/category title headers, category tree nodes.
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: None.
- **What It Explicitly Does Not Do**: Does not sanitize script tags, remove HTML tags, or perform DOM parsing.
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - Safely handles `null`, `undefined`, empty values, and non-string types (returns `''`).
  - If given an object, extracts `value.name`.
  - Performs regex replacement against a map of standard HTML entities and code-point decimal/hex conversions.

---

### `formatDate`
- **File Location**: `/utils/index.ts`
- **Category**: Formatter
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: Formats a date string into a concise `D Mon, YYYY` display string (e.g., `22 Nov, 2026`).
- **Parameters & Return Value**:
  - `dateString: string | null | undefined` — Parseable date or timestamp string.
  - Returns `string` — Formatted date string (`D Mon, YYYY`), or `'N/A'` when missing or invalid.
- **Files or Features Currently Using It**: `/pages/admin/index.vue` (via `formatSaleDate` fallback), `/pages/admin/orders/index.vue`.
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.

---

### `formatCalendarDate` & `formatDateTime`
- **File Location**: `/utils/index.ts`
- **Category**: Formatter
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: `formatCalendarDate` formats `YYYY-MM-DD` date strings without local-timezone day-shift bugs; `formatDateTime` formats ISO date-time strings into `D Mon, YYYY, H:MM AM/PM` (`'N/A'` when missing or invalid).
- **Files or Features Currently Using It**: `<TrackOrderDetails>`.
- **Side Effects**: None (Pure functions).

---

### `formatRelativeTime`
- **File Location**: `/utils/index.ts`
- **Category**: Formatter
- **Scope**: Shared
- **Purpose**: Formats an instant timestamp into deterministic, human-readable English relative time wording (`Just now`, `1 minute ago`, `5 minutes ago`, `1 hour ago`, `3 hours ago`, `1 day ago`, `4 days ago`) using floor-based elapsed units.
- **Parameters & Return Value**:
  - `value: RelativeTimeInput` (`string | number | Date | null | undefined`) — ISO 8601 timestamp string (including UTC `Z` or explicit timezone offsets), valid `Date` object, or finite epoch-millisecond number.
  - `options?: FormatRelativeTimeOptions`:
    - `now?: number | Date` — Optional reference time (defaults to `Date.now()` when omitted or invalid; enables deterministic testing and reactive clock updates).
    - `fallback?: string` — Optional fallback returned for `null`, `undefined`, empty/whitespace strings, `NaN`, non-finite numbers, or unparseable inputs (defaults to `'N/A'`).
  - Returns `string` — Formatted relative time string or configured fallback.
- **Example Usage**:
  ```ts
  import { formatRelativeTime } from '@/utils';

  formatRelativeTime('2026-11-22T06:22:24.771895Z'); // e.g. "5 minutes ago"
  formatRelativeTime(timestamp, { now: currentNow.value, fallback: '' });
  ```
- **Files or Features Currently Using It**: `/pages/admin/index.vue` (Admin Dashboard Last Order card).
- **Side Effects**: None (Pure, stateless function with no Vue/Nuxt imports or API calls).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `formatDate` (`/utils/index.ts`).
- **Edge Cases & Behavior**:
  - Thresholds: `0–59s` -> `'Just now'`, `1–59m` -> `'1 minute ago'` / `'N minutes ago'`, `1–23h` -> `'1 hour ago'` / `'N hours ago'`, `>= 1d` -> `'1 day ago'` / `'N days ago'`.
  - Days is the largest supported unit (does not convert to weeks, months, or years).
  - Future timestamps / negative elapsed diffs return `'Just now'` (never negative strings).
  - Uses explicit English thresholds instead of `Intl.RelativeTimeFormat` for deterministic wording across SSR and browsers.

---

### `getSlugValidationError`
- **File Location**: `/utils/index.ts`
- **Category**: Validator
- **Scope**: Admin forms
- **Purpose**: Client-side mirror of the DRF/Django `SlugField` rule (`^[-a-zA-Z0-9_]+$`) plus a max-length check, so admin slug inputs show an error while the user types instead of after a `400` response. Uppercase passes this check; builder/step slug inputs are lowercased as typed by `lowercaseInputValue`, and the backend lowercases them on save (Backend issue #607).
- **Parameters & Return Value**:
  - `value: string` — Raw slug input (trimmed internally).
  - `maxLength?: number` — Defaults to `100` (the backend `max_length` for builder and builder-step slugs).
  - Returns `string | null` — Error message, or `null` when valid. Empty/whitespace input returns `null`; callers enforce "required" separately.
- **Files or Features Currently Using It**: `/components/admin/StepFormFields.vue`, `/components/admin/BuilderStepsAccordion.vue`, `/pages/admin/smart-builder/builders/index.vue`, `/pages/admin/smart-builder/steps/index.vue`.
- **Side Effects**: None (Pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.

---

### `lowercaseInputValue`
- **File Location**: `/utils/index.ts`
- **Category**: Input helper
- **Scope**: Admin forms
- **Purpose**: `@input` handler helper that lowercases a text input's value in place, preserving the caret/selection, and returns the lowercased value. Used where the backend stores a value lowercase (builder and builder-step slugs), so the value shown is the value saved.
- **Parameters & Return Value**:
  - `event: Event` — The `input` event; `event.target` must be an `HTMLInputElement`.
  - Returns `string` — The lowercased value, to emit or assign to the bound ref (use `:value` + `@input`, not `v-model`).
- **Example Usage**:
  ```vue
  <input :value="formSlug" @input="formSlug = lowercaseInputValue($event)" />
  ```
- **Files or Features Currently Using It**: `/components/admin/StepFormFields.vue`, `/pages/admin/smart-builder/builders/index.vue`, `/pages/admin/smart-builder/steps/index.vue`.
- **Side Effects**: Mutates the event target's `value` and selection range.
- **Accesses Browser State**: Yes (the input element from the event).
- **Performs Network Work**: No.

---

### `formatChartDateLabel`, `buildSalesTrendSeries`, `buildNewCustomersSeries`, `buildCategorySalesChartData`, `buildBrandSalesChartData`, `CATEGORY_CHART_PALETTE`, `generateMockRevenueSeries` & `parseHslChannelsToCss`
- **File Location**: `/utils/chart.ts`
- **Category**: Formatter / Data Transformer
- **Scope**: Admin Charts
- **Purpose**: Pure helpers for formatting chart axis date labels via native `Intl.DateTimeFormat`, mapping backend `SalesPerformanceDailyPoint[]` into Chart.js series (`buildSalesTrendSeries`), mapping backend `NewCustomersDailyPoint[]` into Chart.js bar chart series (`buildNewCustomersSeries`), normalizing `CategorySalesItem[]` and `BrandSalesItem[]` into sorted doughnut chart series with safe percentage shares and decoded names for `revenue` or `units` (`buildCategorySalesChartData`, `buildBrandSalesChartData`), generating Analytics mock revenue data without D3 (`generateMockRevenueSeries`), and converting space-separated Tailwind CSS HSL channels into Canvas-compatible `hsl(...)` strings (`parseHslChannelsToCss`).
- **Parameters & Return Values**:
  - `formatChartDateLabel(value: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string`
  - `buildSalesTrendSeries(dailyTrend: SalesPerformanceDailyPoint[] | null | undefined, metric: 'revenue' | 'orders'): SalesTrendSeries`
  - `buildNewCustomersSeries(dailyTrend: NewCustomersDailyPoint[] | null | undefined): NewCustomersSeries`
  - `buildCategorySalesChartData(categories: CategorySalesItem[] | null | undefined, metric: 'revenue' | 'units'): CategorySalesChartData`
  - `buildBrandSalesChartData(brands: BrandSalesItem[] | null | undefined, metric: 'revenue' | 'units'): CategorySalesChartData`
  - `generateMockRevenueSeries(days: number, referenceDate?: Date): AnalyticsRevenuePoint[]`
  - `parseHslChannelsToCss(channels: string | null | undefined, alpha?: number): string | null`
- **Files or Features Currently Using It**: `<AdminLineChart>` (`/features/admin/components/AdminLineChart.vue`), `<AdminBarChart>` (`/features/admin/components/AdminBarChart.vue`), `<AdminPieChart>` (`/features/admin/components/AdminPieChart.vue`), `/pages/admin/index.vue`, `/pages/admin/analytics/index.vue`.
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `formatCalendarDate`, `decodeHtmlEntities` (`/utils/index.ts`), `toMoney` (`/utils/order.ts`).
- **Reusability Level**: Medium (Admin visualization data & theme mapping).

---

### `isNonSquareAspect`, `isAspectRatioMismatch` & `isExceedingResolution`
- **File Location**: `/utils/imageValidation.ts`
- **Category**: Pure utility
- **Scope**: Shared image workflows (Admin Product Images, Admin Banners, Admin Product Details, upload modals, storefront image pickers)
- **Purpose**: Validates image aspect ratios (identifying non-1:1 or custom aspect ratio mismatches like 3:2) and detects whether image dimensions exceed maximum resolution thresholds (default 500px).
- **Parameters & Return Values**:
  - `isAspectRatioMismatch(width?: number | null, height?: number | null, targetWidth: number = 1, targetHeight: number = 1, tolerance: number = 0.01): boolean` — Returns `true` if width and height are valid positive numbers and aspect ratio does not match target ratio (`targetWidth / targetHeight`).
  - `isNonSquareAspect(width?: number | null, height?: number | null, targetWidth: number = 1, targetHeight: number = 1, tolerance: number = 0.01): boolean` — Alias/wrapper for `isAspectRatioMismatch`. Defaults to 1:1 check (`width !== height`).
  - `isExceedingResolution(width?: number | null, height?: number | null, maxDimension: number = 500): boolean` — Returns `true` if either valid positive `width` or `height` exceeds `maxDimension`.
- **Example Usage**:
  ```ts
  import { isNonSquareAspect, isAspectRatioMismatch, isExceedingResolution } from '@/utils/imageValidation';

  const isInvalidSquare = isNonSquareAspect(600, 400); // true (1:1 mismatch)
  const isInvalidBanner = isAspectRatioMismatch(1000, 1000, 3, 2); // true (3:2 mismatch)
  const isValidBanner = isAspectRatioMismatch(1200, 800, 3, 2); // false (3:2 match)
  const isTooLarge = isExceedingResolution(600, 400, 500); // true
  ```
- **Files or Features Currently Using It**:
  - `/pages/admin/product-images/index.vue` (Admin Product Images registry list and grid views).
  - `/pages/admin/banners/index.vue` (Admin Banners management list desktop image 3:2 ratio mismatch indicator).
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: None.
- **What It Explicitly Does Not Do**: Does not load images, extract file metadata, issue network requests, or handle Vue reactive state (metadata fetching and reactive state belong in page/component orchestrators).
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - Safely handles `undefined`, `null`, `NaN`, zero, and negative dimension values by returning `false`.
  - Only returns `true` when both dimensions are strictly positive numbers (`> 0`).

---

### `cropAndResizeSquareImage`
- **File Location**: `/utils/imageCropper.ts`
- **Category**: Canvas / Image processing utility
- **Scope**: Shared image workflows (Admin Product Images, upload modals, replacement tools)
- **Purpose**: Crops a 1:1 square region from an HTMLImageElement and resizes the output to be at most `maxOutputSize` (default 500px) using an offscreen HTML5 `<canvas>`. Produces a `File` object ready for `multipart/form-data` API submissions.
- **Parameters & Return Value**:
  - `imageSource: HTMLImageElement` — Source HTML image element containing loaded natural dimensions.
  - `options: CropOptions`:
    - `cropX: number` — Origin X coordinate in source image pixels.
    - `cropY: number` — Origin Y coordinate in source image pixels.
    - `cropSize: number` — 1:1 square dimension in source image pixels.
    - `maxOutputSize?: number` — Output resolution cap in pixels (default 500).
    - `mimeType?: string` — Image MIME type (default `'image/jpeg'`).
    - `quality?: number` — Canvas export compression quality (default `0.92`).
    - `fileName?: string` — Target `File` name string.
  - Returns `Promise<File>` — Asynchronous promise resolving to a browser `File` object.
- **Example Usage**:
  ```ts
  import { cropAndResizeSquareImage } from '@/utils/imageCropper';

  const file = await cropAndResizeSquareImage(imgElement, {
    cropX: 50,
    cropY: 0,
    cropSize: 800,
    maxOutputSize: 500
  });
  ```
- **Files or Features Currently Using It**: `/pages/admin/product-images/index.vue` (Admin product image crop & replacement modal).
- **Side Effects**: Creates offscreen DOM `<canvas>` element for export.
- **Accesses Browser State**: Yes (DOM `<canvas>`, `HTMLImageElement`, `URL.createObjectURL`).
- **Performs Network Work**: No.
- **Related Utilities**: `isNonSquareAspect`, `isExceedingResolution`.
- **What It Explicitly Does Not Do**: Does not issue HTTP network requests or perform Vue component rendering.
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - Automatically clamps crop bounding box (`safeCropX`, `safeCropY`, `safeCropSize`) within source image bounds.
  - Automatically caps final output dimensions at `maxOutputSize` (500×500px).

---

### `validateFeaturedCategoryIcon`
- **File Location**: `/utils/imageValidation.ts`
- **Category**: Validator / Image utility
- **Scope**: Category management (Admin Categories, Featured Icon upload & replacement)
- **Purpose**: Validates category featured icon files against technical specifications (allowed formats: PNG, WebP, SVG; max file size: 100KB; dimensions for PNG/WebP: square and exactly 64×64 pixels).
- **Parameters & Return Value**:
  - `file: File` — Input image file to validate.
  - Returns `Promise<IconValidationResult>` — Resolves to `{ valid: boolean; error?: string; width?: number; height?: number }`.
- **Example Usage**:
  ```ts
  import { validateFeaturedCategoryIcon } from '@/utils/imageValidation';

  const result = await validateFeaturedCategoryIcon(selectedFile);
  if (!result.valid) {
    showError(result.error);
  }
  ```
- **Files or Features Currently Using It**: `/pages/admin/categories/index.vue`, category featured icon upload modal.
- **Side Effects**: Reads file dimensions via temporary `HTMLImageElement` and revokes object URL cleanly.
- **Accesses Browser State**: Yes (`URL.createObjectURL`, `URL.revokeObjectURL`, `Image`).
- **Performs Network Work**: No.
- **Related Utilities**: `isNonSquareAspect`, `isExceedingResolution`.
- **What It Explicitly Does Not Do**: Does not upload files to server or make network calls.
- **Reusability Level**: High.

---

### `downloadUrl`, `fetchImageAsDataUrl` & `toFileDateStamp`
- **File Location**: `/utils/fileExport.ts`
- **Category**: Browser file helpers
- **Scope**: Files the user saves from the storefront (first used by the Smart Builder build sheet, #230)
- **Purpose**:
  - `downloadUrl(url, fileName)`: starts a browser download of a `data:` or `blob:` URL under `fileName` (temporary `<a download>`).
  - `fetchImageAsDataUrl(url)`: loads an image as a `data:` URL (`fetch` with `mode: 'cors'`, `credentials: 'omit'`) so it can be drawn into an exported file. Returns `null` for an empty URL, a network/CORS error, a non-OK response or a non-image body, so callers show a placeholder instead of failing.
  - `toFileDateStamp(date)`: local date as `YYYY-MM-DD`, for file names.
- **Example Usage**:
  ```ts
  import { downloadUrl, fetchImageAsDataUrl, toFileDateStamp } from '@/utils/fileExport';

  const photo = await fetchImageAsDataUrl(product.images?.[0]); // string | null
  downloadUrl(dataUrl, `pc-builder-build-${toFileDateStamp(new Date())}.png`);
  ```
- **Files or Features Currently Using It**: `/components/commerce/builder/SystemBuilderWizard.vue`, `/composables/useBuildSheetExport.ts`.
- **Side Effects**: `downloadUrl` triggers a file download.
- **Accesses Browser State**: Yes (`document`, `fetch`, `FileReader`).
- **Performs Network Work**: `fetchImageAsDataUrl` only (one GET per image; not through `useApiClient`, because it reads public image files, not API data).
- **What It Explicitly Does Not Do**: Does not render elements to images or build PDFs (see `useBuildSheetExport`).
- **Reusability Level**: High.

---

### `normalizePhone`, `isValidPhone`, `isBangladeshMobile`, `PHONE_FORMAT_MESSAGE` & the account-phone helpers
- **File Location**: `/utils/phone.ts`
- **Category**: Validator / Normalizer
- **Scope**: Storefront address forms (checkout address step, `/my-account/addresses/`) and signup (`/signup/`)
- **Purpose**: Phone handling that matches the backend. The backend (`EcommerceBackend/core/phone.py`) accepts one generic form, because it serves several storefronts. This storefront additionally requires a Bangladeshi mobile number.
- **Parameters & Return Value**:
  - `normalizePhone(value): string` — removes spaces, hyphens, dots and parentheses and keeps a leading `+`; `''` for a blank value.
  - `isValidPhone(value): boolean` — the backend rule (7-15 digits, optional `+`). Use it to decide whether a **saved** address is usable at checkout.
  - `isBangladeshMobile(value): boolean` — `01[3-9]XXXXXXXX`, optionally prefixed `880`/`+880` instead of `0`. Use it on numbers customers **enter**.
  - `PHONE_FORMAT_MESSAGE` — the error text for a number failing `isBangladeshMobile`.
  - **Account phone (`User.phone`)**, stored as `+880` and 10 digits (`+8801712345678`), asked as the 10 digits after a fixed `+880`:
    - `PHONE_PREFIX` (`+880`), `PHONE_LOCAL_LENGTH` (10), `LOCAL_PHONE_MESSAGE`.
    - `toLocalPhone(value): string` — digits only, a leading `880` and a leading `0` dropped, at most 10.
    - `isValidLocalPhone(local): boolean` — 10 digits of a mobile number (`1[3-9]XXXXXXXX`).
    - `toStoredPhone(local): string` — `+880` + the 10 digits, the value sent to the backend.
- **Example Usage**:
  ```ts
  import { normalizePhone, isBangladeshMobile, PHONE_FORMAT_MESSAGE } from '@/utils/phone';

  if (!isBangladeshMobile(form.phone)) error.value = PHONE_FORMAT_MESSAGE;
  else payload.phone = normalizePhone(form.phone);

  // Account phone (signup, admin user form): <UiPhoneInput v-model="local" />
  if (!isValidLocalPhone(local)) error.value = LOCAL_PHONE_MESSAGE;
  else payload.phone = toStoredPhone(local);
  ```
- **Files or Features Currently Using It**: `<CheckoutAddressStep>`, `/pages/my-account/addresses.vue` (address phones); `/pages/signup.vue`, `<UserFormModal>` and `/pages/my-account/index.vue` through `<UiPhoneInput>` (account phone; required at signup, optional in the admin form and the profile). Tests: `/tests/phone.test.ts`.
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.

---

### `describeSms`, `renderSampleSms`, `SMS_PLACEHOLDERS` & `SKIP_REASON_LABELS`
- **File Location**: `/utils/smsSize.ts`
- **Category**: Formatter
- **Scope**: Admin SMS templates and campaigns (`AdminSmsMessageField`, campaign page)
- **Purpose**: A client-side estimate of how the gateway counts a message: `describeSms(text)` → `{ characters, encoding: 'GSM-7' | 'Unicode', parts }` (160/153 per part in GSM-7, 70/67 in Unicode; `{ } [ ] \ ^ ~ | €` count twice). `renderSampleSms` fills `{first_name}`/`{full_name}` with "Customer". The backend's count (preview, template `size`) is the real one. `SKIP_REASON_LABELS` names the campaign skip reasons.

### `CAMPAIGN_STATUS_LABELS`, `campaignStatusVariant` & `formatCampaignTime`
- **File Location**: `/utils/smsCampaign.ts`
- **Category**: Formatter
- **Scope**: Admin SMS campaign pages
- **Purpose**: Status labels and badge variants (`DRAFT`, `SCHEDULED`, `SENDING`, `COMPLETED`, `CANCELLED`), and campaign times formatted in Dhaka time (the time a schedule is read in).

---

### `describeGatewayAnswer`, `describeSendAnswer`, `canCheckDelivery` & `smsStatusClass`
- **File Location**: `/utils/smsLog.ts`
- **Category**: Formatter
- **Scope**: Admin SMS page (`/pages/admin/sms/index.vue`)
- **Purpose**: Display helpers for the raw gateway answers stored on an SMS log.
- **Parameters & Return Value**:
  - `describeGatewayAnswer(raw)`: `{ Status: '0', Text: 'ACCEPTD' }` → `"ACCEPTD (0)"`; with Songbird's `StatusDescription` → `"REJECTD (-59): IP Not Allowed"` (left out when blank or equal to Text); other shapes → compact JSON; empty or non-object → `''`.
  - `describeSendAnswer(log)`: the same for `provider_response.send`.
  - `canCheckDelivery(log)`: `true` only for status 3 (Sent) with a gateway message ID.
  - `smsStatusClass(status)`: badge classes for Pending / Processing / Sent / Failed.
- **Files or Features Currently Using It**: `/pages/admin/sms/index.vue`. Tests: `/tests/sms-log.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `previewCategorySlug`
- **File Location**: `/utils/categorySlug.ts`
- **Category**: Formatter
- **Scope**: Admin category create form (`<CategoryFormModal>`), mock-mode `createCategory`
- **Purpose**: Show the slug the backend will generate for a category name. Mirrors Django's `slugify()`: accents dropped (NFKD, ASCII only), lowercase, characters other than letters/digits/`_`/spaces/hyphens removed, runs of spaces and hyphens collapsed to one hyphen, leading/trailing `-`/`_` trimmed.
- **Parameters & Return Value**: `previewCategorySlug(name: string): string`. Returns `''` for a name with no ASCII letters or digits.
- **Files or Features Currently Using It**: `<CategoryFormModal>` (create mode), `useCategoryService.createCategory` (mock mode). Tests: `/tests/category-slug-preview.test.ts`.
- **Side Effects**: None (pure function).
- **Accesses Browser State**: No.
- **What It Explicitly Does Not Do**: Check uniqueness. The create request sends no slug; the backend adds a number when the slug is taken, so the saved slug may differ from the preview.

---

### `PRODUCT_SORT_OPTIONS` & `DEFAULT_PRODUCT_SORT`
- **File Location**: `/utils/productSort.ts`
- **Category**: Constant
- **Scope**: Storefront product listings
- **Purpose**: The one list of sort options (`price_low`, `price_high`, `popularity`, `rating`, `latest`, `name_asc`, `name_desc`, with labels) and the default (`price_high`) sent as `ordering` to the products API.
- **Files or Features Currently Using It**: Category page and `<CommerceListingToolbar>`. Tests: `/tests/listing-components.test.ts`.
- **Side Effects**: None.
- **Accesses Browser State**: No.

---

### `daysSince`, `formatDaysAgo` & `formatReturnRate`
- **File Location**: `/utils/customerSummary.ts`
- **Category**: Formatter
- **Scope**: Admin customer details page (`<AdminCustomerSummaryCards>`)
- **Purpose**: Display helpers for `GET /api/v1/customers/{id}/summary/`.
- **Parameters & Return Value**:
  - `daysSince(date, today?)`: whole calendar days since a `YYYY-MM-DD` date; `null` for any other format.
  - `formatDaysAgo(date, today?)`: "Today", "Yesterday", "12 days ago", "4 months ago", "3 years ago"; `—` for a bad date.
  - `formatReturnRate(rate)`: `"25.0"` → `"25.0%"`; `null` → `—`.
- **Files or Features Currently Using It**: `<AdminCustomerSummaryCards>`. Tests: `/tests/customer-summary.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `mapMonthlyReport`, `monthAxisLabel` & `monthTooltipTitle`
- **File Location**: `/utils/monthlyReport.ts`
- **Category**: Mapper / Pure helpers
- **Scope**: Admin analytics month-wise charts
- **Purpose**: Maps `monthly-orders` / `monthly-signups` responses to `{ month: 'YYYY-MM', count }[]` (oldest first) and formats labels (`Dec 2026`; tooltip `December 2026 (so far)` for the unfinished month).
- **Files or Features Currently Using It**: `useSalesService.getMonthlyOrders`, `useCustomerService.getMonthlySignups`, `<AnalyticsMonthlyBarCard>`. Tests: `/tests/monthly-report.test.ts`.
- **Important Behavior to Preserve**: The last point is always the current, unfinished month.

### `ORDER_PERIOD_CARDS`, `mapOrderPeriodCounts` & `describeOrderPeriodChange`
- **File Location**: `/utils/orderPeriodCounts.ts`
- **Category**: Mapper / Pure helpers
- **Scope**: Admin orders list (`<OrderPeriodCards>`)
- **Purpose**: Maps `/api/v1/sales/reports/period-counts/` to `{ today, week, month }` (`current`, `previous`, `growthPercentage`) and words the change line ("▲ 20% vs yesterday (10)"; "New" when the previous count is 0 and there are orders; "No change" when it rounds to 0).
- **Files or Features Currently Using It**: `/components/admin/orders/OrderPeriodCards.vue`, `useSalesService.getOrderPeriodCounts`. Tests: `/tests/order-period-counts.test.ts`.
- **Important Behavior to Preserve**: The backend computes counts and growth; the frontend never recomputes them.

### `ORDER_DATE_RANGE_OPTIONS`, `orderDateRangeParams` & `parseOrderDateRange`
- **File Location**: `/utils/orderDateRange.ts`
- **Category**: Mapper / Pure helpers
- **Scope**: Admin orders list (`/admin/orders`)
- **Purpose**: The date filter presets (All Dates, Today, Yesterday, Last 3 days, This week, Last week, Last 3 weeks, This month, Last month, Last 3 months, Custom date). `orderDateRangeParams(range, { from, to }, now?)` returns the sales API's inclusive `start_date` / `end_date` (`YYYY-MM-DD`, browser local days). `parseOrderDateRange` falls back to `all` for an unknown URL value.
- **Files or Features Currently Using It**: `/pages/admin/orders/index.vue`. Tests: `/tests/order-date-range.test.ts`.
- **Important Behavior to Preserve**: Weeks start on Monday. "Last N days/weeks/months" are rolling windows that end today and include it (3 days = today and the two before; 3 weeks = 21 days; 3 months = the day after the same date three months back). Custom with From after To sends no dates. The URL keeps `range`, plus `from` / `to` for Custom.

### `PRODUCT_AVAILABILITY_OPTIONS`, `availabilityFromFlags`, `flagsFromAvailability` & `availabilityListParams`
- **File Location**: `/utils/productAvailabilityFilter.ts`
- **Category**: Mapper / Pure helpers
- **Scope**: Admin products page (`<ProductFilterBar>`); storefront category and brand pages (`<CommerceListingFilters>`)
- **Purpose**: The Availability choice (All, In stock, Out of stock, Upcoming): a select over the admin page's three flags, and a radio list on the storefront listings. `availabilityListParams(value)` gives the product list API filters for one option (In stock: `is_out_of_stock=false&is_upcoming=false`; Out of stock: `is_out_of_stock=true`; Upcoming: `is_upcoming=true`; All: none). `flagsFromAvailability(value)` turns exactly one flag on (All: none); `availabilityFromFlags(flags)` reads them back (out of stock, then in stock, then upcoming wins if several are set).
- **Files or Features Currently Using It**: `/pages/admin/products/index.vue`, `<ProductFilterBar>`, `/pages/product-category/[...slug].vue`, `/pages/brand/[slug].vue`, `<CommerceListingFilters>`. Tests: `/tests/product-availability-filter.test.ts`.
- **Important Behavior to Preserve**: In stock means neither flag set, so it also excludes upcoming (`is_out_of_stock=false&is_upcoming=false`); the URL keeps the existing `is_out_of_stock` / `is_in_stock` / `is_upcoming` parameters.

---

### `activeProductCard`, `describeAttention`, `buildProductAttentionItems` & `PRODUCT_CARD_FILTERS`
- **File Location**: `/utils/productOverview.ts`
- **Category**: Mapper / Pure helpers
- **Scope**: Admin products page (`<ProductOverviewCards>`) and dashboard (`<DashboardAttentionPanel>`)
- **Purpose**: Helpers over `GET /api/v1/products/reports/overview/`.
- **Parameters & Return Value**:
  - `PRODUCT_CARD_FILTERS`: which list filter each clickable card switches on (`total` maps to none).
  - `activeProductCard(state)`: the card whose filter is the only one on, else `null`.
  - `describeAttention(overview)`: "3 no image · 2 no brand · 7700 no warranty", or "All products complete" (`no_warranty` is reported on its own and is not part of the card total).
  - `buildProductAttentionItems(overview)`: dashboard attention items (no image, no category, no brand, no warranty, zero price, pending reviews, unanswered questions); zero or `null` counts are left out. The first three are separate items; each links to `/admin/products` already filtered (`?no_image=true`, `?no_category=true`, `?brands=0`, `?is_zero=true`). Another source adds its items in the same `AttentionItem` shape.
- **Files or Features Currently Using It**: `<ProductOverviewCards>`, `/pages/admin/products/index.vue`, `useDashboardAttention`. Tests: `/tests/product-overview.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `getProductPriceInfo`, `getEffectivePrice`, `getRegularPrice` & `formatDiscountEndsIn`
- **File Location**: `/utils/productPrice.ts`
- **Category**: Pure helpers (pricing)
- **Scope**: Storefront and admin (product mapper, cart, JSON-LD, analytics, System Builder)
- **Purpose**: One place for the discount-price rule on the client. The API keeps `current_selling_price` as the regular price and returns the price a customer pays as `effective_price`.
- **Parameters & Return Value**:
  - `getEffectivePrice(product)`: `effective_price`, else `current_selling_price`, else `price`, else 0. Use it for anything charged or displayed as "the price".
  - `getRegularPrice(product)`: the regular price, ignoring any discount.
  - `getProductPriceInfo(product)`: `{ price, originalPrice, isOnSale, discountPercent, endsAt }`; `originalPrice` is set only while a discount applies.
  - `formatDiscountEndsIn(endsAt, now?)`: "Ends in 3 days" / hours / minutes, or `null` with no end or once ended.
- **Files or Features Currently Using It**: `useProductService` (mapper: `price` is what the customer pays, `originalPrice` the regular price while on sale), `useCartService`, `utils/cartTotals.ts`, `utils/productJsonLd.ts`, `utils/analytics.ts`, the System Builder components, the product page "Ends in" text. Tests: `/tests/product-discount-price.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `buildDiscountPayload`, `SET_PRODUCT_DISCOUNT_PERMISSION` & the discount preview helpers
- **File Location**: `/utils/productDiscount.ts`
- **Category**: Pure helpers (admin)
- **Scope**: Admin discount tools (`<ProductDiscountSection>`, `<ProductBulkDiscountModal>`, `/admin/products`)
- **Purpose**: Build and check the discount request body, convert `datetime-local` text to and from ISO (browser local time), and word the previews.
- **Parameters & Return Value**:
  - `SET_PRODUCT_DISCOUNT_PERMISSION`: `product_api.set_product_discount`, the permission that gates every discount control.
  - `buildDiscountPayload(form, regularPrice?)`: `{ payload, errors }`; refuses an amount ≤ 0, a percentage ≥ 100, a flat amount not below the price (when given), a scheduled discount without both dates or with the end not after the start. A permanent discount sends no dates.
  - `localInputToIso`, `isoToLocalInput`, `describeDiscountAmount`, `describeBulkSetPreview`, `describeBulkRemovePreview`, `describeBulkSetResult`, `describeBulkRemoveResult`, `describeBlockedItem`.
  - `extractBlockedItems(err)`: the `errors.blocked` list of a failed bulk apply, else `[]`.
- **Files or Features Currently Using It**: `/pages/admin/products/index.vue`, `<ProductDiscountSection>`, `<ProductBulkDiscountModal>`. Tests: `/tests/product-discount-admin.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No (uses the browser's time zone through `Date`).

---

### `MAX_WARRANTY_LENGTH`, `describeBulkWarrantyPreview` & `describeBulkWarrantyResult`
- **File Location**: `/utils/productBulkWarranty.ts`
- **Category**: Formatter / Pure helpers
- **Scope**: Admin products page bulk warranty change (`<ProductBulkWarrantyModal>`)
- **Purpose**: Helpers for `POST /api/v1/products/bulk-update-warranty/`.
- **Parameters & Return Value**:
  - `MAX_WARRANTY_LENGTH` (100, the server limit).
  - `describeBulkWarrantyPreview(result)`: the confirmation sentence (changes, already-on-target, or "Nothing to change"; an empty target reads "no warranty").
  - `describeBulkWarrantyResult(result)`: the success toast text.
- **Files or Features Currently Using It**: `/pages/admin/products/index.vue`, `<ProductBulkWarrantyModal>`. Tests: `/tests/product-bulk-warranty.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `MAX_BULK_BRAND_PRODUCTS`, `canSelectMoreForBulkBrand`, `describeBulkBrandPreview` & `describeBulkBrandResult`
- **File Location**: `/utils/productBulkBrand.ts`
- **Category**: Formatter / Pure helpers
- **Scope**: Admin products page bulk brand change (`<ProductBulkBrandModal>`)
- **Purpose**: Helpers for `POST /api/v1/products/bulk-update-brand/`.
- **Parameters & Return Value**:
  - `MAX_BULK_BRAND_PRODUCTS` (100, the server limit) and `canSelectMoreForBulkBrand(count)`.
  - `describeBulkBrandPreview(result)`: the confirmation sentence (changes, already-on-target, or "Nothing to change").
  - `describeBulkBrandResult(result)`: the success toast text.
- **Files or Features Currently Using It**: `/pages/admin/products/index.vue`, `<ProductBulkBrandBar>`, `<ProductBulkBrandModal>`. Tests: `/tests/product-bulk-brand.test.ts`.
- **Side Effects**: None (pure functions).
- **Accesses Browser State**: No.

---

### `mapOrderDetail`, `mapOrderSummary`, `toMoney`, `calculateDeliveredRevenuePercentage`, `formatDeliveredRevenuePercentage`, `normalizeComparisonGrowth`, `normalizeOrderStatus`, `normalizePaymentStatus`, `getOrderStatusBadgeMeta`, `getAvailableOrderStatusOptions` & `resolveOrderStatusPath`
- **File Location**: `/utils/order.ts`
- **Category**: Normalizer / Mapper
- **Scope**: Storefront & Admin orders (Checkout success screen, `/my-account/` order history, `/my-account/orders/[id]/`, `/admin/`, `/admin/orders/[id]`, `/admin/orders` bulk status action)
- **Purpose**: Converts the backend storefront order contract (`BackendOrderDetail`, `BackendOrderSummary` in `/types/checkout.ts`, documented in `ZayrahLife-Backend/docs/checkout-api.md`) into the frontend `Order` model: `invoice_number` → `orderNumber`, backend `pricing.*` → `subtotal` / `shippingCharge` / `totalAmount`, address and method snapshots, and upper-case statuses (`OUT_OF_DELIVERY`) → lower-case `OrderStatus` (`out_of_delivery`). `getAvailableOrderStatusOptions` resolves valid next order status options from `GET /api/v1/sales/statuses/` (`statuses` and `transitions`) case-insensitively while preserving uppercase backend `value` strings. `resolveOrderStatusPath` does the same BFS over the `transitions` graph but to an arbitrary (possibly several-steps-away) target, since the backend's `update-status` endpoint only ever accepts one step at a time (issue #569/#820 — no bulk or skip-ahead endpoint exists): the Admin Orders bulk status action walks each selected order through every status the path returns, in order. `getOrderStatusBadgeMeta` resolves readable labels and semantic `<UiBadge>` variants for all known and fallback order statuses. Also provides safe delivered revenue percentage calculation (`calculateDeliveredRevenuePercentage`), formatting (`formatDeliveredRevenuePercentage`), and comparison growth normalization (`normalizeComparisonGrowth`) for the Admin Sales Performance report.
- **Parameters & Return Value**:
  - `mapOrderDetail(raw: BackendOrderDetail): Order` — full order with items, address snapshot, pricing and `allowedNextStatuses`. Accepts the customer order API (`shipping_address`, `shipping_method`, `customer.type`/`status`, totals grouped under `pricing`) and the admin sale API (`shipping_address_snapshot`, `shipping_method_snapshot`, `customer.customer_type`/`is_active`); an empty snapshot (`{}`) maps to `null`. Also sets `channel`, `paymentMethodCode` and `billingAddress` (from `billing_address` or `billing_address_snapshot`; `null` when the order stored none, which `<OrderDetailView>` shows as "Same as shipping address" when a shipping address exists). Tests: `/tests/order-detail-mapper.test.ts`.
  - `mapOrderSummary(raw: BackendOrderSummary): Order` — list row; `items` is empty and `itemCount` carries `item_count`.
  - `toMoney(value: number | string | null | undefined): number` — parses DRF decimal strings or JSON numbers safely into finite numbers, `0` when absent or invalid.
  - `calculateDeliveredRevenuePercentage(deliveredOrderAmount, totalRevenue): number` — computes `(delivered / total) * 100` rounded to 1 decimal place (`0` when `total <= 0` or inputs are invalid).
  - `formatDeliveredRevenuePercentage(deliveredOrderAmount, totalRevenue): string` — returns formatted percentage string (e.g., `'75%'`, `'33.3%'`, `'0%'`).
  - `normalizeComparisonGrowth(value: number | string | null | undefined): number | undefined` — returns finite numeric growth value (preserving `0`), or `undefined` when missing, empty, or invalid.
  - `normalizeOrderStatus(status)`, `normalizePaymentStatus(status)` — lower-case the backend enums.
  - `getOrderStatusBadgeMeta(status)` — returns `{ key, label, variant }` for `<UiBadge>`, formatting unexpected statuses gracefully.
  - `getAvailableOrderStatusOptions(params)` — returns `OrderStatusOption[]` with uppercase `value` strings for the current order state.
  - `resolveOrderStatusPath({ currentStatus, targetStatus, transitions }): string[] | null` — shortest sequence of uppercase single-step statuses from `currentStatus` to `targetStatus` (excludes `currentStatus`, ends with `targetStatus`); `[]` when already there, `null` when unreachable. Tests: `/tests/order-status.test.ts`.
- **Example Usage**:
  ```ts
  import { mapOrderDetail } from '@/utils/order';

  const data = await apiClient.request<BackendOrderDetail>(`/api/v1/orders/${id}/`);
  const order = mapOrderDetail(data);
  ```
- **Files or Features Currently Using It**: `useCheckoutService`, `useOrderService`, `useSalesService`, `AdminOrderActions`, `/pages/admin/index.vue`, `/pages/admin/orders/index.vue` (`resolveOrderStatusPath`, bulk status action).
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `formatCurrency` (display), `useCheckoutService`, `useOrderService`, `useSalesService`.
- **What It Explicitly Does Not Do**: Does not calculate or re-derive any total, discount or charge; every number is copied from the backend. Does not fabricate product images (items carry an empty `images` array since the order contract has none). `resolveOrderStatusPath` does not call the backend itself and does not validate that the path is still correct by the time each step actually runs (a concurrent change can still make a later step fail, which the bulk action reports per-order).
- **Reusability Level**: High within the order domain.

---

### `cartTotalPrice`, `hasUpcomingItems`, `applyFreshAvailability`, `getCartLinePricing`, `UPCOMING_CART_NOTE`
- **File Location**: `/utils/cartTotals.ts`
- **Category**: Pure logic (no Vue, no API client)
- **Scope**: Storefront cart (`/stores/cart.ts`, `<CartDrawer>`, `/pages/cart.vue`)
- **Purpose**: Keeps an upcoming product's price out of the cart. `cartTotalPrice(items)` sums price times quantity over the lines that can be ordered; an upcoming line adds nothing. `hasUpcomingItems(items)` is true when any line is upcoming (the screens then show `UPCOMING_CART_NOTE`). `applyFreshAvailability(saved, fresh)` returns a guest cart's saved product copy updated with the backend's current `is_upcoming`, `is_out_of_stock` and price; when the product is now upcoming the stored price is dropped (set to 0), so it is no longer kept in the browser; it also keeps the live `campaign` on the saved copy, dropped when the discount ends. `getCartLinePricing(product)` gives a line's display values (`paid`, the struck-through `original` only while a discount applies, and the `campaignName`); display only, the totals stay the backend's.
- **Files or Features Currently Using It**: `useCartStore` (`totalPrice`, `hasUpcomingItems`, `refreshGuestCartAvailability`), `<CartDrawer>`, the Cart page. Tests: `/tests/cart-totals.test.ts`.
- **What It Explicitly Does Not Do**: Does not call the API (the store loads the fresh product) and does not decide what is upcoming (the backend flag does). A logged-in cart needs no refresh: the backend already hides an upcoming price in the cart response.

---

### `runBulkStatusJobs`, `describeBulkBlock`, `needsPaymentDetailsToConfirm`, `BULK_STATUS_MAX_ORDERS`
- **File Location**: `/utils/orderBulk.ts`
- **Category**: Pure logic (no Vue, no API client)
- **Scope**: Admin Orders bulk status action (`/pages/admin/orders/index.vue`)
- **Purpose**: The rules of a bulk run, testable on their own. `runBulkStatusJobs` walks each order through its path one single-order call at a time; a `shouldStop` flag is checked only between orders (the order in progress is finished, the rest returned as `notProcessed`); a failure part-way records where the order was left (`Left at PROCESSING. …`) with a `retry` item that resumes from there. `describeBulkBlock` returns why Apply must be disabled (more than `BULK_STATUS_MAX_ORDERS` = 25 selected, or point-of-sale orders that must be confirmed) or `''`. `needsPaymentDetailsToConfirm(channel, path)` is true for a non-website order whose path includes `CONFIRMED`, because confirming one needs a payment method a bulk run never sends; an unknown channel is not blocked.
- **Files or Features Currently Using It**: Admin Orders page, `<OrderBulkStatusBar>`, `<OrderBulkStatusConfirmModal>`. Tests: `/tests/order-bulk.test.ts`.
- **What It Explicitly Does Not Do**: Does not resolve status paths (see `resolveOrderStatusPath`) or call the API itself; the caller passes `updateStatus`.

---

### `describeDeleteReason`, `describeSkipped`, `describeBulkDeleteBlock`, `summarizeBulkDelete`, `blockersFromPreview`, `extractDeleteBlockReasons`, `BULK_DELETE_MAX_IDS`
- **File Location**: `/utils/categoryBulkDelete.ts`
- **Category**: Pure logic (no Vue, no API client)
- **Scope**: Admin Categories bulk and single delete (`/pages/admin/categories/index.vue`, `<CategoryBulkDeleteModal>`, `<CategoryDeleteModal>`)
- **Purpose**: Wording and limits for deleting several categories at once. The backend owns the delete rule and returns `{ deleted, skipped (with reasons), not_found, counts }`; this file only words it. `describeDeleteReason(key, backendMessage?)` gives a short label for a blocking reason (`featured`, `subcategories`, `products`, `blog_posts`, `suppliers`, `builder_steps`), falling back to the backend message and then the key for an unknown one. `describeSkipped(item)` lists all of a category's labels. `describeBulkDeleteBlock(count)` returns why a selection cannot be sent (more than `BULK_DELETE_MAX_IDS` = 100) or `''`. `summarizeBulkDelete(result)` builds the message shown after deleting. `blockersFromPreview(result)` lists all the reasons from a dry run of one category (empty when it can be deleted). `extractDeleteBlockReasons(err)` lists every reason from a refused delete (`errors` of a 400), not only the first message, and is empty for any other error. Also exports the `BulkDeleteResult` types.
- **Files or Features Currently Using It**: Admin Categories page, `<CategoryBulkDeleteModal>`, `useCategoryService().bulkDeleteCategories`. Tests: `/tests/category-bulk-delete.test.ts`.
- **What It Explicitly Does Not Do**: Does not decide whether a category can be deleted and does not call the API.

---

### `buildSectionContentBlock`, `getRichTextBlockValue`, `normalizeCmsPath`, `resolveOriginFromUrl`, `isValidNavigationTargetUrl`, `normalizeInternalNavigationPath`, `resolveNavigationLink`, `sanitizeCmsHtml` & `normalizeCmsRichTextHtml`
- **File Location**: `/utils/cms.ts`
- **Category**: Mapper / Security & Pure utility
- **Scope**: Admin CMS pages, sections, navigation URL validation/resolution & storefront rich text sanitization/normalization
- **Purpose**: `buildSectionContentBlock(type, value)` wraps a section's field values into the backend's required `CmsPageSection.content` shape — a one-item array of `{ type, value }` (DRF/Wagtail `StreamField`, validated by `SectionContentField` and rejecting anything that isn't a list). `getRichTextBlockValue(value)` normalizes a `rich_text` block's stored value (`{ body, alignment }`, tolerating the legacy `content` key) to a consistent shape for both reading and writing. `normalizeCmsPath(path)` ensures a storefront/CMS path has both leading and trailing slashes (per AGENTS.md §9). `resolveOriginFromUrl(urlStr)` safely extracts the `http:`/`https:` origin from a URL string. `isValidNavigationTargetUrl(value)` validates Admin CMS Navigation targets (root-relative internal paths `/` and `http:`/`https:` URLs while blocking `//`, `\`, control characters, and unsafe schemes). `normalizeInternalNavigationPath(rawPath)` enforces trailing slashes while preserving `?query` and `#hash` fragments. `resolveNavigationLink(item, { currentOrigin })` resolves CMS slugs, internal paths, same-origin HTTP/HTTPS URLs (converted to internal `<NuxtLink>` routes), external HTTP/HTTPS URLs, and `mailto:`/`tel:` links. `sanitizeCmsHtml(rawHtml, options)` purifies backend-expanded Wagtail HTML using isomorphic DOMPurify with strict tag/attribute allowlists (`ALLOW_DATA_ATTR: false`), rejects scriptable SVG/MathML, forms, `data:` URLs, protocol-relative `//` URLs, and unsafe URI schemes (`javascript:`, `vbscript:`), hardens external `target="_blank"` links (`rel="noopener noreferrer"`), and resolves relative `/media/` image `src` attributes against `options.mediaOrigin` when provided. `normalizeCmsRichTextHtml(rawHtml)` strips genuinely empty leading, trailing, and spacer blocks (`<p><br></p>`, `<p>&nbsp;</p>`, whitespace-only paragraphs, empty `<div><br></div>`, empty headings/lists) while preserving meaningful paragraph separation, images, media, tables, and legitimate `<br>`/`&nbsp;` inside meaningful blocks, and wraps `<table>` elements in a non-double-wrapping `<div class="cms-table-wrap w-full overflow-x-auto">` scroll container.
- **Parameters & Return Value**:
  - `buildSectionContentBlock(type: SectionTypeKey, value: Record<string, any>): CmsContentBlock[]`
  - `getRichTextBlockValue(value?: RichTextBlockValue | Record<string, any> | null): { body: string; alignment: string }`
  - `normalizeCmsPath(path?: string | null): string`
  - `resolveOriginFromUrl(urlStr?: string | null): string`
  - `isValidNavigationTargetUrl(value?: string | null): boolean`
  - `normalizeInternalNavigationPath(rawPath: string): string`
  - `resolveNavigationLink(item: NavigationLinkInput, options?: ResolveNavigationLinkOptions): ResolvedNavigationLink | null`
  - `sanitizeCmsHtml(rawHtml?: string | null, options?: SanitizeCmsHtmlOptions): string`
  - `normalizeCmsRichTextHtml(rawHtml?: string | null): string`
- **Example Usage**:
  ```ts
  import { buildSectionContentBlock, getRichTextBlockValue, isValidNavigationTargetUrl, normalizeCmsPath, normalizeCmsRichTextHtml, resolveNavigationLink, resolveOriginFromUrl, sanitizeCmsHtml } from '@/utils/cms';

  const mediaOrigin = resolveOriginFromUrl(config.public.apiBase);
  const cleanHtml = normalizeCmsRichTextHtml(sanitizeCmsHtml(section.value.body, { mediaOrigin }));
  const normalized = normalizeCmsPath('about-us'); // '/about-us/'
  const isAllowed = isValidNavigationTargetUrl('/blog/'); // true
  const resolved = resolveNavigationLink({ url: 'https://bestcomputerhub.com/blog?category=news#latest' }, { currentOrigin: 'https://bestcomputerhub.com' }); // { href: '/blog/?category=news#latest', external: false }
  ```
- **Files or Features Currently Using It**: `/pages/admin/cms/pages/index.vue`, `/pages/admin/cms/navigation/index.vue`, `/components/layout/Footer.vue`, `/components/layout/FooterNavList.vue`, `/composables/useCmsService.ts` (`getPublicPageByPath`, `getPublicPageBySlug`), `/components/cms/CmsRichTextSection.vue`, `/pages/[slug].vue`, `/pages/blog/[slug].vue`.
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `CmsContentBlock` / `SectionTypeKey` / `RichTextBlockValue` (`/types/cms.ts`), `useCmsService`, `CmsRichTextSection`.
- **What It Explicitly Does Not Do**: Does not validate block field schemas per type (the backend's `SectionContentField` is authoritative) or issue API requests.
- **Reusability Level**: High (mandatory for any code building a `CmsPageSection`/`CmsSection` write payload, resolving CMS/navigation paths, or rendering CMS rich text).

---

### `normalizePublicCmsSlug`, `isCacheablePublicCmsPage`, `clonePublicCmsPage` & `createPublicCmsPageCache`
- **File Location**: `/utils/cmsPageCache.ts`
- **Category**: Cache / Normalizer utility
- **Scope**: Storefront public CMS pages (client-side only)
- **Purpose**: Provides an in-memory 1-hour (`PUBLIC_CMS_PAGE_CACHE_TTL_MS = 3,600,000` ms) TTL cache with normalized slug keys, deep-clone isolation, expired-entry cleanup, and concurrent in-flight request deduplication for `useCmsService.getPublicPageBySlug`.
- **Parameters & Return Value**:
  - `normalizePublicCmsSlug(slug: string): string` — Strips whitespace and leading/trailing slashes, safely percent-decodes, and rejects empty or traversal (`.`, `..`) slugs with a 404-tagged `Error`.
  - `isCacheablePublicCmsPage(page: unknown): page is PublicCmsPage` — Ensures non-object, `live === false`, or archived (`archived_at`) payloads are never cached.
  - `clonePublicCmsPage<T extends PublicCmsPage>(page: T): T` — Deep-clones entries on write and read to prevent accidental consumer mutations or Vue proxy leakage.
  - `createPublicCmsPageCache(options?: PublicCmsPageCacheOptions)` — Returns `{ get, set, seed, getOrFetch, clear, size, inFlightSize }` (default TTL 1 hour).
- **Files or Features Currently Using It**: `/composables/useCmsService.ts` (`getPublicPageBySlug`, `seedPublicPageCache`), `/pages/[slug].vue` (seeds hydrated SSR CMS page on client).
- **Side Effects**: Stores cached `PublicCmsPage` snapshots strictly in client in-memory `Map` (guarded by `import.meta.client` in `useCmsService.ts`; never shared across SSR requests and never uses `localStorage`, `sessionStorage`, cookies, or IndexedDB).
- **Accesses Browser State**: No persistent storage (in-memory JS `Map` on client runtime only).
- **Performs Network Work**: Delegates cache-miss fetching to caller-provided `fetcher`.
- **Related Utilities**: `normalizeCmsPath` (`/utils/cms.ts`), `useCmsService`.
- **What It Explicitly Does Not Do**: Does not cache SSR server requests, 404/error responses, non-live/archived pages, or unrelated endpoints.
- **Reusability Level**: Medium (Public CMS page caching).

---

### `getErrorStatus` / `isEndpointMissing`
- **File Location**: `/utils/apiErrors.ts`
- **Category**: Pure utility
- **Scope**: Background polling that must not hammer an endpoint the server does not have (`/composables/useVisitorPresence.ts`, `/composables/useLiveVisitors.ts`)
- **Purpose**: `getErrorStatus` reads the HTTP status off an API client error whichever shape it has (`status`, `statusCode`, `response.status`), or `null`. `isEndpointMissing` is true only for a 404, so a poll can stop after the first "no such endpoint" answer (for example the frontend deployed before its backend) while network errors and 5xx keep retrying as before.
- **Parameters & Return Value**:
  - `getErrorStatus(err: unknown): number | null`
  - `isEndpointMissing(err: unknown): boolean`

---

### `brandMarquee` (`/utils/brandMarquee.ts`)
- **Purpose**: `getMarqueeDurationSeconds(brandCount)` (#711): the home brand marquee loops in 3 seconds per brand, never less than 30 seconds, so a long brand list scrolls at the same speed as a short one.
- **Files or Features Currently Using It**: `BrandMarquee`. Tests: `/tests/home-brand-marquee.test.ts`.
- **Side Effects**: None (pure).

### `productPriceHistory` (`/utils/productPriceHistory.ts`)
- **Purpose**: `formatPriceHistoryDate(value)` (#715): "Dec 26, 2026, 10:30 AM" for the admin price history panel; empty is "N/A", an unparsable value is returned as is.
- **Files or Features Currently Using It**: `ProductPriceHistory`. Tests: `/tests/product-price-history.test.ts`.
- **Side Effects**: None (pure).

### `fetchAllPages`
- **File Location**: `/utils/fetchAllPages.ts`
- **Category**: Pure utility
- **Scope**: Pickers and lists that must offer every row of a page-numbered list endpoint (admin email campaign form's contact lists and templates, the email log's campaign filter, `useBrandService().getAllBrands()` for the home brand marquee)
- **Purpose**: Requests page 1, 2, ... (100 rows each) and follows `next` until it is empty, so options beyond the first page are not lost. Stops after 50 pages as a safety limit. A failing page rejects; the caller decides how to show it.
- **Parameters & Return Value**: `fetchAllPages<T>(fetchPage: (page, pageSize) => Promise<{ results?: T[]; next?: string | null }>, pageSize?: number, maxPages?: number): Promise<T[]>`

---

### `getSafeRedirectTarget`
- **File Location**: `/utils/redirect.ts`
- **Category**: Pure / Security utility
- **Scope**: Post-auth `?redirect=` query handling (`/pages/signup.vue`, `/pages/login.vue`)
- **Purpose**: Validates a `?redirect=` query value, which is user/attacker controlled, before it is passed to `navigateTo()` or forwarded through a cross-link. Accepts only a root-relative internal path; rejects non-strings (an array query value), protocol-relative URLs (`//evil.com`), control characters/backslashes, and absolute URLs, falling back to the caller's default instead. Deliberately narrower than `isValidNavigationTargetUrl` (`/utils/cms.ts`), which also accepts absolute `http(s)` URLs for admin-authored CMS links — this one never does, since the input here is never admin-authored.
- **Parameters & Return Value**:
  - `getSafeRedirectTarget(rawValue: unknown, fallback: string): string`
- **Example Usage**:
  ```ts
  import { getSafeRedirectTarget } from '@/utils/redirect';

  const redirectTarget = computed(() => getSafeRedirectTarget(route.query.redirect, '/account'));
  ```
- **Files or Features Currently Using It**: `/pages/signup.vue`, `/pages/login.vue`.
- **Side Effects**: None (pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `isValidNavigationTargetUrl` (`/utils/cms.ts`) — the broader, CMS-navigation counterpart.
- **What It Explicitly Does Not Do**: Does not accept absolute or protocol-relative URLs under any circumstance, unlike `isValidNavigationTargetUrl`.
- **Reusability Level**: Medium (any page reading a post-auth redirect target from the query string).

---

### `extractHomeCmsContent`
- **File Location**: `/utils/homeCmsContent.ts`
- **Category**: Pure / CMS extraction utility
- **Scope**: Homepage CMS wiring (`/pages/index.vue`)
- **Purpose**: Pulls the homepage's admin-editable content out of the dedicated `home-content` `PublicCmsPage` (a `seo_noindex` CmsPage, never the sitewide SEO target): the first `rich_text` section's body (`overviewHtml`), the first `features` section (`quickLinksHeading`/`quickLinks`, mapped to a clean `HomeQuickLinkItem[]`, dropping items with no title), and the first `announcement_marquee` section's messages (`marqueeMessages`, dropping blanks). Mirrors the archived/inactive section filtering already used by `pages/[slug].vue`'s rich-text extraction. Returns all-`null` fields for a missing/sectionless page so every consumer can fall back to its own hardcoded default — the homepage must never fail or render blank because this page is absent, unpublished, or mid-edit.
- **Parameters & Return Value**:
  - `extractHomeCmsContent(page: PublicCmsPage | null | undefined): HomeCmsContent` where `HomeCmsContent = { overviewHtml: string | null; quickLinksHeading: string | null; quickLinks: HomeQuickLinkItem[] | null; marqueeMessages: string[] | null }`.
  - `HomeQuickLinkItem = { icon: string; title: string; description: string; badge: string; url: string }`.
- **Example Usage**:
  ```ts
  import { extractHomeCmsContent } from '@/utils/homeCmsContent';

  const homeCmsContent = computed(() => extractHomeCmsContent(homeCmsPage.value));
  ```
- **Files or Features Currently Using It**: `/pages/index.vue` (feeds `overviewHtml` into the overview section's `sanitizeCmsHtml` call, and `quickLinks`/`marqueeMessages` as props into `<HomeQuickLinks>`/`<HomeAnnouncementMarquee>`).
- **Side Effects**: None (pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `sanitizeCmsHtml`, `getRichTextBlockValue` (`/utils/cms.ts`) — used together with this one's `overviewHtml` output; `pages/[slug].vue`'s own section-filtering logic, which this mirrors.
- **What It Explicitly Does Not Do**: Does not sanitize `overviewHtml` itself (the caller must still run it through `sanitizeCmsHtml`); does not read more than the first matching section of each type per page.
- **Reusability Level**: Low (homepage-specific; the section-filtering pattern is the reusable part, already independently present in `pages/[slug].vue`).

---

### `checkPasswordPolicy`
- **File Location**: `/utils/passwordPolicy.ts`
- **Category**: Pure / Validation utility
- **Scope**: Sign-up password-policy guidance (`/pages/signup.vue`)
- **Purpose**: Mirrors the backend's real `AUTH_PASSWORD_VALIDATORS` on `POST /api/v1/auth/register/` (minimum length, not-entirely-numeric, not too similar to the user's own attributes, not a commonly used password), so sign-up can show the actual policy — and pre-check the client-checkable rules — before the user submits, instead of only finding out from a generic error after a round trip (#299). The similarity and common-password rules can't be replicated client-side and are returned as non-`checkable` informational rules.
- **Parameters & Return Value**:
  - `PASSWORD_MIN_LENGTH: number` — currently `8`, matching Django's `MinimumLengthValidator` default.
  - `checkPasswordPolicy(password: string): PasswordPolicyCheck[]` where `PasswordPolicyCheck = { label: string; checkable: boolean; met: boolean }`.
- **Example Usage**:
  ```ts
  import { checkPasswordPolicy } from '@/utils/passwordPolicy';

  const checks = computed(() => checkPasswordPolicy(password.value));
  const failedCheck = checkPasswordPolicy(password.value).find((c) => c.checkable && !c.met);
  ```
- **Files or Features Currently Using It**: `/pages/signup.vue` (live checklist under the password field, and a pre-submit guard).
- **Side Effects**: None (pure function).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: None yet — available for reuse by any other password-setting form (`reset-password.vue`, `ChangePasswordForm.vue`, admin password forms) that wants the same guidance.
- **What It Explicitly Does Not Do**: Does not itself validate the password against the backend's common-password list or attribute-similarity check — those two rules are always informational only, never marked `met`.
- **Reusability Level**: Medium (currently single-consumer, but intentionally generic).

---

## 2. Central HTTP Transport & Network Helpers

### `isMockModeEnabled`
- **File Location**: `/utils/mockMode.ts`
- **Category**: Pure / Security utility
- **Scope**: Shared — every composable with a client-side mock-mode fallback
- **Purpose**: The single gate for the `?mock` query param / `techcore_mock_mode` localStorage flag. Only returns `true` in a dev build (`import.meta.dev`) — a production build can never satisfy that check, so it's dead-code-eliminated there and appending `?mock` to a live URL no longer bypasses the real backend (#298). Replaces seven identical inline copies of the same unguarded check that used to live directly in `useApiClient.ts`, `useRoleService.ts`, `usePermissionService.ts`, `useCategoryService.ts`, `useProductService.ts`, `useBrandService.ts`, and `useContentSecurityService.ts`.
- **Parameters & Return Value**:
  - `isMockModeEnabled(): boolean`
- **Example Usage**:
  ```ts
  import { isMockModeEnabled } from '@/utils/mockMode';

  const isMockMode = isMockModeEnabled();
  if (isMockMode) { return simulateApiCall<T>(url, options); }
  ```
- **Files or Features Currently Using It**: `useApiClient`, `useRoleService`, `usePermissionService`, `useCategoryService`, `useProductService`, `useBrandService`, `useContentSecurityService`.
- **Side Effects**: None (pure function; reads but never writes `window.location`/`localStorage`).
- **Accesses Browser State**: Reads `window.location.search` and `localStorage`.
- **Performs Network Work**: No.
- **Related Utilities**: `useApiClient` (the primary consumer, via its `simulateApiCall` fallback).
- **What It Explicitly Does Not Do**: Does not itself simulate any response — only decides whether a caller's own mock fallback may run.
- **Reusability Level**: High (mandatory for any new client-side mock-mode check; never re-inline the query/localStorage check directly).

---

### `useApiClient`
- **File Location**: `/composables/useApiClient.ts`
- **Category**: API/service helper
- **Scope**: Shared
- **Purpose**: Provides the central HTTP client instance wrapping Nuxt's `$fetch`. Handles relative URL construction with `apiBase`, dynamic `Bearer` access token injection, automatic 401 token refresh interceptors with single-promise deduplication, session invalidation redirects, and mock mode simulation. Supports `options.isPublic: true` to explicitly omit credentials and bypass 401 refresh/redirect logic for public endpoints (such as public CMS pages, sitemaps, and navigation).
- **Parameters & Return Value**:
  - Composable hook returning object:
    - `request<T>(url: string, options?: ApiRequestOptions): Promise<T>` — Generic request execution helper (supports `isPublic?: boolean`).
    - `isLoading: Ref<boolean>` — Reactive request pending state.
    - `errorMsg: Ref<string | null>` — Reactive error message state.
    - `isSuccess: Ref<boolean>` — Reactive request completion flag.
    - `getLoginRedirectUrl()` — Resolves return URL for post-login navigation.
- **Example Usage**:
  ```ts
  const apiClient = useApiClient();
  const data = await apiClient.request<PaginatedResponse<Product>>('/api/v1/products/', { method: 'GET' });
  ```
- **Files or Features Currently Using It**: All domain service composables (`useProductService`, `useCategoryService`, `useBrandService`, `useBlogService`, `useUserService`, `useRoleService`, `usePermissionService`, `useRequestLogService`, `useContentSecurityService`, `useAuthStore`).
- **Side Effects**: Modifies cookies (`access_token`, `refresh_token`, `auth_user`), triggers router navigation on 401 unrecoverable session expiry, displays error toasts on failed token negotiation.
- **Accesses Browser State**: Reads/writes cookies via `useCookie`, inspects `window.location.search` and `localStorage` for mock mode flags.
- **Performs Network Work**: Yes (`$fetch`).
- **Related Utilities**: `extractErrorMessage`, `toastError`, `useAuthStore`.
- **What It Explicitly Does Not Do**: Does not own search/filter debouncing (debouncing belongs in composables/components), does not format domain-specific request/response models.
- **Reusability Level**: High (Mandatory central HTTP transport).
- **Edge Cases & Behavior**:
  - Automatically appends `Bearer ` prefix if missing.
  - Prevents recursive refresh loops when `/api/v1/auth/refresh/` fails.
  - Shares a single `refreshPromise` across concurrent 401 failures to prevent redundant refresh network calls.

---

### `create_user` & `create_customer_profile`
- **File Location**: `/composables/useApiClient.ts`
- **Category**: Other (Mock/Demo entity generator)
- **Scope**: Shared / Mock system
- **Purpose**: Atomic helper functions to instantiate and persist mock user entities and linked customer profile records in `localStorage` when running in isolated mock mode.
- **Parameters & Return Value**:
  - `create_user(data: { full_name: string; email: string; phone?: string; role?: 'customer' | 'admin' | 'staff' }): UserEntity`
  - `create_customer_profile(userEntity: UserEntity): CustomerProfileEntity`
- **Example Usage**:
  ```ts
  const user = create_user({ full_name: 'John Doe', email: 'john@example.com' });
  const profile = create_customer_profile(user);
  ```
- **Files or Features Currently Using It**: Mock authentication and checkout simulation handlers.
- **Side Effects**: Writes to `localStorage` (`techcore_mock_users2`, `techcore_mock_customers2`).
- **Accesses Browser State**: Yes (`localStorage`).
- **Performs Network Work**: No.
- **Related Utilities**: `useApiClient`.
- **What It Explicitly Does Not Do**: Does not interact with Django REST Framework backend endpoints.
- **Reusability Level**: Low (Isolated mock system use).

---

## 3. Notification & Error Processing Helpers

### `extractErrorMessage`
- **File Location**: `/composables/useToast.ts`
- **Category**: Normalizer / Validator
- **Scope**: Shared
- **Purpose**: Intelligently inspects API error objects, response payloads (`detail`, `message`, `error`, `non_field_errors`, field error maps), and status codes to extract clean, user-friendly error strings. Masks HTTP 500 server errors and filters out raw `FetchError` strings or request URLs.
- **Parameters & Return Value**:
  - `err: any` — Caught error object or response payload.
  - `fallbackMessage = 'An unexpected error occurred.'` — Default message string if no specific message is found.
  - Returns `string` — Safe, human-readable error string.
- **Example Usage**:
  ```ts
  try {
    await productService.createProduct(payload);
  } catch (err) {
    const message = extractErrorMessage(err, 'Failed to save product.');
  }
  ```
- **Files or Features Currently Using It**: `handleApiError`, `useApiClient`, `useProductService`, `useCategoryService`, `useBrandService`, `useBlogService`, `useUserService`, `useRoleService`, `usePermissionService`, `useRequestLogService`, `useContentSecurityService`.
- **Side Effects**: None.
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `handleApiError`, `toastError`.
- **What It Explicitly Does Not Do**: Does not trigger toast notifications directly (returns the parsed message string).
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - Returns `'An unexpected server error occurred. Please try again.'` for status >= 500.
  - Returns `'You do not have permission to perform this action.'` for status 403 when no payload message exists.
  - Formats field error maps (e.g. `{ email: ["Already exists"] }` -> `"email: Already exists"`).
  - Rejects strings starting with `[GET]`, `[POST]`, `FetchError:`, or HTTP/HTTPS URLs.

---

### `handleApiError`
- **File Location**: `/composables/useToast.ts`
- **Category**: API/service helper
- **Scope**: Shared
- **Purpose**: Combines error message extraction via `extractErrorMessage` and automatic toast notification display via `toastError` in a single helper function.
- **Parameters & Return Value**:
  - `err: any` — Caught error object or response payload.
  - `fallbackMessage = 'An unexpected error occurred.'` — Default message string.
  - Returns `string` — Displayed error message.
- **Example Usage**:
  ```ts
  try {
    await categoryApi.saveCategory(data);
  } catch (err) {
    handleApiError(err, 'Could not save category.');
  }
  ```
- **Files or Features Currently Using It**: Admin CRUD page action handlers, form submission handlers across storefront and admin views.
- **Side Effects**: Triggers error toast notification (`vue-sonner`).
- **Accesses Browser State**: Yes (DOM toast rendering).
- **Performs Network Work**: No.
- **Related Utilities**: `extractErrorMessage`, `toastError`.
- **What It Explicitly Does Not Do**: Does not re-throw the error (returns message string).
- **Reusability Level**: High.

---

### `toastSuccess`, `toastError`, `toastInfo`, `toastWarning`, `useToast`
- **File Location**: `/composables/useToast.ts`
- **Category**: Browser/runtime helper
- **Scope**: Shared
- **Purpose**: Direct global toast notification helpers wrapping `vue-sonner`.
- **Parameters & Return Value**:
  - `(message: string, options?: ToastOptions)` — Display toast message with optional configuration.
  - `useToast()` returns object with all notification functions.
- **Example Usage**:
  ```ts
  toastSuccess('Product created successfully.');
  ```
- **Files or Features Currently Using It**: Forms, auth workflows, shopping cart actions, admin CRUD actions, global route guards.
- **Side Effects**: Renders toast notification on screen.
- **Accesses Browser State**: Yes (DOM).
- **Performs Network Work**: No.
- **Reusability Level**: High.

---

## 4. Pagination, Search & Data Streaming Helpers

### `useInfinitePagination`
- **File Location**: `/composables/useInfinitePagination.ts`
- **Category**: Composable / Route/query helper
- **Scope**: Shared (Storefront & Admin)
- **Purpose**: Reusable stateful composable orchestrating paginated data loading, debounced search (`refDebounced` 300ms), item deduplication via custom key extractor, page-by-page fetching, and infinite-scroll sentinel integration.
- **Parameters & Return Value**:
  - `options: UseInfinitePaginationOptions<T>` — Configuration object:
    - `fetcher: (params) => Promise<PaginatedResponse<T>>` — Page fetcher function.
    - `search?: MaybeRef<string>` — Reactive search input ref.
    - `extraParams?: MaybeRef<Record<string, any>>` — Reactive extra filters.
    - `pageSize?: number` — Page size (defaults to 10).
    - `dedupeKey?: (item: T) => string | number` — Deduplication key extractor.
    - `autoFetch?: boolean` — Whether to fetch page 1 automatically (defaults to `true`).
    - `debounceMs?: number` — Search debounce delay (defaults to 300ms).
  - Returns reactive object:
    - `items: Ref<T[]>` — Accumulated items list.
    - `totalCount: Ref<number>` — Total record count.
    - `currentPage: Ref<number>` — Active page index.
    - `hasMore: Ref<boolean>` — Whether subsequent pages exist.
    - `isLoading: Ref<boolean>` — First page loading state.
    - `isFetchingNextPage: Ref<boolean>` — Subsequent page loading state.
    - `error: Ref<string | null>` — Error message string.
    - `loadNextPage()` — Triggers loading next page.
    - `resetAndFetch()` — Clears items and fetches page 1.
- **Example Usage**:
  ```ts
  const { items, hasMore, isFetchingNextPage, loadNextPage } = useInfinitePagination({
    fetcher: (params) => brandService.getBrandsList(params),
    search: searchQuery,
    pageSize: 10
  });
  ```
- **Files or Features Currently Using It**: `<UiInfiniteScroll>`, Admin grid views, paginated filter option selectors across admin and storefront.
- **Side Effects**: Triggers async API fetch calls.
- **Accesses Browser State**: No direct window references (reactive refs).
- **Performs Network Work**: Yes (delegates to fetcher).
- **Related Utilities**: `<UiInfiniteScroll>`, `<UiPagination>`.
- **What It Explicitly Does Not Do**: Does not render UI markup or handle discrete numbered page buttons (numbered page buttons use `<UiPagination>`).
- **Reusability Level**: High.
- **Edge Cases & Behavior**:
  - Automatically resets to page 1 when `search` or `extraParams` reactive values change (debounced by `debounceMs`).
  - Deduplicates incoming items using `dedupeKey` to prevent duplicate key rendering warnings in Vue lists.

---

### `useRowSelection`
- **File Location**: `/composables/useRowSelection.ts`
- **Category**: Composable / Admin list selection
- **Scope**: Admin (checkbox row selection for tabular list pages)
- **Purpose**: Generic checkbox row selection over the current page/list only (no cross-page "select all"). Ids kept as strings; `isAllSelected`/`isSomeSelected` follow whichever items are currently in the passed `Ref<T[]>`, so selection auto-recomputes as that list changes (new page, filter, refetch).
- **Parameters & Return Value**:
  - `useRowSelection<T extends { id: string | number }>(items: Ref<T[]>)` →
    - `selectedIds: Ref<string[]>`
    - `isAllSelected: ComputedRef<boolean>`, `isSomeSelected: ComputedRef<boolean>` (for a header checkbox's `indeterminate` state)
    - `toggleSelectAll()`, `toggleSelect(id)`, `clearSelection()`
- **Example Usage**:
  ```ts
  const { selectedIds, isAllSelected, toggleSelectAll, toggleSelect, clearSelection } = useRowSelection(orders);
  ```
- **Files or Features Currently Using It**: `/pages/admin/orders/index.vue` (bulk order status action).
- **Side Effects**: None.
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Related Utilities**: `features/admin/categories/composables/useCategorySelection.ts` — a bespoke, pre-existing equivalent for the Categories page, left as-is rather than migrated.
- **What It Explicitly Does Not Do**: Does not persist selection across a page, filter or view-mode change (the owning page must clear it on those, since the ids would otherwise point at rows no longer shown); does not support "select all across every page."
- **Reusability Level**: High — reach for this instead of a page-local copy for any new admin list page needing row checkboxes.

---

## 5. Admin Modal & URL Navigation Helpers

### `useAdminModalState`
- **File Location**: `/composables/useAdminModalState.ts`
- **Category**: Composable / Route/query helper
- **Scope**: Admin
- **Purpose**: Synchronizes admin CRUD dialog state (Create/Edit/View/Delete) directly with route query parameters (`?modal=create`, `?modal=edit&id=15`). Provides unified dismissal, entity resolution by ID, boolean visibility flags, and automatic keyboard Escape key closing.
- **Parameters & Return Value**:
  - `options?: UseAdminModalStateOptions<T>`:
    - `modalParam?: string` — Query param key for mode (defaults to `'modal'`).
    - `idParam?: string` — Query param key for ID (defaults to `'id'`).
    - `getItems?: MaybeRef<T[]> | ((id) => Promise<T | null>)` — Item lookup source.
    - `closeOnEscape?: boolean` — Enable Escape key listener (defaults to `true`).
  - Returns state object:
    - `activeMode: ComputedRef<ModalMode | null>`
    - `activeId: ComputedRef<string | number | null>`
    - `activeEntity: Ref<T | null>`
    - `isOpen`, `isCreate`, `isEdit`, `isView`, `isDelete`: Computed boolean flags.
    - `openCreate()`, `openEdit(id)`, `openView(id)`, `openDelete(id)`, `closeModal()`: Navigation functions.
- **Example Usage**:
  ```ts
  const { isOpen, isEdit, activeEntity, closeModal } = useAdminModalState({
    getItems: (id) => productService.getProductById(id)
  });
  ```
- **Files or Features Currently Using It**: All Admin list pages and CRUD modals (`<UserFormModal>`, `<RoleFormModal>`, Product/Category/Brand CRUD modals).
- **Side Effects**: Modifies browser URL query parameters via Vue Router.
- **Accesses Browser State**: Listens to global window `keydown` events for Escape key.
- **Performs Network Work**: Optional async entity resolution via `getItems`.
- **Related Utilities**: `<UiAdminModal>`.
- **What It Explicitly Does Not Do**: Does not render modal markup or handle form field validation directly.
- **Reusability Level**: High (Mandatory admin CRUD standard).

---

## 6. Authentication & Permission Helpers

### `useAdminPermissions`
- **File Location**: `/composables/useAdminPermissions.ts`
- **Category**: Permission/authentication helper
- **Scope**: Admin
- **Purpose**: Centralized authorization composable enforcing Django REST Framework RBAC permission checks against the user permission set returned by `GET /api/v1/users/me/`. Evaluates route access, sidebar visibility, and action controls (Create/Edit/Delete buttons).
- **Parameters & Return Value**:
  - Composable hook returning:
    - `isSuperadmin: ComputedRef<boolean>` — True if user has `is_superuser` or `is_superadmin`.
    - `userPermissions: ComputedRef<string[]>` — Array of normalized permission codenames.
    - `hasPermission(perm: string | string[] | null): boolean` — Evaluates specific permission.
    - `canViewModule(keyOrRoute: string): boolean` — Check module view access.
    - `canCreateInModule(keyOrRoute: string): boolean` — Check create action access.
    - `canEditInModule(keyOrRoute: string): boolean` — Check edit action access.
    - `canDeleteInModule(keyOrRoute: string): boolean` — Check delete action access.
    - `ADMIN_MODULES` — Module configuration registry mapping routes to permission codenames.
- **Example Usage**:
  ```ts
  const { canCreateInModule, hasPermission } = useAdminPermissions();
  if (canCreateInModule('products')) { /* render Create Product button */ }
  ```
- **Files or Features Currently Using It**: Admin layout sidebar (`/layouts/admin.vue`), global auth middleware (`/middleware/auth.global.ts`), admin action buttons across all admin feature modules.
- **Side Effects**: None.
- **Accesses Browser State**: Reads Pinia `useAuthStore` state.
- **Performs Network Work**: No.
- **Related Utilities**: `useAuthStore`, `auth.global.ts`.
- **What It Explicitly Does Not Do**: Does not replace backend security checks (DRF backend remains authoritative security boundary).
- **Reusability Level**: High (Mandatory admin authorization standard).
- **Edge Cases & Behavior**:
  - Permissions are strictly non-transitive (having `change_product` does not imply `delete_product`).
  - Superadmins (`is_superuser` / `is_superadmin`) bypass permission checks.
  - Normalizes permission strings by checking full codenames (`product_api.add_product`) and short names (`add_product`).

---

### `useCategoryPermissions`
- **File Location**: `/composables/useCategoryPermissions.ts`
- **Category**: Permission helper / Domain-specific wrapper
- **Scope**: Admin
- **Purpose**: Single place for the category-specific permission predicates (view/create/edit/delete, plus the menu/featured toggle pairs), built on top of `useAdminPermissions().hasPermission()`. Extracted so the admin Categories List/Grid view (`pages/admin/categories/index.vue`) and the drill-down view (`<CategoryDrillDown>`) share one implementation instead of each re-deriving its own (the old `<CategoryTreeNode>` duplicated these predicates locally before it was deleted).
- **Parameters & Return Value**:
  - Composable hook returning:
    - `canViewCategory` / `canCreateCategory` / `canEditCategory` / `canDeleteCategory: ComputedRef<boolean>`.
    - `canMarkCategoryAsMenu` / `canRemoveCategoryFromMenu: ComputedRef<boolean>` and `canToggleCategoryMenu(cat: Category): boolean` (picks whichever of the two applies to that category's current `show_in_menu`/`is_menu` state).
    - `canMarkCategoryAsFeatured` / `canRemoveCategoryFromFeatured: ComputedRef<boolean>` and `canToggleCategoryFeatured(cat: Category): boolean` (same pattern, for `is_featured`).
- **Example Usage**:
  ```ts
  const { canEditCategory, canToggleCategoryMenu } = useCategoryPermissions();
  if (canToggleCategoryMenu(category)) { /* show the toggle-menu action */ }
  ```
- **Files or Features Currently Using It**: `pages/admin/categories/index.vue`, `<CategoryDrillDown>`.
- **Side Effects**: None.
- **Accesses Browser State**: No (delegates entirely to `useAdminPermissions`).
- **Performs Network Work**: No.
- **Related Utilities**: `useAdminPermissions`.
- **What It Explicitly Does Not Do**: Does not define new permission codenames; it only composes `useAdminPermissions().hasPermission()` with category-specific logic (which codename pair applies, and which of a pair applies to a given category's current state).
- **Reusability Level**: High (mandatory for any category view with row-level actions, per AGENTS.md's "never create custom role logic").

---

### `parseJwt`
- **File Location**: `/stores/auth.ts`
- **Category**: Pure utility / Authentication helper
- **Scope**: Shared
- **Purpose**: Local standalone helper parsing base64url encoded JWT access/refresh token strings to extract token payload claims without external dependencies.
- **Parameters & Return Value**:
  - `token: string` — JWT token string.
  - Returns `object | null` — Decoded JSON payload object or `null` if invalid.
- **Files or Features Currently Using It**: `useAuthStore`.
- **Side Effects**: None.
- **Accesses Browser State**: Uses `atob()` and `decodeURIComponent()`.
- **Performs Network Work**: No.
- **Reusability Level**: Medium.

---

## 7. Storefront Category & Mega Menu Helpers

### `useMegaMenu`
- **File Location**: `/composables/useMegaMenu.ts`
- **Category**: Composable / Domain service helper
- **Scope**: Storefront
- **Purpose**: Provides a module-level cached category tree loader for storefront header mega-menus. Manages demand-driven single-parent child category fetching (`GET /api/v1/categories/children/?ids=`), request deduplication (`inFlightRequests`), and shared state across header flyout panels.
- **Parameters & Return Value**:
  - Composable hook returning:
    - `getChildren(parentId: string | number): Category[]` — Retrieve cached child categories.
    - `hasLoadedChildren(parentId: string | number): boolean` — Check if loaded.
    - `isLoadingChildren(parentId: string | number): boolean` — Check if fetching.
    - `ensureChildren(parentId: string | number): Promise<Category[]>` — Lazily load children.
- **Example Usage**:
  ```ts
  const { ensureChildren, getChildren } = useMegaMenu();
  await ensureChildren(parentCategoryId);
  const subCategories = getChildren(parentCategoryId);
  ```
- **Files or Features Currently Using It**: `<HeaderMegaMenu>`, `<HeaderCategorySubmenu>`.
- **Side Effects**: Updates module-scoped reactive caches (`childrenByParentId`, `loadedParentIds`).
- **Accesses Browser State**: No.
- **Performs Network Work**: Yes (`useApiClient`).
- **Related Utilities**: `useCategoryService`.
- **Reusability Level**: High (Storefront header navigation).

---

### `useAnalytics`
- **File Location**: `/composables/useAnalytics.ts`
- **Category**: Composable / Analytics
- **Scope**: Storefront (no-op on `/admin/*`)
- **Purpose**: Pushes typed GA4 events (`/types/analytics.ts`) to the Google Tag Manager `dataLayer`. GA4 itself is configured inside the GTM container — see `/docs/analytics/google-tag-manager.md`.
- **Parameters & Return Value**: Returns `trackPageView`, `trackViewItemList`, `trackSelectItem`, `trackViewItem`, `trackAddToCart`, `trackRemoveFromCart`, `trackViewCart`, `trackBeginCheckout`, `trackAddShippingInfo`, `trackPurchase`, `trackSearch`, `trackLogin`, `trackSignUp`.
- **Example Usage**:
  ```ts
  import { useAnalytics } from '@/composables/useAnalytics';

  const { trackViewItem } = useAnalytics();
  trackViewItem(product);
  ```
- **Files or Features Currently Using It**: `plugins/tag-manager.ts`, `stores/cart.ts`, `<CommerceProductCard>`, `<HomeProductSection>`, `<LayoutHeader>` (search), shop / category / brand / product / cart / checkout / login / signup pages.
- **Side Effects**: `window.dataLayer.push`; `trackPurchase` stores the last 20 tracked order numbers in `localStorage` (`analytics_tracked_orders`) to send each `purchase` once.
- **Accesses Browser State**: `window.dataLayer`, `window.location`, `document.title`, `localStorage`.
- **Performs Network Work**: No (GTM sends the hits).
- **Related Utilities**: `/utils/analytics.ts`, `/plugins/tag-manager.ts`.
- **What It Explicitly Does Not Do**: Needs no Nuxt context (safe in stores and after `await`). Does nothing on the server, on admin routes, or when `NUXT_PUBLIC_GTM_ID` is unset. Never sends personal data. Never computes cart totals: `value` is only sent from backend totals (`add_shipping_info`, `purchase`).
- **Reusability Level**: High (Storefront).

---

### `productToAnalyticsItem`, `cartItemToAnalyticsItem`, `orderItemToAnalyticsItem`, `isTrackedPath` & `ANALYTICS_CURRENCY`
- **File Location**: `/utils/analytics.ts`
- **Category**: Mapper / Analytics
- **Scope**: Storefront analytics
- **Purpose**: Map `Product`, `CartItem` and `OrderItem` to GA4 `AnalyticsItem` (SKU as `item_id`, falling back to the product ID; decoded names, brand, category; backend price). `isTrackedPath(path)` returns `false` for `/admin` routes. `ANALYTICS_CURRENCY` is `'BDT'`.
- **Files or Features Currently Using It**: `useAnalytics`, `plugins/tag-manager.ts`.
- **Side Effects**: None (Pure functions).
- **Accesses Browser State**: No.
- **Performs Network Work**: No.
- **Reusability Level**: Medium (analytics only).

---

### `useBuildSheetExport`
- **File Location**: `/composables/useBuildSheetExport.ts`
- **Category**: Composable / File export
- **Scope**: Storefront (Smart Builder "Save your build", #230)
- **Purpose**: Saves a rendered element as a PDF, JPG or PNG file. `exportElement(element, format, baseFileName)` waits for the element's images, renders it at 2× with `html-to-image` (`toPng` / `toJpeg` at 0.95 quality) and downloads `<baseFileName>.<format>`; for `pdf` it places the JPEG on a single A4 portrait page with `jspdf`, full width, scaled down and centred when the element is taller than the page (rows are never split across pages). `exportingFormat` is a `ref<BuildSheetFormat | null>` the caller sets while a file is being made.
- **Example Usage**:
  ```ts
  const { exportingFormat, exportElement } = useBuildSheetExport();
  exportingFormat.value = 'pdf';
  try {
    await exportElement(sheetEl, 'pdf', 'pc-builder-build-2026-12-06');
  } finally {
    exportingFormat.value = null;
  }
  ```
- **Files or Features Currently Using It**: `/components/commerce/builder/SystemBuilderWizard.vue`.
- **Side Effects**: Triggers a file download.
- **Accesses Browser State**: Yes (DOM rendering, `getComputedStyle`).
- **Performs Network Work**: No (images must already be `data:` URLs or same-origin; see `fetchImageAsDataUrl`).
- **Important Behavior to Preserve**: `html-to-image` and `jspdf` are dynamic imports, so they load only on the first save and stay out of the page bundle. The element needs a solid background colour (it becomes the JPEG background) and must not carry its own off-screen offset (put that on a wrapper).
- **Reusability Level**: Medium (any element; built for the build sheet).

---

### `parseAttributeSelections`, `attributeSelectionsToQuery`, `mergeAttributeSelectionsIntoQuery`, `toggleAttributeSelection`, `countAttributeSelections`, `attributeSelectionsKey`, `appendAttributeParams` & `ATTRIBUTE_QUERY_PREFIX`
- **File Location**: `/utils/attributeFilters.ts`
- **Category**: Pure helpers / URL ↔ filter state
- **Scope**: Storefront attribute filters (#246)
- **Purpose**: Convert between the attribute filter URL format `attr_<attribute-slug>=<value-slug>,<value-slug>` and `AttributeSelections` (`Record<attributeSlug, valueSlug[]>`, `/types/attribute.ts`). `parseAttributeSelections(route.query)` drops invalid slugs and empty groups; `attributeSelectionsToQuery` sorts keys and values so URLs are stable; `mergeAttributeSelectionsIntoQuery` replaces only `attr_*` keys; `toggleAttributeSelection` returns a new object (never mutates); `attributeSelectionsKey` is an order-independent key for change detection and request de-duplication; `appendAttributeParams` adds the params to an outgoing `URLSearchParams`.
- **Example Usage**:
  ```ts
  const selections = ref(parseAttributeSelections(route.query));
  selections.value = toggleAttributeSelection(selections.value, 'ram-type', 'ddr5');
  router.replace({ query: mergeAttributeSelectionsIntoQuery(route.query, selections.value) });
  ```
- **Files or Features Currently Using It**: `useProductService.getProductsList`, `useAttributeService.getAttributeFacets`, `/pages/product-category/[...slug].vue`.
- **Side Effects**: None (pure functions). Tested in `/tests/attribute-filters.test.ts`.
- **What It Explicitly Does Not Do**: No API calls and no Vue state. Never decides which values match: OR within one attribute and AND across attributes is applied by the backend.
- **Reusability Level**: High (any listing that filters by attributes).

---

## 8. Domain Service Composables Summary

| Composable Service | Primary Domain Responsibility | Endpoint Scope | Key Responsibilities & Normalizations |
| :--- | :--- | :--- | :--- |
| `useProductService` | Products & Images | `/api/v1/products/`, `/api/v1/products/categories/`, `/api/v1/products/top-selling/`, `/api/v1/products/reports/restock-insight/`, `/api/v1/product-images/`, `/api/v1/product-images/summary/` | Product list queries (including boolean `is_zero` filter), bulk product category lookup (`getProductsCategories` & `mergeProductCategories` by `product_ids` or `slugs`), brand ID filtering (`brands`), attribute filtering (`filters.attributes` sent as `attr_<slug>=<values>`), product detail `attributes` (grouped per attribute), price mapping (`current_selling_price`), primary image fallback, top-selling products report (`getTopSellingProducts` with `days` query parameter), restock insight report (`getRestockInsight(days, coverDays)` — a rule-based (sales velocity vs. stock) at-risk list, not an AI prediction), product image summary statistics (`getProductImageSummary`), boolean filters (`is_high_resolution`, `is_ratio_mismatch`), trailing slashes, bulk product image uploads, direct image replacement (`replaceProductImage`). Exposes `mapProductResponse` (raw `ProductListSerializer`/`ProductDetailSerializer` payload → frontend `Product`) for reuse by other services consuming the same product shape (e.g. `useSystemBuilderService.getStepProducts`). |
| `useProductImageReplace` (`/composables/useProductImageReplace.ts`) | Admin Direct Image Replacement | `/api/v1/product-images/{id}/replace-image/` (via `useProductService.replaceProductImage`) | Encapsulates `product_api.change_productimage` check, file-picker ref/trigger, image MIME validation, duplicate-submission lock (`isReplacingImage`, `replacingImageId`), toast feedback, and `onSuccess` refresh callback; reused by `<ProductImageGallery>` and `/pages/admin/product-images/index.vue`. |
| `useAttributeService` | Product Attributes & Filter Facets | `/api/v1/attributes/`, `/api/v1/attribute-values/`, `/api/v1/products/attribute-facets/` | Admin attribute CRUD (`getAttributesPage`, `getAttribute`, `createAttribute`, `updateAttribute`, `deleteAttribute`); attribute values (`getAttributeValuesPage` filtered by `attribute`, `getOrCreateAttributeValue` — the backend returns the existing value when one matches ignoring case, spaces, hyphens and underscores, `updateAttributeValue`, `deleteAttributeValue`). Deletes are refused by the backend (400) while an active product uses the value or attribute. Public `getAttributeFacets({ categories, brands, search, attributes })` (`isPublic: true`, unpaginated `AttributeFacet[]` with backend counts) uses the same scope as the product list. Types in `/types/attribute.ts`. |
| `useReviewService` | Product Reviews | `/api/v1/products/{id}/reviews/`, `/api/v1/products/{id}/review-summary/`, `/api/v1/products/{id}/review-eligibility/`, `/api/v1/reviews/`, `/api/v1/reviews/{id}/`, `/api/v1/reviews/{id}/approve/`, `/api/v1/reviews/{id}/reject/` | `getProductReviews(productId, { page, page_size })` (paginated; sent with the session so the customer's own Pending review is included), public `getReviewSummary(productId)` (`isPublic: true`, average and count over approved reviews), `getReviewEligibility(productId)` (authenticated; `{ can_review, reason: 'NOT_PURCHASED' | 'ALREADY_REVIEWED' | null }`), `createReview({ product, rating, title, body })` (authenticated; requires an order of the product; created Pending). Admin: `getAdminReviewsPage({ page, page_size, search, status, rating, product })` and `getAdminReview(id)` (`review_api.view_review`), `approveReview(id)` (`approve_review`), `rejectReview(id)` (`reject_review`). Reviewer is `{ id, full_name }` only. Types in `/types/review.ts`. |
| `useProductQuestionService` | Product Questions | `/api/v1/products/{id}/questions/`, `/api/v1/product-questions/`, `/api/v1/product-questions/{id}/`, `/api/v1/product-questions/{id}/answer/`, `/api/v1/product-questions/{id}/publish/`, `/api/v1/product-questions/{id}/hide/` | Storefront: `getProductQuestions(productId, { page, page_size })` (paginated; sent with the session so the signed-in asker's own Pending questions are included), `askProductQuestion(productId, { question, name?, email?, phone? })` (open to guests, who send a name and an email or phone; rate-limited, `429`). Admin: `getAdminQuestionsPage({ page, page_size, search, status, source, product })` and `getAdminQuestion(id)` (`view_productquestion`), `createStaffQuestion({ product, question, answer, display_order })` (`add_`; published at once), `updateQuestion(id, { question, answer, display_order })`, `answerQuestion(id, answer)` (publishes), `publishQuestion(id)`, `hideQuestion(id)` (`change_`), `deleteQuestion(id)` (`delete_`). Types in `/types/productQuestion.ts`. |
| `useCategoryService` | Categories & Tree | `/api/v1/categories/`, `/api/v1/categories/tree/`, `/api/v1/categories/{id-or-slug}/price-range/`, `/api/v1/categories/counts/` | Category hierarchy tree traversal, sibling-level accordion expansion (`expandedCategoryIds`), demand-driven lazy child batching, breadcrumb path construction (`getCategoryPath`), category price range fetching (`getCategoryPriceRange`), batched per-category product/subcategory counts (`getCategoryCounts(ids)`, called only for categories currently on screen — never merged into the list/tree/roots responses), trailing slashes. |
| `useBrandService` | Brands | `/api/v1/brands/`, `/api/v1/brands/category/{category_id}/`, `/api/v1/brands/{id or slug}/price-range/`, `/api/v1/brands/{id or slug}/categories/` | Brand listing, active status filtering, brand CRUD operations, category-specific brand listing (`getBrandsByCategory`), the brand's real price range (`getBrandPriceRange`), categories holding the brand's products (`getCategoriesByBrand`), brand response mapping. Both new reads fall back to mock-derived values when the request fails. |
| `useBlogService` | Blog Posts, Categories & Tags | `/api/v1/blog/posts/`, `/api/v1/blog/posts/{id}/tags/`, `/api/v1/blog/posts/categories/`, `/api/v1/blog/posts/most-viewed/`, `/api/v1/blog/tags/`, `/api/v1/blog/tags/{id}/fix-name/`, `/api/v1/blog/posts/{id}/categories/`, `/api/v1/blog/posts/{id}/categories/{cat_id}/` | Blog post queries by tag/category/author, post detail by ID/slug, per-post tags lookup by ID or slug (`getBlogPostTags`), paginated blog categories (`getBlogCategories`), paginated most viewed blog posts (`getMostViewedBlogPosts`), blog post category assignment (`assignBlogPostCategories`), blog post category removal (`removeBlogPostCategory`), blog tag CRUD operations, inappropriate tag detection (`isBlogTagInappropriate`), and backend tag name fixing (`fixBlogTagName`). |
| `useUserService` | Users & Staff | `/api/v1/users/` | User account listing, staff management, user CRUD, self-profile updates (`updateSelfProfile` via `PATCH /api/v1/users/me/` typed with `UpdateSelfProfilePayload`), password changes, status updates. |
| `useCustomerService` | Customer Accounts | `/api/v1/customers/`, `/api/v1/customers/reports/overview/` | Paginated customer account list queries, customer type filtering (`WEBSITE`, `POS`, `FACEBOOK`), active status filtering (`is_active`), search queries, trailing slashes. `convertToStaff(id)` turns a customer account into staff (`POST /api/v1/customers/{id}/convert-to-staff/`). `getMySmsPreferences()` / `updateMySmsPreferences(optOut)` are the signed-in customer's promotional SMS opt-out (`/api/v1/customers/me/sms-preferences/`); `setSmsMarketingOptOut(id, optOut)` is the staff version (`PATCH /api/v1/customers/{id}/`). `getCustomersOverview()` returns the aggregate overview report (`repeat_rate`, `repeat_customers`, `conversion_rate`, etc.) used by `<AdminCustomersOverviewCard>` on `/admin/customers` and reused as-is for Admin Analytics' Retention Rate stat — no separate retention endpoint exists or is needed. |
| `useAnalyticsService` | Visitor Presence & GA4 Reporting | `/api/v1/analytics/heartbeat/`, `/api/v1/analytics/live-visitors/`, `/api/v1/analytics/traffic/` | `recordHeartbeat(sessionId)` (public POST, storefront-only, see `useVisitorPresence`), `getLiveVisitors()` (staff GET, used by `useLiveVisitors`'s poll), `getTrafficReport(days)` (staff GET; reads the backend's GA4 "not configured" response — a 503 with `configured: false` — as normal data, never throwing for that case). Types in `/types/admin.ts` (`LiveVisitorsReport`, `TrafficReport`). |
| `useRoleService` | Roles & Groups | `/api/v1/roles/` (Django Groups) | Role/Group listing, RBAC role CRUD, permission assignments. |
| `usePermissionService` | Permissions Matrix | `/api/v1/permissions/` | Fetches available backend permissions and content types for RBAC role matrix pickers. |
| `useRequestLogService` | Security Audit Logs | `/api/v1/request-logs/` | Security and request log entry filtering and listing for audit views. |
| `useEmailVerification` | Email Verification | `/api/v1/auth/email-verification/status/`, `/api/v1/auth/email-verification/request/` | Shared reactive email verification status checking (`fetchStatus`, `resetStatus`) and resend verification email request (`resendEmail`). |
| `usePhoneVerificationHistory` | Phone Verification (staff) | `/api/v1/phone-verifications/` | `getHistory(userId, page, pageSize)`: read-only history of the codes sent to one account, with a status per code. Needs `sms_api.view_phoneverification`. |
| `usePhoneVerification` | Phone Verification | `/api/v1/auth/phone-verification/request/`, `/api/v1/auth/phone-verification/confirm/` | `requestCode()` sends the SMS code, `confirmCode(code)` checks it; both throw, with the backend's message in `errorMessage`. Exports `PHONE_CODE_LENGTH` (6) and `PHONE_CODE_RESEND_SECONDS` (120). Status comes from `phone_verified` on the profile. |
| `useContentSecurityService` | CSP & Security Rules | `/api/v1/content-security/*` | Keyword, domain, hidden content, redirect, and HTML tag security rules management. |
| `useCartService` | Shopping Cart | `/api/v1/cart/items/` | Add item, remove item, update item quantity, list cart items. |
| `useCustomerAddressService` | Customer Addresses | `/api/v1/customer-addresses/` | Paginated saved-address list (`getCustomerAddresses`), single address detail (`getCustomerAddress`), create (`createCustomerAddress`), partial update (`updateCustomerAddress`, PATCH), and delete (`deleteCustomerAddress`, DELETE). Typed by `CustomerAddress` / `CreateCustomerAddressPayload` / `UpdateCustomerAddressPayload`. |
| `useCheckoutService` | Checkout | `/api/v1/checkout/validate/`, `/api/v1/checkout/confirm/`, `/api/v1/orders/{id}/` | `validateCheckout` returns the backend `CheckoutValidateResponse` (`is_valid`, `cart`, `pricing`, `shipping`, `errors`) — the only source of checkout totals; `createOrder` posts `CheckoutConfirmPayload` (address, method, `idempotency_key`, optional `notes`; COD only, key also sent as `Idempotency-Key` header) and returns the mapped `Order`; `generateIdempotencyKey` (one UUID per attempt). Contracts in `/types/checkout.ts`, mapping via `/utils/order.ts`. |
| `useOrderService` | Customer Orders | `/api/v1/orders/`, `/api/v1/orders/{id}/`, `/api/v1/orders/{id}/cancel/` | Unpaginated own-order list (`mapOrderSummary`), order detail (`mapOrderDetail`), cancel (returns `{ id, status, message }`; callers refetch the order). |
| `useSalesService` | Sales & Public Order Tracking | `/api/v1/sales/`, `/api/v1/sales/{id}/`, `/api/v1/sales/statuses/`, `/api/v1/sales/reports/performance/`, `/api/v1/sales/reports/by-category/`, `/api/v1/sales/reports/by-brand/`, `/api/v1/sales/recent/`, `/api/v1/sales/track/{invoice_number}/` | Admin sales management, dashboard sales performance/category/brand reports (`getSalesPerformance`, `getSalesByCategory`, `getSalesByBrand`), dashboard recent orders (`getRecentOrders`), and public unauthenticated invoice tracking (`trackOrderByInvoice` with `isPublic: true` and `mapTrackedOrder` validation/normalization). |
| `useShippingService` | Shipping Configuration & Storefront Options | `/api/v1/shipping/methods/`, `/api/v1/shipping/zones/`, `/api/v1/shipping/zones/available/`, `/api/v1/shipping/rates/`, `/api/v1/shipping/options/` | Admin CRUD for methods, zones and rates; storefront `getAvailableZones()` (active delivery areas, unpaginated `AvailableShippingZone[]`) and `getShippingOptions(addressId)` (typed `ShippingOptionsResponse`: resolved `zone`, `cart_subtotal`, priced `options[]` — all charges computed by the backend; throws on 400 so the backend message can be shown). |
| `useOrderNotificationService` | Order Notification Recipients (admin) | `/api/v1/email/order-notification-recipients/` | Paginated recipient list (`search`, `is_active`, `page`, `page_size`), create, PATCH update (incl. pause/resume via `is_active`), delete (backend soft delete). The backend decides when alerts are sent (sale created on any channel; customer or staff cancellation). Typed by `/types/order-notification.ts`. |
| `useSmsService` | SMS gateway (admin) | `/api/v1/sms-logs/`, `/api/v1/sms-logs/send-test/`, `/api/v1/sms-logs/{id}/check-status/` | Paginated SMS log (`search` on recipient or gateway message ID, `status` 1-4, `page`, `page_size`), staff test send (`phone`, `message` up to `MAX_TEST_SMS_LENGTH` = 480; sent in the background, so the returned log starts Pending) and per-SMS delivery report. Typed by `/types/sms.ts`; display helpers in `/utils/smsLog.ts`. Also the SMS templates (`getSmsTemplates`, `createSmsTemplate`, `updateSmsTemplate`, `deleteSmsTemplate`: `/api/v1/sms-templates/`) and campaigns (`getSmsCampaigns`, `getSmsCampaign`, `createSmsCampaign`, `updateSmsCampaign`, `previewSmsCampaign`, `sendSmsCampaign(id, scheduledAt?)`, `cancelSmsCampaign`, `testSendSmsCampaign`: `/api/v1/sms-campaigns/`); the log list takes `campaign`. Campaign helpers in `/utils/smsCampaign.ts`, SMS size estimate in `/utils/smsSize.ts`. Also imported contact lists (`getSmsContactLists`, `getSmsContacts`, `previewSmsImport`, `createSmsContactList`, `appendSmsContacts`, `deleteSmsContactList`: `/api/v1/sms-contact-lists/`, a CSV or Excel `.xlsx` `file` (first sheet) or pasted `text` sent as multipart, preview before import, `consent_confirmed` required) and the do-not-message list (`getSmsDoNotMessage`, `addSmsDoNotMessage`, `removeSmsDoNotMessage`: `/api/v1/sms-do-not-message/`). A campaign's audience is `ALL`, `SELECTED` or `NONE` (lists only) plus `contact_lists`; `audienceLabel` in `/utils/smsCampaign.ts` words it. UI: `AdminSmsImportModal`, `AdminSmsContactsModal`. |
| `useEmailService` | Email gateway (admin) | `/api/v1/email-logs/`, `/api/v1/email-logs/send-test/`, `/api/v1/email-templates/`, `/api/v1/email-campaigns/`, `/api/v1/email-contact-lists/`, `/api/v1/email-do-not-message/`, `/api/v1/email/unsubscribe/` | Mirrors `useSmsService`, minus anything SMS-only (no delivery-report check, no sender type, no GSM-7 size). Paginated email log (`search` on recipient, subject or gateway message ID; `status` 1-4; `email_type`; `provider`; `campaign`), staff test send (`recipient`, optional `subject`/`body`, defaulted on the server; sent in the background, so the returned log starts Pending). Typed by `/types/email.ts`; display helpers in `/utils/emailLog.ts`. Also templates (`getEmailTemplates`, `createEmailTemplate`, `updateEmailTemplate`, `deleteEmailTemplate`, `previewEmailTemplate` — renders a sample subject/body server-side, sends and saves nothing) and campaigns (`getEmailCampaigns` — `status` is an exact-match filter, never comma-joined, unlike the log's; `getEmailCampaign`, `createEmailCampaign`, `updateEmailCampaign`, `previewEmailCampaign`, `sendEmailCampaign(id, scheduledAt?)`, `cancelEmailCampaign` — there is no delete, a campaign is cancelled and stays as a record — `testSendEmailCampaign(id, email)`). Campaign status labels, audience wording, time formatting, progress math, the summary period type/options and failure-rate/overdue formatting are reused directly from `/utils/smsCampaign.ts` (the two campaigns' relevant fields and the 1-4 status values are structurally identical, so nothing is duplicated); `smsStatusClass` from `/utils/smsLog.ts` is reused the same way. The one campaign-specific thing that does differ is the skip-reason set (`email_api.constants.SkipReason`: `NO_EMAIL`/`INVALID_EMAIL` instead of SMS's phone-shaped reasons), labeled in `/utils/emailCampaign.ts`'s `EMAIL_SKIP_REASON_LABELS`. Campaigns currently sending are polled by `useOngoingEmailCampaigns` (twin of `useOngoingSmsCampaigns`), surfaced by `AdminEmailOngoingBanner` (in `AdminEmailTabs`) and a sidebar badge in `layouts/admin.vue`. Also imported contact lists (`getEmailContactLists`, `getEmailContacts`, `previewEmailImport`, `createEmailContactList`, `appendEmailContacts`, `deleteEmailContactList`: a CSV/.xlsx `file` or pasted `text` as multipart, no leading-zero concept) and the do-not-email list (`getEmailDoNotMessage`, `addEmailDoNotMessage`, `removeEmailDoNotMessage`). `getEmailUnsubscribeStatus`/`confirmEmailUnsubscribe` back the public storefront `/unsubscribe/` page (GET reads the token's address without changing anything; POST applies it). Both are `isPublic: true`, so a signed-in visitor's token is never sent and an invalid link cannot trigger the client's 401 sign-out. |
| `useCmsService` | Public & Admin CMS Operations | `/api/v1/cms/pages/`, `/api/v1/cms/pages/{slug}/` (admin, authenticated), `/api/v1/cms/public/pages/?slug=`/`?path=` (public, anonymous), `/api/v1/cms/public/navigation/{key}/`, `/api/v1/cms/*` | Public page lookup (`getPublicPageBySlug`, `getPublicPageByPath`) goes through the anonymous `/api/v1/cms/public/pages/` endpoint — never `/api/v1/cms/pages/{slug}/`, which is the authenticated admin management read and 401s for an anonymous caller (issue #637) — backed by a client-only 1-hour (3,600,000 ms) in-memory cache (`/utils/cmsPageCache.ts`) with in-flight deduplication and SSR hydration seeding (`seedPublicPageCache`), plus public navigation, sections, revisions, media, redirects, and sitemap operations. |
| `useSystemBuilderService` | Smart Builder (PC/CC Builder) | `/api/v1/system-builder/builders/`, `/api/v1/system-builder/builder-steps/`, `/api/v1/system-builder/builder-step-groups/`, `/api/v1/system-builder/builder-step-categories/` | Admin CRUD + reorder for builders, steps and step-category mappings; step groups: `getBuilderStepGroups(builderId?)` (all, one request), `getBuilderStepGroupsPage(params)` (paged, for `/admin/smart-builder/step-groups`), `getBuilderStepGroup(id)`, create/update/delete. Public storefront reads: `getPublicBuilderSteps(builderSlug)` (`GET /builders/{slug}/steps/`, active ordered steps, unpaginated array) and `getStepProducts(builderSlug, stepSlug, params)` (`GET /builders/{builder_slug}/steps/{step_slug}/products/`, backend-resolved eligible products; maps raw results through `useProductService().mapProductResponse` and normalizes the DRF envelope to `PaginatedResponse<Product>`). Types in `/types/system-builder.ts`. |
| `useStepCategoryReorder` | Admin Step Categories page | `POST /api/v1/system-builder/builder-step-categories/{id}/reorder/` (via `useSystemBuilderService`) | Reorder state for the Step Categories page: order snapshot, drag/Up/Down moves, discard, save, row drag attrs/classes. Takes the page refs; see the component inventory. Parsers shared with the page live in `/features/admin/smart-builder/stepCategoryHelpers.ts`. |
| `useSupplierService` | Suppliers (Accounting, admin) | `/api/v1/suppliers/` | Full CRUD (`getSuppliersPage`, `getSupplier`, `createSupplier`, `updateSupplier`, `deleteSupplier` — soft delete) over vendor records: name, contact, payment terms (`cod`/`credit`/`prepaid`, lower-cased from backend `COD`/`CREDIT`/`PREPAID`), credit days (15/30/45, only valid with `credit`). Does **not** yet expose the backend's `categories` M2M field (deferred, see `component-inventory.md`). First piece of the Accounting module (admin panel roadmap Tier 4, item 17); feeds the Purchases page (item 16). Note: the real endpoint is `/api/v1/suppliers/` (the DRF router registers `suppliers` once, mounted directly under `v1/` — it is **not** doubled as `/api/v1/suppliers/suppliers/`); the same single-segment pattern holds for Chart of Accounts (`/api/v1/chart-of-accounts/`, not `/api/v1/accounts/chart-of-accounts/`), Transactions (`/api/v1/transactions/`) and Purchases (`/api/v1/purchases/`) — verify against the backend's `urls/__init__.py` + `urls/v1.py` rather than assuming a prefix. Types in `/types/supplier.ts`. |
| `useChartOfAccountService` | Chart of Accounts (Accounting, admin) | `/api/v1/chart-of-accounts/` | Full CRUD (`getAccountsPage`, `getAccount`, `createAccount`, `updateAccount`, `deleteAccount` — soft delete) over the ledger's account hierarchy: code (backend-generated), name, account type (`ASSET`/`LIABILITY`/`EQUITY`/`REVENUE`/`EXPENSE`), parent, description, active flag. `account_type` and `parent` are create-only in the UI — the list/detail serializers return `parent` as a display string, never an id, so Edit shows them read-only rather than guess a prefill. Does **not** yet expose the backend's `set-opening-balance` action or the create-time `opening_balance`/`opening_date`/`opening_contra_account_id` fields (deferred, see `component-inventory.md`). Second piece of the Accounting module (admin panel roadmap Tier 4, item 14); feeds Transactions (item 15) and Purchases (item 16). Types in `/types/chartOfAccount.ts`. |
| `useTransactionService` | Transactions / journal entries (Accounting, admin) | `/api/v1/transactions/` | Full lifecycle (`getTransactionsPage`, `getTransaction`, `createTransaction`, `updateTransaction`, `deleteTransaction` — draft-only, `postTransaction` — `POST .../post/`, draft→posted, irreversible) over manual double-entry journal entries: date, type, reference, description, and ≥2 debit/credit lines against the Chart of Accounts. Unlike `useChartOfAccountService`, every line's account comes back as a full nested object (id/code/name/account_type) on every read, so there is no create-only-field restriction here. Third piece of the Accounting module (admin panel roadmap Tier 4, item 15); feeds Purchases (item 16), whose confirm/cancel actions reuse this service's `create_transaction`/`post_transaction` pair server-side. Types in `/types/transaction.ts`. |
| `useProductVariantService` | Purchases line-item picker (Accounting, admin); read-only | `/api/v1/product-variants/` | Read-only lookup (`getVariantsPage` only — no create/update/delete) over product variants: product name, variant name, SKU, color, size, and a backend-annotated `current_stock`. Searches `sku`/`color`/`size`/`product__name` per the backend's `search_fields`; filterable by `product` id (not yet used by any caller). Deliberately minimal — full variant management belongs to a future, separate Products/Inventory admin feature, not Purchases. Types in `/types/productVariant.ts`. |
| `usePurchaseService` | Purchases (Accounting, admin) | `/api/v1/purchases/` | Full lifecycle (`getPurchasesPage`, `getPurchase`, `createPurchase`, `updatePurchase`, `deletePurchase` — draft-only, `confirmPurchase(id, payload?)` — `POST .../confirm/`, `cancelPurchase(id)` — `POST .../cancel/`) over supplier purchases with a Draft → Confirmed → Cancelled lifecycle: supplier, optional funding account, date, invoice number (backend auto-generates if blank), discount/tax/notes, and line items (product variant, quantity, unit cost). `subtotal_amount`/`total_amount` are always backend-computed from the saved items — never sent by the client. Fourth and final piece of the Accounting module Phase 1 build (admin panel roadmap Tier 4, item 16); confirm posts a transaction via `useTransactionService`'s server-side counterpart and creates `InventoryMovement` rows, so a confirmed/cancelled purchase always has a linked transaction readable through `useTransactionService`. Types in `/types/purchase.ts`. |

---

## 9. Inventory Maintenance & Updating Guidelines

1. **Consult Before Creating**: Always inspect this document and search `/composables/` and `/utils/` before introducing new utility functions or composables.
2. **Reuse & Extend Existing Utilities**: Prefer extending existing helpers (e.g. `extractErrorMessage`, `useInfinitePagination`, `useAdminModalState`) over creating duplicate or overlapping implementations.
3. **Updating the Inventory**: When a new reusable utility function or composable is created, modified, or renamed, update `/docs/agent-context/utility-inventory.md` accordingly.
4. **Authoritative Code Principle**: If code and documentation diverge, the application source code is the authoritative source of truth.

### `fetchStatusMeta`, `formatWatchPrice`, `formatDelta`, `deltaClass` & `formatFetchedAt`
- **File Location**: `/utils/priceWatchDisplay.ts`
- **Category**: Domain presentation helper (pure)
- **Scope**: Admin (competitor price insights)
- **Purpose**: Presentation for competitor price data (issue #542). `fetchStatusMeta(status)` → chip label/class for every fetch outcome (`OK`/`NO_PRICE`/`BLOCKED`/`NOT_FOUND`/`PARSE_ERROR`/`NETWORK_ERROR`, `null` → "Not fetched yet"). `formatWatchPrice(value)` renders a backend decimal **or `—` when missing** — a blocked/stale/never-fetched competitor has no price and must never read as `Tk 0` or any invented amount. `formatDelta(row)` / `deltaClass(row)` format the backend-computed `delta`/`delta_percent` (negative = competitor undercut us) — values are displayed, never recalculated. `formatFetchedAt` renders the fetch age.
- **Files or Features Currently Using It**: `/admin/price-insights/` page (comparison table + history).
- **Side Effects**: None (Pure functions). **Related Utilities**: `formatDecimalCurrency` (with `fallback: '—'`), `formatRelativeTime`.
- **What It Explicitly Does Not Do**: No arithmetic on prices beyond formatting; no fetching.
- **Reusability Level**: High for price-watch surfaces.

### `companySettings` (`/utils/companySettings.ts`) & `useCompanySettingsService`
- **Purpose**: Form helpers for the company details the backend prints on invoices and email footers (#702). `buildCompanySettingsPatch(stored, form)` returns only the trimmed fields that changed (empty when nothing changed, so Save stays disabled); `validateCompanyLogoFile(file)` pre-checks PNG/JPEG and the 2 MB limit (the backend stays the authority). `useCompanySettingsService` reads and updates `/api/v1/company-settings/` and uploads or removes the logo.
- **Files or Features Currently Using It**: `/admin/settings/company/` page.
- **Side Effects**: None in the utility (pure functions); the service performs API calls. Tests: `/tests/company-settings.test.ts`.
- **What It Explicitly Does Not Do**: No resolution of fallbacks (the backend returns the `effective` values), no invoice rendering.
- **Reusability Level**: Admin company settings only.

### `orderInvoice` (`/utils/orderInvoice.ts`)
- **Purpose**: Pure helpers for the order invoice PDF the backend generates (#689): `getOrderInvoiceKind` / `getOrderInvoiceLabel` (pending and cancelled are an order summary, every other status an invoice, mirroring the backend), `getOrderInvoiceFileName`, `getOrderInvoicePath`.
- **#709**: also `getOrderPackingSlipPath`, `getOrderPackingSlipFileName` and the `OrderDocument` type; `useOrderInvoice(scope, kind)` takes `kind` `'invoice'` (default) or `'packing-slip'`.
- **Files or Features Currently Using It**: `useOrderInvoice`, `OrderInvoiceButtons`. `useOrderInvoice` also exposes `fetchPdf`, `downloadBlob` and `printBlob` so `OrderInvoicePreviewModal` (#704) loads the PDF once and reuses it.
- **Side Effects**: None (pure functions).
- **What It Explicitly Does Not Do**: No fetching, no PDF rendering.
- **Reusability Level**: High for any order surface.

### Order detail helpers (`/utils/order.ts`, #690)
- **Purpose**: `canCustomerCancelOrder(status)` (only `pending`), `getOrderProgress(status)` (done/current/upcoming steps of the normal flow; empty for cancelled and returned), `getPaymentMethodLabel(code)` (`COD` becomes "Cash on Delivery"). `mapOrderDetail` now also reads the customer API's grouped `pricing` totals (before, a customer's totals mapped to 0) and the item `variantName`.
- **Files or Features Currently Using It**: `OrderDetailView`, `/my-account/orders/[id]`.
- **Side Effects**: None (pure functions). Tests: `/tests/order-detail-view.test.ts`.

### `orderList` (`/utils/orderList.ts`)
- **Purpose**: Pure helpers for the customer order list at `/my-account/orders` (#691): `getOrderStatusFilterOptions` (only statuses present, with counts), `filterOrdersByStatus`, `paginateOrders` (client-side, 10 per page, page clamped), `getPaymentStatusLabel` (`collected` reads "Paid").
- **Files or Features Currently Using It**: `/my-account/orders`. Tests: `/tests/customer-order-list.test.ts`.
- **Side Effects**: None (pure functions).
- **What It Explicitly Does Not Do**: No fetching; the backend order list is not paginated, so paging happens in the browser.

### `brandProductCount` (`/utils/brandProductCount.ts`)
- **Purpose**: `getBrandProductCount(brand)` for the Products column on `/admin/brands` (#697): the API's `product_count`, else mock-mode `productCount`, else 0. The cell used to read only `productCount`, so every real brand showed 0.
- **Files or Features Currently Using It**: `/admin/brands`. Tests: `/tests/brand-product-count.test.ts`.
- **Side Effects**: None (pure function).

---

### Campaign helpers (`campaignPhaseLabel`, `getCampaignActions`, `buildCampaignPayload`, `getCountdown`, …)
- **File Location**: `/utils/campaign.ts`
- **Category**: Pure helpers (admin and storefront)
- **Scope**: Sales campaigns (`/admin/campaigns`, `/campaign/[slug]`, product badges)
- **Purpose**: Labels and badge classes for a phase, skip-reason wording, `campaignBadgeText(name, percent)`, which actions to show per phase and permission (an ended or cancelled campaign offers only `unlink`: its payload is just `banners` and `cms_page`), the form state and request body (`buildCampaignPayload(form, phase)` sends only the editable fields for a `LIVE` campaign), `datetime-local` ⇄ ISO, `extractCampaignConflicts(err)` (the 400 `errors.conflicts`), `getCountdown(endsAt, now)`, and `bannerPickerLabel(banner)` (a readable banner name for the campaign picker: title, else subtitle or button text, with the placement; a banner with no text falls back to its image file name).
- **Never does**: work out a phase from the clock or a discounted price; the backend owns both.
- **Files or Features Currently Using It**: the admin campaign pages, `<CampaignCountdown>`, `ProductCard`, `RelatedProductCard`, `/pages/product/[slug].vue`. Tests: `/tests/campaign-utils.test.ts`.

### `collectRichTextBlocks`
- **File Location**: `/utils/cms.ts`
- **Purpose**: The visible rich-text blocks of a public page's sections (skips archived/inactive sections and blocks empty after sanitizing). Extracted from `/pages/[slug].vue`; also used by `/pages/campaign/[slug].vue`.

---

### `parseListingOrdering` / `parseListingPage`
- **Exact File Location**: `/utils/listingQuery.ts`
- **Purpose**: Read the shared listing state from a route query: `ordering` (or legacy `sort`) restricted to `PRODUCT_SORT_OPTIONS`, else `DEFAULT_PRODUCT_SORT`; `page` as a positive integer, else 1.
- **Files or Features Currently Using It**: Brand page (`/brand/[slug]/`).
- **Important Behavior to Preserve**: Pure; imports `productSort.ts` with the `.ts` extension so `node --test` can load it.

---

### `buildListingLocation` / `withTrailingSlash`
- **Exact File Location**: `/utils/listingLocation.ts`
- **Purpose**: Location for `router.replace` that changes only the query of a listing page while keeping the trailing slash. A query-only location is rebuilt from the route params, which drops the slash on a single-param route such as `/brand/:slug` (a catch-all keeps it).
- **Files or Features Currently Using It**: Brand page (`/brand/[slug]/`). Tests: `/tests/brand-trailing-slash-not-found.test.ts`.
- **Important Behavior to Preserve**: Pure; always returns the path with exactly one trailing slash and carries the hash.

---

### `flattenCategoryTree` / `categoryIndentClass`
- **Exact File Location**: `/utils/categoryTree.ts`
- **Purpose**: Order a flat category list whose entries carry `parent` (as returned by `GET /api/v1/brands/{id}/categories/`) depth first, and map a depth to a Tailwind left margin (capped at `ml-9`).
- **Files or Features Currently Using It**: Brand page "Categories" filter.
- **Important Behavior to Preserve**: An entry whose parent is missing from the list is a root; cycles cannot loop.

---

### `BRAND_SORT_OPTIONS`, `parseBrandSort` & `getBrandOrderingParam`
- **Exact File Location**: `/features/admin/brands/utils/brandDisplay.ts`
- **Purpose**: The admin brands sort selector: its three options (`display_order` default, `name`, `-product_count`), parsing of the `?ordering=` URL value (unknown falls back to the default) and the API `ordering` value (none for the default; `name,id` and `-product_count,name,id` carry a tie-break).
- **Files or Features Currently Using It**: `<BrandFilterBar>`, `/pages/admin/brands/index.vue`. Tests: `/tests/brand-sort-order.test.ts`.
- **Important Behavior to Preserve**: Drag-and-drop re-ordering is only allowed for the default sort; `useBrandService` re-sorts by display order on the client only when no `ordering` is sent.

---

### `getStorefrontBrandUrl`
- **Exact File Location**: `/features/admin/brands/utils/brandDisplay.ts`
- **Purpose**: The storefront page of a brand (`/brand/{slug}/`), or `null` for an inactive brand, whose page returns 404 because the storefront hides it.
- **Files or Features Currently Using It**: Admin brands list row actions and grid card ("View on Storefront" link).
- **Important Behavior to Preserve**: Trailing slash; `null` when `is_active === false`.

---

### `buildBrandAttentionItems`
- **Exact File Location**: `/utils/brandOverview.ts`
- **Purpose**: Dashboard "Needs attention" item from `GET /api/v1/brands/summary/`: "Brands with no products" (`without_products`), linking to `/admin/brands?no_product=true`. A zero or missing count adds nothing.
- **Files or Features Currently Using It**: `useDashboardAttention` (fetched only with `product_api.view_brand`, independently of the product source).
- **Important Behavior to Preserve**: Same `AttentionItem` shape as `buildProductAttentionItems`; the link opens the brands page with the filter already on.
