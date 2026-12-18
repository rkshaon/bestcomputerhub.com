# Frontend Route Reference

This document serves as the authoritative inventory for all routes in the Best Computer Hub Nuxt 4 application.

---

## 1. Routing Overview

Routes are categorized by domain. All public Storefront routes strictly adhere to the **trailing slash `/`** convention (e.g., `/product/slug/`). 

For architectural principles, dependency hierarchy, and global e-commerce domain definitions, consult:
- `/docs/agent-context/architecture.md`
- `/docs/agent-context/ecommerce-domain.md`
- `/docs/agent-context/seo-strategy.md`

---

## 2. Route Inventory

*Total registered routes: 84 (based on `.vue` file enumeration in `/pages/`).*

### 2.1 Storefront Routes
| Route | Component Path | Layout | Middleware | Auth | Permission |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `/pages/index.vue` | default | - | Public | None |
| `/shop-now/` | `/pages/shop-now.vue` | default | - | Public | None |
| `/smart-builder/` | `/pages/smart-builder/index.vue` | default | - | Public | None |
| `/smart-builder/[slug]/` | `/pages/smart-builder/[slug].vue` | default | - | Public | None |
| `/blog/` | `/pages/blog/index.vue` | default | - | Public | None |
| `/blog/categories/` | `/pages/blog/categories/index.vue` | default | - | Public | None |
| `/blog/[slug]/` | `/pages/blog/[slug].vue` | default | - | Public | None |
| `/product/[slug]/` | `/pages/product/[slug].vue` | default | - | Public | None |
| `/cart/` | `/pages/cart.vue` | default | - | Public | None |

