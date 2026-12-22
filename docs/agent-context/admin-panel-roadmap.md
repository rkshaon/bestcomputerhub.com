# Admin Panel Roadmap & Feature Audit

## Purpose

This file is the living record of the admin-panel audit performed on 2026-12-22 (functional vs. mock classification of every `/admin/*` route) and the improvement plan that came out of it. It exists so future work on the admin panel starts from a known baseline instead of re-discovering the same gaps.

## Update Protocol — read this before touching the Roadmap section

- When a Roadmap item is completed (its PR is merged to `main`), change its **Status** to `Done`, fill in **PR** and **Completed**, and leave the item in place — do not delete it. Completed items are the project's track record, not clutter.
- When a Roadmap item is partially done, or the approach changed from what's written here, update its **Notes** line to say so, but keep the title and don't rewrite history.
- When a future audit (of this panel or a re-check of these items) finds new gaps, append a new numbered item in the relevant tier (or a new "Tier 4" if the gap doesn't fit) — don't rewrite or renumber existing items.
- When a Roadmap item turns out to need a backend change, link the backend issue (repo `KrystalSoftwareBangladesh/Ecommerce-Backend`) in its Notes line once filed.
- The **Audit Snapshot** below is a point-in-time classification and will go stale as items are completed — don't edit it in place; instead, when a page's classification changes, note the change in that item's Roadmap entry. Only replace the whole snapshot if a new full re-audit is done, and date the new one.

---

## Audit Snapshot — 2026-12-22

Every page under `/pages/admin/` was classified by whether its data/actions are wired to a real backend endpoint (confirmed against the Django backend, `ZayrahLife-Backend` / `KrystalSoftwareBangladesh/Ecommerce-Backend`) or hardcoded/fabricated in the frontend.

### Functional (51 routes) — real backend data confirmed
Dashboard (`/admin`); Catalog (`/admin/products` + detail, `/admin/categories` + featured, `/admin/attributes`, `/admin/inventory`, `/admin/product-images`); Orders (`/admin/orders` + detail, `/admin/order-notifications`); Customers (`/admin/customers` + detail); Content (`/admin/cms/*`, `/admin/blog/posts`, `/admin/blog/tags`, `/admin/banners`, `/admin/placements`); Communications (`/admin/email/*`, `/admin/sms/*`); Product Q&A (`/admin/product-questions`); Users & Roles (`/admin/users`, `/admin/roles`, `/admin/profile`); Smart Builder (`/admin/smart-builder/*`); Shipping (`/admin/shipping/*`); `/admin/content-security` (a real, distinct feature from the fake `/admin/security` below); `/admin/request-logs`; `/admin/seo`.

### Partial (3 routes) — real data, incomplete feature
- **`/admin/brands`** — real `useBrandService`, but no `useAdminPermissions`/`canEditInModule` gating on Add/Edit/Delete, unlike every sibling CRUD page. See Roadmap #5.
- **`/admin/reviews`** — real `useReviewService`, moderation is one-at-a-time only, no bulk select. See Roadmap #6.
- **`/admin/price-insights`** — real data, but fetches "all linked products" via `page_size: 1000` and groups client-side (no backend distinct-products endpoint). See Roadmap #7.

### Mock (5 routes) — fabricated data shown as if real
- **`/admin/analytics`** — `generateMockRevenueSeries()`, hardcoded stats/top-products arrays. See Roadmap #1.
- **`/admin/security`** — hardcoded `securityScore = 94`, fake "Active Threats" list. See Roadmap #2.
- **`/admin/security/logs`** — static hardcoded log rows (duplicates the real `/admin/request-logs`). See Roadmap #2.
- **`/admin/notifications`** — hardcoded alerts array, including a fabricated "Unauthorized Access Attempt". See Roadmap #4.
- **`/admin/settings`** — "Save" does a `setTimeout` + fake success toast; nothing persists, no load. See Roadmap #3.

### Stub (2 routes) — intentional, not a gap
`/admin/staff` (redirects to `/admin/users`), `/admin/forbidden` (static 403 page).

---

## Roadmap

### Tier 1 — Stop showing fabricated data as if real
Highest priority: these mislead whoever uses the admin panel into thinking invented numbers are live.

1. **Analytics: rebuild on real backend reports**
   - Status: Planned
   - Scope: Medium
   - Notes: Replace `/admin/analytics`'s `generateMockRevenueSeries` and hardcoded stats with the real `sale_api` report endpoints already proven out by `useDashboardReports` on the real Dashboard (`/admin`).
   - PR: — · Completed: —

2. **Security dashboard + Security Logs: wire to real signals or remove**
   - Status: Planned
   - Scope: Medium
   - Notes: `/admin/security` and `/admin/security/logs` are both fully fabricated. `/admin/security/logs` duplicates the already-real `/admin/request-logs`. Either back them with a real signal (e.g. failed-login tracking, which doesn't currently exist in `user_api`/`account_api` — would need a backend issue first) or delete the fabricated pages so they stop implying monitoring that isn't happening. Do not touch `/admin/content-security`, which is a separate, real, already-functional feature.
   - PR: — · Completed: —

3. **Settings: make it real or trim it**
   - Status: Planned
   - Scope: Medium
   - Notes: Decide what's actually configurable (store name, currency, tax display, notification toggles) and back it with a real settings endpoint, or remove tabs that have no backend equivalent. Currently "Persist Changes" is a no-op `setTimeout` + fake toast.
   - PR: — · Completed: —

4. **Notifications: wire to a real event feed or remove**
   - Status: Planned
   - Scope: Small–Medium
   - Notes: `/admin/notifications` currently shows a hardcoded array including a fabricated "Unauthorized Access Attempt" alert that never happened.
   - PR: — · Completed: —

### Tier 2 — Close parity gaps on features that are otherwise real

5. **Brands: add permission gating**
   - Status: Planned
   - Scope: Small
   - Notes: `/admin/brands` (and `BrandDeleteModal`) have zero `useAdminPermissions`/`canEditInModule` checks on Add/Edit/Delete, unlike every other CRUD list (Categories, Products, Orders, Roles, Shipping, CMS, Inventory). DRF still enforces it server-side, but the UI doesn't match the triple-gate model used everywhere else (AGENTS.md §6).
   - PR: — · Completed: —

6. **Reviews: bulk approve/reject**
   - Status: Planned
   - Scope: Small–Medium
   - Notes: Review status is a simple one-step moderation flag (`PENDING → APPROVED`/`REJECTED`, no transition chain), so this is simpler to build than the Orders bulk status feature (issue #569) — reuse `useRowSelection` (`/composables/useRowSelection.ts`) + sequential `reviewService.approveReview`/`rejectReview` calls, following the same bar + confirm-modal pattern as `OrderBulkStatusBar`/`OrderBulkStatusConfirmModal`.
   - PR: — · Completed: —

7. **Price Insights: backend distinct-products endpoint**
   - Status: Planned (backend issue not yet filed)
   - Scope: Small (frontend) once the backend endpoint exists
   - Notes: File a backend issue in `KrystalSoftwareBangladesh/Ecommerce-Backend` requesting a distinct-products endpoint for the price-watch API, then drop the frontend's `page_size: 1000` client-side-grouping workaround (documented in `utility-inventory.md`).
   - Backend issue: — · PR: — · Completed: —

### Tier 3 — Missing business capabilities (no backend app exists yet)
These need new Django apps/endpoints first — each should start as a backend issue, the same pattern as the Orders status-machine gap (backend issue `KrystalSoftwareBangladesh/Ecommerce-Backend#820`).

8. **Coupons & discounts**
   - Status: Planned
   - Scope: Large
   - Notes: No coupon/discount engine exists anywhere (storefront or admin). Standard expectation for a live store.
   - Backend issue: — · PR: — · Completed: —

9. **Online payment gateway**
   - Status: Planned
   - Scope: Large
   - Notes: Currently Cash-on-Delivery only (already tracked in `disabled-features.md`). Blocks any customer who can't or won't pay COD.
   - Backend issue: — · PR: — · Completed: —

10. **Returns / RMA workflow**
    - Status: Planned
    - Scope: Large
    - Notes: Today "Returned" is only a terminal status flip on an order with no customer-initiated return request, reason capture, or refund tracking behind it.
    - Backend issue: — · PR: — · Completed: —

11. **Tax & invoicing**
    - Status: Planned
    - Scope: Medium–Large
    - Notes: No PDF invoice generation and no tax line-item breakdown visible in `sale_api`.
    - Backend issue: — · PR: — · Completed: —

12. **Abandoned cart recovery**
    - Status: Planned
    - Scope: Medium
    - Notes: `cart_api` exists, but nothing triggers an abandoned-cart email/SMS nudge via the existing `email_api`/`sms_api`.
    - Backend issue: — · PR: — · Completed: —

13. **Customer loyalty / rewards**
    - Status: Planned
    - Scope: Large
    - Notes: No points/rewards program or repeat-purchase incentive system exists.
    - Backend issue: — · PR: — · Completed: —
