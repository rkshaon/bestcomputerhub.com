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
   - Status: Done
   - Scope: Medium
   - Notes: Replaced `/admin/analytics`'s `generateMockRevenueSeries` and hardcoded stats with the real `sale_api`/`product_api`/`customer_api` report endpoints, reusing `useDashboardReports` and three of the Dashboard's own components as-is (`<DashboardStatCard>`, `<DashboardSalesTrendCard>`, `<DashboardTopSellingCard>`) rather than rebuilding equivalents — see their `component-inventory.md` entries for the Analytics-specific reuse notes. The audit also found the page was far more fabricated than just the chart/stats: a traffic-source breakdown ("Access Points"), an AI-styled recommendation card ("Cortex Insight" — invented, actionable-sounding business advice naming a real-looking but fake product), a hardcoded Retention Rate, Live Consumers counter, Global Reach/countries-tracked stat, an "Average Lift" figure, and a dead no-op Export button. None of these have a real backend equivalent (no session/traffic tracking, no retention/recommendation engine exists), so — per user decision — all were removed rather than re-fabricated or stubbed as placeholders, leaving only what's backed by real data: 4 stat cards (Net Revenue, Total Orders, Avg. Order Value, New Customers), the real daily revenue/orders trend chart, and a real top-selling-products list (units sold + order count; the old table's per-product revenue/growth columns were dropped too, since the top-selling-products endpoint doesn't return either). Gated the same way as Dashboard (`sale_api.view_sale` / `customer_api.view_customerprofile`), which the original page never checked at all.
   - PR: #589 · Completed: 2026-12-22
   - **Follow-up (2026-12-22, PR #590, `#590`)**: four of the sections removed above are now rebuilt for real rather than left gone — Retention Rate (reuses the Customers page's existing `useCustomerService().getCustomersOverview()`, no new backend work), Restock Insight (new, explicitly rule-based, `product_api` `GET /api/v1/products/reports/restock-insight/`, backend issue/PR #830/#831), Live Visitors (new anonymous storefront heartbeat + admin poll, backend `analytics_api` app, issue/PR #832/#833), and Traffic & Conversion read back from GA4 via the Google Analytics Data API (same `analytics_api` app — the storefront already sent GA4 events via GTM; this only connects reporting, it doesn't add new tracking). GA4 itself needs a real property + service account before its card shows anything but a "not connected yet" state — see backend PR #833.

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
   - Status: Done
   - Scope: Small
   - Notes: `/admin/brands` had zero `useAdminPermissions`/`canEditInModule` checks on Add/Edit/Delete, unlike every other CRUD list. Fixed by reusing the already-defined `brands` permission module entry: gated header Add button + Access Restricted fallback, per-row/per-card Edit/Delete, modal `:is-open` bindings (so direct `?modal=edit&id=` navigation also respects permissions), and drag-and-drop reordering.
   - PR: #580 · Completed: 2026-12-22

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

### Tier 4 — Accounting Module (audited 2026-12-22)

The backend already has a real, fully DRF-exposed double-entry accounting system (`account_api`, `transaction_api`, `purchase_api`, `supplier_api`), funneling storefront sales, admin sales, returns and purchases through one ledger. The frontend has none of it — the only existing surface is a read-only "Accounting Information" block on a single order's detail page (`components/commerce/OrderDetailView.vue`, sourced from `order.accounting`). Confirmed via grep: no chart-of-accounts, transactions, purchases or suppliers page/composable exists anywhere in the frontend, and the domain is undocumented in `docs/api/endpoints.md` / `docs/agent-context/ecommerce-domain.md`.

**Buildable now — the backend endpoint already exists for each:**

14. **Chart of Accounts admin page**
    - Status: Done
    - Scope: Medium
    - Notes: `GET/POST/PATCH/DELETE /api/v1/chart-of-accounts/` — hierarchical accounts (`parent`), typed (Asset/Liability/Equity/Revenue/Expense), auto-generated codes. `account_type`/`parent` are create-only in the UI (the API never returns the parent's id, only a display string, so Edit can't reliably prefill a picker). Opening balance/date and the `set-opening-balance` action are deferred (see `component-inventory.md`). Found and filed a pre-existing backend bug along the way: a child account created under a parent with a null `code` gets a literal `"None-01"` code (`KrystalSoftwareBangladesh/Ecommerce-Backend#828`).
    - PR: #582 · Completed: 2026-12-22

15. **Transactions (Journal Entries) admin page**
    - Status: Done
    - Scope: Medium–Large
    - Notes: `GET/POST/PATCH/DELETE /api/v1/transactions/` (+ `POST .../{id}/post/`). List/filter by type/status/search, create a manual multi-line journal entry with a dynamic line editor and a live client-side balance check (total debit == total credit) before submit, view the full line breakdown, post a draft. Only draft transactions can be edited/deleted/posted (backend-enforced); posted transactions are immutable in the UI too. Found and filed a backend bug along the way: create/update genericize all validation errors (unbalanced lines, inactive account, etc.) into a generic "Unable to ... transaction." message (`KrystalSoftwareBangladesh/Ecommerce-Backend#829`).
    - PR: #585 · Completed: 2026-12-22

16. **Purchases admin page**
    - Status: Done
    - Scope: Medium
    - Notes: `GET/POST/PATCH/DELETE /api/v1/purchases/` (single segment, not doubled). Confirming a purchase auto-posts a transaction (Dr Inventory Asset / Cr the chosen funding account, surfaced as a deep link into the Transactions page); cancelling posts a reversing adjustment, surfaced the same way. Edit is Draft-only in the UI. Required building a product-variant type/service/picker from scratch (no prior concept existed in the frontend) and relocating the existing unfiltered account picker into a shared `ChartOfAccountPicker` under Chart of Accounts so Purchases' funding-account field could reuse it instead of duplicating it. Completes the Accounting module Phase 1 build order (Suppliers → Chart of Accounts → Transactions → Purchases).
    - PR: #587 · Completed: 2026-12-22

17. **Suppliers admin page**
    - Status: Done
    - Scope: Small–Medium
    - Notes: `GET/POST/PATCH/DELETE /api/v1/suppliers/` (single segment, not doubled — see `utility-inventory.md`'s `useSupplierService` entry). Standard CRUD list at `/admin/accounting/suppliers/`, needed before Purchases is usable end-to-end. Does not yet expose the backend's `categories` M2M field (deferred).
    - PR: #578 · Completed: 2026-12-22

**Blocked on backend — file an issue in `KrystalSoftwareBangladesh/Ecommerce-Backend` before building the frontend side:**

18. **No reporting endpoints at all (trial balance / general ledger / P&L / balance sheet)**
    - Status: Filed
    - Scope: Large (backend), Medium (frontend once endpoints exist)
    - Notes: The single biggest gap — today an account's balance can only be derived by listing every transaction line and summing client-side, which AGENTS.md §5 forbids (backend must own every calculation). File a backend issue requesting trial balance, per-account general ledger (date-ranged), P&L and balance sheet endpoints before building any frontend report view.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#821 · PR: — · Completed: —

19. **No accounts-payable workflow (bill settlement, due dates, aging)**
    - Status: Filed
    - Scope: Medium–Large
    - Notes: `Purchase` posts the full liability at confirmation with no "pay this bill" action, due date, or partial-payment/aging tracking — unlike sales, which has a distinct COD-collection step.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#822 · PR: — · Completed: —

20. **No transaction reversal/void action**
    - Status: Filed
    - Scope: Small–Medium
    - Notes: Posted transactions are correctly immutable, but there's no dedicated "reverse this transaction" endpoint linked back to what it corrects — a correction today requires manually building an unlinked offsetting entry.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#823 · PR: — · Completed: —

21. **No tax line in the ledger**
    - Status: Filed
    - Scope: Medium
    - Notes: Sale/purchase transactions post subtotal and shipping lines but no separate tax account line, so VAT/sales tax can't be tracked through the chart of accounts even though `Purchase` already has a `tax_amount` field.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#824 · PR: — · Completed: —

22. **No fiscal period close / lock date**
    - Status: Filed
    - Scope: Medium
    - Notes: No period/lock-date field anywhere, so nothing prevents posting into an already-closed period; no year-end close process exists.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#825 · PR: — · Completed: —

23. **No bank/cash reconciliation**
    - Status: Filed
    - Scope: Large
    - Notes: Cash and bank accounts are plain `ChartOfAccount` rows with no reconciliation/statement-matching model.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#826 · PR: — · Completed: —

24. **Transactions and Purchases endpoints have no model-level permission gating (security gap)**
    - Status: Filed
    - Scope: Small (backend)
    - Notes: Found while extracting the API contracts for items 15/16 — `transaction_api` and `purchase_api` both gate every action with bare `IsAuthenticated` instead of `ModelPermissionAccess`, unlike Suppliers, Chart of Accounts and every other audited endpoint. Any authenticated user can currently create/post/delete journal entries and confirm/cancel purchases regardless of role. Should land before item 15/16's frontend pages gate their UI with `useAdminPermissions`, since that gating would otherwise have no backend enforcement behind it.
    - Backend issue: KrystalSoftwareBangladesh/Ecommerce-Backend#827 · PR: — · Completed: —