**Builder redirects** (`routeRules` in `nuxt.config.ts`, 301): the feature was renamed from System Builder to Smart Builder (#232). `/system-builder/**` redirects to `/smart-builder/**` and `/admin/system-builder/**` to `/admin/smart-builder/**`; the legacy `/pc-builder/` and `/cc-builder/` go straight to `/smart-builder/pc-builder/` and `/smart-builder/cc-builder/` (one hop, no chain).

### 2.2 Customer & Authentication Routes
| Route | Component Path | Layout | Middleware | Auth | Permission |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/login/` | `/pages/login.vue` | default | - | Public | None |
| `/signup/` | `/pages/signup.vue` | default | - | Public | None |
| `/checkout/` | `/pages/checkout.vue` | default | auth | Required | None |
| `/my-account/` | `/pages/my-account.vue` | default | auth | Required | None |

### 2.3 Administration Routes
All admin routes are guarded by `middleware/auth.global.ts`, requiring `authStore.isLoggedIn` AND `authStore.isAdmin`. Permissions are verified against `ADMIN_MODULES` via `useAdminPermissions()`.

| Route | Component Path | Layout | Auth | Permission Codename |
| :--- | :--- | :--- | :--- | :--- |
| `/admin/` | `/pages/admin/index.vue` | admin | Required | `dashboard.view_dashboard` |
| `/admin/products/`| `/pages/admin/products/index.vue` | admin | Required | `product_api.view_product`|
| `/admin/attributes/` | `/pages/admin/attributes/index.vue` | admin | Required | `product_api.view_attribute` (values: `product_api.*_attributevalue`) |
| `/admin/reviews/` | `/pages/admin/reviews/index.vue` | admin | Required | `review_api.view_review` (actions: `review_api.approve_review`, `review_api.reject_review`) |
| `/admin/product-questions/` | `/pages/admin/product-questions/index.vue` | admin | Required | `product_question_api.view_productquestion` (actions: `add_`, `change_`, `delete_productquestion`) |
| `/admin/orders/` | `/pages/admin/orders/index.vue` | admin | Required | `sale_api.view_sale` |
| `/admin/customers/{id}/` | `/pages/admin/customers/[id].vue` | admin | Required | `customer_api.view_customerprofile`. The summary cards and Orders tab also need `sale_api.view_sale`, the Cart tab `cart_api.view_cart`, the Wishlist tab `wishlist_api.view_wishlist`, the Addresses tab `customer_api.view_customeraddress`, the Phone verification tab `sms_api.view_phoneverification`. `?tab=orders\|cart\|wishlist\|addresses\|phone` selects the open tab. |
| `/admin/forbidden/`| `/pages/admin/forbidden.vue` | admin | Required | None |

---

## 3. Administrative Access Control

Administrative access is managed in `/composables/useAdminPermissions.ts` using the `ADMIN_MODULES` registry and the `useAdminPermissions()` composable.

### 3.1 Admin Module Inventory

| Module Key | Route | View Permissions |
| :--- | :--- | :--- |
| `dashboard` | `/admin` | `dashboard.view_dashboard`, `view_dashboard`, ... |
| `products` | `/admin/products` | `store.view_product`, `product_api.view_product`, ... |
| `attributes` | `/admin/attributes` | `product_api.view_attribute` |
| `reviews` | `/admin/reviews` | `review_api.view_review` |
| `productQuestions` | `/admin/product-questions` | `product_question_api.view_productquestion` |
| `orders` | `/admin/orders` | `sale_api.view_sale`, `store.view_order`, ... |
| `customers` | `/admin/customers` | `store.view_customer`, `customer_api.view_customerprofile` |
| `orderNotifications`| `/admin/order-notifications`| `email_api.view_ordernotificationrecipient` |
| `smsCampaigns`| `/admin/sms/campaigns`| `sms_api.view_smscampaign` (create `add_smscampaign`, edit a draft `change_smscampaign`; send, schedule, cancel and test send: `sms_api.send_sms_campaign`). Pages: list `/admin/sms/campaigns/`, detail `/admin/sms/campaigns/{id}/` |
| `smsContactLists`| `/admin/sms/lists`| `sms_api.view_smscontactlist` (import `add_smscontactlist`, add numbers `change_smscontactlist`, delete `delete_smscontactlist`) |
| `smsDoNotMessage`| `/admin/sms/do-not-message`| `sms_api.view_smsdonotmessage` (add / delete `smsdonotmessage`) |
| `smsTemplates`| `/admin/sms/templates`| `sms_api.view_smstemplate` (add / change / delete `smstemplate`) |
| `sms`| `/admin/sms`| `sms_api.view_smslog` (test send: `sms_api.send_test_sms`; check delivery: `sms_api.check_sms_delivery`) |
| `emailCampaigns`| `/admin/email/campaigns`| `email_api.view_emailcampaign` (create `add_emailcampaign`, edit a draft/scheduled campaign `change_emailcampaign`; send, schedule, cancel and test send: `email_api.send_email_campaign`). List at `/admin/email/campaigns/`, detail at `/admin/email/campaigns/{id}/` |
| `emailContactLists`| `/admin/email/lists`| `email_api.view_emailcontactlist` (import `add_emailcontactlist`, add addresses `change_emailcontactlist`, delete `delete_emailcontactlist`) |
| `emailDoNotMessage`| `/admin/email/do-not-message`| `email_api.view_emaildonotmessage` (add `add_emaildonotmessage` / delete `delete_emaildonotmessage`) |
| `emailTemplates`| `/admin/email/templates`| `email_api.view_emailtemplate` (add / change / delete `emailtemplate`) |
| `email`| `/admin/email`| `email_api.view_emaillog` (test send: `email_api.send_test_email`). Must be registered after the four routes above in `ADMIN_MODULES`, since `findModule()` prefix-matches `/admin/email` otherwise (same caveat as `sms`) |
| `...` | `...` | *(See `useAdminPermissions.ts` for all 47 modules)* |

### 3.2 Permission Evaluation Rules
- **Authorization Model**: Triple-gated (Authenticated user AND Staff/Owner type AND specific permission).
- **OR Logic**: `hasPermission()` uses `Array.prototype.some()`.
- **Superadmin Bypass**: Users with `is_superuser`, `is_superadmin`, or `OWNER` role bypass all permission checks.
- **Route Matching**: `findModule()` uses `startsWith` with boundary enforcement (e.g., `/admin/orders/123` matches `/admin/orders`).
- **Null Permission Behavior**: `canViewModule()` returns `true` if a module is mapped but `viewPermission` is `null` (e.g., `profile`).

---

## 4. API References
*Note: Route-to-API relationships are currently unmapped. See `/docs/api/endpoints.md` (Placeholder).*
