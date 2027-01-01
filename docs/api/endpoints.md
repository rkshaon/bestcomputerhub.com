# Frontend API Endpoint Reference

This document serves as the authoritative inventory of all API operations for the Best Computer Hub Nuxt 4 frontend.

## Summary Statistics
| Metric | Value |
|---|---|
| Total Unique Operations | 423 |
| GET | 179 |
| POST | 140 |
| PATCH | 48 |
| DELETE | 49 |
| PUT | 7 |

## 1. API Architecture

- **Client**: Centralized `useApiClient.request()` in `/composables/useApiClient.ts`.
- **Base URL**: Configured via `useRuntimeConfig().public.apiBase`.
- **Conventions**:
  - All endpoints use a trailing slash `/`.
  - Authenticated requests utilize JWT Bearer tokens.
  - Centralized error handling via `useToast`.
  - All filter-driven requests are debounced by 300ms at the component level.

## 2. API Operation Inventory

| Endpoint | Method | Domain | Service |
|---|---|---|---|
| `/api/v1/sales/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/statuses/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/{id}/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/{id}/update-status/` | POST | Sales | `useSalesService` |
| `/api/v1/sales/{id}/mark-paid/` | POST | Sales | `useSalesService` |
| `/api/v1/sales/{id}/invoice/` | GET | Sales | `useOrderInvoice('staff')` (any order as a PDF; needs `view_sale`) |
| `/api/v1/sales/{id}/packing-slip/` | GET | Sales | `useOrderInvoice('staff', 'packing-slip')` (the packing slip PDF; needs `view_sale`) |
| `/api/v1/sales/reports/performance/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/reports/by-category/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/reports/by-brand/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/recent/` | GET | Sales | `useSalesService` |
| `/api/v1/products/` | GET | Products | `useProductService` |
| `/api/v1/products/categories/` | GET | Products | `useProductService` |
| `/api/v1/products/top-selling/` | GET | Products | `useProductService` |
| `/api/v1/products/reports/overview/` | GET | Products | `useProductService` (`getProductsOverview`: catalog figures for the products cards and the dashboard attention panel; needs `product_api.view_product`) |
| `/api/v1/products/attribute-facets/` | GET | Attributes | `useAttributeService` |
| `/api/v1/attributes/` | GET | Attributes | `useAttributeService` |
| `/api/v1/attributes/` | POST | Attributes | `useAttributeService` |
| `/api/v1/attributes/{id}/` | GET | Attributes | `useAttributeService` |
| `/api/v1/attributes/{id}/` | PATCH | Attributes | `useAttributeService` |
| `/api/v1/attributes/{id}/` | DELETE | Attributes | `useAttributeService` |
| `/api/v1/attribute-values/` | GET | Attributes | `useAttributeService` |
| `/api/v1/attribute-values/` | POST | Attributes | `useAttributeService` |
| `/api/v1/attribute-values/{id}/` | PATCH | Attributes | `useAttributeService` |
| `/api/v1/attribute-values/{id}/` | DELETE | Attributes | `useAttributeService` |
| `/api/v1/products/{id}/price-history/` | GET | Products | `useProductService` (`getProductPriceHistory`: staff-only (`product_api.view_product`), paginated, newest first, rows `{ id, price, changed_at, changed_by }`; the product details response has no price history) |
| `/api/v1/products/{id}/reviews/` | GET | Reviews | `useReviewService` |
| `/api/v1/products/{id}/review-summary/` | GET | Reviews | `useReviewService` |
| `/api/v1/products/{id}/review-eligibility/` | GET | Reviews | `useReviewService` |
| `/api/v1/reviews/` | POST | Reviews | `useReviewService` |
| `/api/v1/reviews/` | GET | Reviews | `useReviewService` |
| `/api/v1/reviews/{id}/` | GET | Reviews | `useReviewService` |
| `/api/v1/reviews/{id}/approve/` | POST | Reviews | `useReviewService` |
| `/api/v1/reviews/{id}/reject/` | POST | Reviews | `useReviewService` |
| `/api/v1/products/{id}/questions/` | GET | Product Questions | `useProductQuestionService` |
| `/api/v1/products/{id}/questions/` | POST | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/` | GET | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/` | POST | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/` | GET | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/` | PATCH | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/` | DELETE | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/answer/` | POST | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/publish/` | POST | Product Questions | `useProductQuestionService` |
| `/api/v1/product-questions/{id}/hide/` | POST | Product Questions | `useProductQuestionService` |
| `/api/v1/products/{id}/` | GET | Products | `useProductService` |
| `/api/v1/product-images/` | GET | Products | `useProductService` |
| `/api/v1/product-images/summary/` | GET | Products | `useProductService` |
| `/api/v1/products/{id}/product-images/` | GET | Products | `useProductService` |
| `/api/v1/product-images/` | POST | Products | `useProductService` |
| `/api/v1/product-images/bulk-upload/` | POST | Products | `useProductService` |
| `/api/v1/product-images/{id}/` | DELETE | Products | `useProductService` |
| `/api/v1/product-images/{id}/` | PATCH | Products | `useProductService` |
| `/api/v1/product-images/{id}/` | GET | Products | `useProductService` |
| `/api/v1/product-images/{id}/reorder/` | POST | Products | `useProductService` |
| `/api/v1/product-images/{id}/set-default/` | POST | Products | `useProductService` |
| `/api/v1/product-images/{id}/replace-image/` | POST | Products | `useProductService` |
| `/api/v1/products/` | POST | Products | `useProductService` |
| `/api/v1/products/bulk-update-brand/` | POST | Products | `useProductService` (`bulkUpdateProductBrand`: set or clear the brand of up to 100 checked products, preview then apply; needs `product_api.change_product`) |
| `/api/v1/products/bulk-update-warranty/` | POST | Products | `useProductService` (`bulkUpdateProductWarranty`: set or clear the warranty of up to 100 checked products, preview then apply; needs `product_api.change_product`) |
| `/api/v1/products/{id}/discount/` | PUT / DELETE | Products | `useProductService` (`setProductDiscount`, `removeProductDiscount`; needs `product_api.set_product_discount`) |
| `/api/v1/products/bulk-set-discount/` | POST | Products | `useProductService` (`bulkSetProductDiscount`; needs `product_api.set_product_discount`) |
| `/api/v1/products/bulk-remove-discount/` | POST | Products | `useProductService` (`bulkRemoveProductDiscount`; needs `product_api.set_product_discount`) |
| `/api/v1/products/{id}/` | PATCH | Products | `useProductService` |
| `/api/v1/campaigns/` | GET | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/` | GET | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/` | PATCH | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/` | DELETE | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/preview/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/publish/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/refresh-products/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/cancel/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/{id}/clone/` | POST | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/public/live/` | GET | Campaigns | `useCampaignService` |
| `/api/v1/campaigns/public/{slug}/` | GET | Campaigns | `useCampaignService` |
| `/api/v1/banners/` | GET | Banners | `useBannerService` |
| `/api/v1/banners/{id}/` | GET | Banners | `useBannerService` |
| `/api/v1/banners/` | POST | Banners | `useBannerService` |
| `/api/v1/banners/{id}/` | PATCH | Banners | `useBannerService` |
| `/api/v1/banners/{id}/` | DELETE | Banners | `useBannerService` |
| `/api/v1/banners/reorder/` | POST | Banners | `useBannerService` |
| `/api/v1/banners/available/` | GET | Banners | `useBannerService` |
| `/api/v1/placements/` | GET | Banners | `useBannerService` |
| `/api/v1/placements/{id}/` | GET | Banners | `useBannerService` |
| `/api/v1/placements/` | POST | Banners | `useBannerService` |
| `/api/v1/placements/{id}/` | PATCH | Banners | `useBannerService` |
| `/api/v1/placements/{id}/` | DELETE | Banners | `useBannerService` |
| `/api/v1/blog/posts/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/tags/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/posts/categories/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/posts/most-viewed/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/categories/` | POST | Blog | `useBlogService` |
| `/api/v1/blog/posts/{blogPostId}/categories/{categoryId}/` | DELETE | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/` | PATCH | Blog | `useBlogService` |
| `/api/v1/blog/posts/` | POST | Blog | `useBlogService` |
| `/api/v1/blog/tags/` | GET | Blog | `useBlogService` |
| `/api/v1/blog/tags/` | POST | Blog | `useBlogService` |
| `/api/v1/blog/tags/{id}/` | PATCH | Blog | `useBlogService` |
| `/api/v1/blog/tags/{id}/fix-name/` | POST | Blog | `useBlogService` |
| `/api/v1/blog/tags/{id}/` | DELETE | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/` | DELETE | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/unpublish/` | POST | Blog | `useBlogService` |
| `/api/v1/blog/posts/{id}/publish/` | POST | Blog | `useBlogService` |
| `/api/v1/brands/` | GET | Brands | `useBrandService` (the admin brands page adds `include_inactive=true` and `is_active=` for the Status filter, honoured only with `view_brand`, `ordering=` (`name,id` or `-product_count,name,id`; none for display order), and `no_product=true` for the "No products" toggle; `getAllBrands` follows the pages with `page_size=100` for the home brand marquee, which sends `ordering=-product_count,name,id`) |
| `/api/v1/brands/category/{categoryId}/` | GET | Brands | `useBrandService` |
| `/api/v1/brands/{id}/` | GET | Brands | `useBrandService` |
| `/api/v1/brands/{id or slug}/price-range/` | GET | Brands | `useBrandService` (`getBrandPriceRange`: min/max effective price of the brand's products, `{ brand_id, min_price, max_price }`, prices as decimal strings or `null`; sets the brand page price slider) |
| `/api/v1/brands/{id or slug}/categories/` | GET | Brands | `useBrandService` (`getCategoriesByBrand`: plain list of `{ id, name, slug, parent }` for categories holding the brand's products plus their ancestors; feeds the brand page "Categories" filter) |
| `/api/v1/brands/` | POST | Brands | `useBrandService` |
| `/api/v1/brands/{id}/` | PATCH | Brands | `useBrandService` |
| `/api/v1/brands/reorder/` | POST | Brands | `useBrandService` (`reorderBrands`: body `{ brand_ids }` in the new order, needs `change_brand`; atomic; a page's worth of ids is allowed; returns `[{ id, display_order }]`; used by the admin brand drag-and-drop) |
| `/api/v1/brands/{id}/deactivate/`, `/activate/` | POST | Brands | `useBrandService` (`setBrandActive`: needs `change_brand`; an inactive brand disappears from the storefront and every active-brand list; activating puts it last) |
| `/api/v1/brands/summary/` | GET | Brands | `useBrandService` (`getBrandSummary`: `{ total, active, inactive, with_products, without_products }`, needs `view_brand`; feeds the admin brand cards and the dashboard "Needs attention" brands item) |
| `/api/v1/brands/{id}/` | DELETE | Brands | `useBrandService` |
| `/api/v1/categories/` | GET | Categories | `useCategoryService` |
| `/api/v1/categories/summary/` | GET | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/` | GET | Categories | `useCategoryService` |
| `/api/v1/categories/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/` | PATCH | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/` | DELETE | Categories | `useCategoryService` |
| `/api/v1/categories/{slug}/mark-as-menu/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/{slug}/remove-from-menu/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/bulk-menu-update/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/import-csv/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/import-json/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/import-xlsx/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/roots/` | GET | Categories | `useCategoryService` |
| `/api/v1/categories/path/?id=` | GET | Categories | `useCategoryService` (also the admin category form's current parent) |
| `/api/v1/categories/counts/?ids=` | GET | Categories | `useCategoryService` (admin categories drill-down product/subcategory count badges) |
| `/api/v1/cart/items/` | GET | Cart | `useCartService` |
| `/api/v1/cart/items/` | POST | Cart | `useCartService` |
| `/api/v1/cart/items/{id}/` | PATCH | Cart | `useCartService` |
| `/api/v1/cart/items/{id}/` | DELETE | Cart | `useCartService` |
| `/api/v1/checkout/validate/` | POST | Checkout | `useCheckoutService` |
| `/api/v1/checkout/confirm/` | POST | Checkout | `useCheckoutService` |
| `/api/v1/orders/{id}/` | GET | Checkout | `useCheckoutService` |
| `/api/v1/shipping/methods/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/methods/{id}/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/methods/` | POST | Shipping | `useShippingService` |
| `/api/v1/shipping/methods/{id}/` | PATCH | Shipping | `useShippingService` |
| `/api/v1/shipping/methods/{id}/` | PUT | Shipping | `useShippingService` |
| `/api/v1/shipping/methods/{id}/` | DELETE | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/{id}/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/` | POST | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/{id}/` | PATCH | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/{id}/` | PUT | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/{id}/` | DELETE | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/{id}/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/` | POST | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/{id}/` | PATCH | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/{id}/` | PUT | Shipping | `useShippingService` |
| `/api/v1/shipping/rates/{id}/` | DELETE | Shipping | `useShippingService` |
| `/api/v1/shipping/zones/available/` | GET | Shipping | `useShippingService` |
| `/api/v1/shipping/options/` | GET | Shipping | `useShippingService` |
| `/api/v1/customer-addresses/` | GET | Customers | `useCustomerAddressService` |
| `/api/v1/customer-addresses/` | POST | Customers | `useCustomerAddressService` |
| `/api/v1/customer-addresses/{id}/` | PATCH | Customers | `useCustomerAddressService` |
| `/api/v1/customers/` | GET | Customers | `useCustomerService` (`getCustomers`: `page`, `page_size`, `search`, `customer_type`, `is_active`, `duplicate_phone`, `duplicate_email`, `has_phone` and `has_email`: `true` customers whose user account has one, `false` those without; `phone_valid`: `true` a valid phone, `false` a phone that is not valid; `has_ordered`: `true` customers with at least one order that is not cancelled or returned; `repeat_customer`: `true` customers with two or more such orders; `reachable`: `true` customers with a valid phone or email; `has_shipping_address`: `true` customers with a saved shipping address; `phone_verified` / `email_verified`: `true` customers whose current phone / email is verified, `false` those not verified) |
| `/api/v1/customers/reports/new-customers/` | GET | Customers | `useCustomerService` |
| `/api/v1/customers/{id}/` | GET | Customers | `useCustomerService` |
| `/api/v1/customers/me/sms-preferences/` | GET, PATCH | Customers | `useCustomerService` (`getMySmsPreferences`, `updateMySmsPreferences`: the signed-in customer's promotional SMS opt-out `{ sms_marketing_opt_out, sms_marketing_changed_at, sms_marketing_changed_by }`) |
| `/api/v1/customers/{id}/` | PATCH | Customers | `useCustomerService` (`setSmsMarketingOptOut`: staff, `{ sms_marketing_opt_out }`, needs `customer_api.change_customerprofile`) |
| `/api/v1/customers/{id}/summary/` | GET | Customers | `useCustomerService` |
| `/api/v1/customers/{id}/verification/` | GET | Customers | `useCustomerService` (`getCustomerVerification`: `{ customer_id, email_verified, phone_verified }` from one query, needs `customer_api.view_customerprofile`; loaded per visible row by `useCustomerVerification` on `/admin/customers`) |
| `/api/v1/customers/{id}/convert-to-staff/` | POST | Customers | `useCustomerService` |
| `/api/v1/customers/{id}/cart/` | GET | Customers | `useCustomerService` |
| `/api/v1/customers/{id}/wishlist/` | GET | Customers | `useCustomerService` |
| `/api/v1/customers/reports/overview/` | GET | Customers | `useCustomerService` (`getCustomersOverview`: total and new customers, ordering and repeat customers with their rates, and reachable contacts; needs `customer_api.view_customerprofile` and `sale_api.view_sale`) |
| `/api/v1/customers/{id}/phone/` | PATCH | Customers | `useCustomerService` (`changeCustomerPhone`: sets the account phone `User.phone` only; needs `customer_api.change_customer_phone`; the phone is not clearable) |
| `/api/v1/customers/{id}/addresses/` | GET | Customers | `useCustomerService` (`getCustomerAddresses`: the customer's saved addresses, staff, read-only; needs `customer_api.view_customeraddress`) |
| `/api/v1/orders/` | GET | Orders | `useOrderService` |
| `/api/v1/orders/{id}/` | GET | Orders | `useOrderService` |
| `/api/v1/orders/{id}/cancel/` | POST | Orders | `useOrderService` |
| `/api/v1/orders/{id}/invoice/` | GET | Orders | `useOrderInvoice('customer')` (the customer's own order as a PDF) |
| `/api/v1/company-settings/` | GET, PATCH | Company settings | `useCompanySettingsService` (`getSettings`, `updateSettings`; needs `meta_api.manage_company_settings`) |
| `/api/v1/company-settings/logo/` | POST, DELETE | Company settings | `useCompanySettingsService` (`uploadLogo`, `removeLogo`) |
| `/api/v1/email/order-notification-recipients/` | GET | Notifications | `useOrderNotificationService` |
| `/api/v1/email/order-notification-recipients/` | POST | Notifications | `useOrderNotificationService` |
| `/api/v1/email/order-notification-recipients/{id}/` | PATCH | Notifications | `useOrderNotificationService` |
| `/api/v1/email/order-notification-recipients/{id}/` | DELETE | Notifications | `useOrderNotificationService` |
| `/api/v1/sms-logs/` | GET | SMS | `useSmsService` (`?campaign=<id>` limits it to one campaign's messages, picked from a dropdown on `/admin/sms/` or via "View messages"; `?status=3,4` takes one or several statuses; `?sms_type=WELCOME`/`PHONE_VERIFICATION`/`CAMPAIGN`/`TEST` limits it to one kind of message, picked from the Type dropdown) |
| `/api/v1/sms-templates/` | GET, POST | SMS | `useSmsService` (`getSmsTemplates`, `createSmsTemplate`) |
| `/api/v1/sms-templates/{id}/` | PATCH, DELETE | SMS | `useSmsService` (`updateSmsTemplate`, `deleteSmsTemplate`) |
| `/api/v1/sms-campaigns/` | GET, POST | SMS | `useSmsService` (`getSmsCampaigns`, `createSmsCampaign`; `?status=SENDING` feeds the "campaign is sending" sidebar badge and SMS-page banner via `useOngoingSmsCampaigns`; `sender_type` `MASKED`/`NON_MASKED`, default masked) |
| `/api/v1/sms-campaigns/{id}/` | GET, PATCH | SMS | `useSmsService` (`getSmsCampaign`, `updateSmsCampaign`; a draft or scheduled campaign, `sender_type` included) |
| `/api/v1/sms-campaigns/{id}/preview/` | GET | SMS | `useSmsService` (`previewSmsCampaign`: recipients, skipped by reason, total parts, samples, warnings) |
| `/api/v1/sms-campaigns/{id}/send/` | POST | SMS | `useSmsService` (`sendSmsCampaign`: now, or `scheduled_at`; a scheduled campaign can get a new time or be sent now; needs `sms_api.send_sms_campaign`) |
| `/api/v1/sms-campaigns/{id}/cancel/` | POST | SMS | `useSmsService` (`cancelSmsCampaign`) |
| `/api/v1/sms-campaigns/{id}/test-send/` | POST | SMS | `useSmsService` (`testSendSmsCampaign`) |
| `/api/v1/sms-contact-lists/` | GET, POST | SMS | `useSmsService` (`getSmsContactLists`, `createSmsContactList`: multipart `file` or `text`, `name`, `source`, `consent_confirmed`, optional `add_leading_zero`) |
| `/api/v1/sms-contact-lists/{id}/` | GET, DELETE | SMS | `useSmsService` (`getSmsContactList`, `deleteSmsContactList`; refused while an unfinished campaign uses the list) |
| `/api/v1/sms-contact-lists/{id}/contacts/` | GET | SMS | `useSmsService` (`getSmsContacts`: paged, `search` on number or name) |
| `/api/v1/sms-contact-lists/import-preview/` | POST | SMS | `useSmsService` (`previewSmsImport`: what an import would do; saves nothing; optional `add_leading_zero`, reported as `leading_zero_added`) |
| `/api/v1/sms-contact-lists/{id}/import-preview/` | POST | SMS | `useSmsService` (`previewSmsImport` with a list id) |
| `/api/v1/sms-contact-lists/{id}/import/` | POST | SMS | `useSmsService` (`appendSmsContacts`: needs `consent_confirmed`, optional `add_leading_zero`) |
| `/api/v1/sms-do-not-message/` | GET, POST | SMS | `useSmsService` (`getSmsDoNotMessage`, `addSmsDoNotMessage`) |
| `/api/v1/sms-do-not-message/{id}/` | DELETE | SMS | `useSmsService` (`removeSmsDoNotMessage`) |
| `/api/v1/sms-logs/summary/` | GET | SMS | `useSmsService` (`getSmsLogsSummary`: counts by status and failure rate for `period` = `today`/`7d`/`30d`/`all`, following `search`, `campaign` and `sms_type` but not `status`; needs `view_smslog`) |
| `/api/v1/sms-campaigns/summary/` | GET | SMS | `useSmsService` (`getSmsCampaignsSummary`: campaigns by status, next scheduled send and messages sent/failed in the period, and `stalled`, the number of campaigns whose sender looks stopped; needs `view_smscampaign`) |
| `/api/v1/sms-contact-lists/summary/` | GET | SMS | `useSmsService` (`getSmsContactListsSummary`: active lists and the numbers in them; needs `view_smscontactlist`) |
| `/api/v1/sms-do-not-message/summary/` | GET | SMS | `useSmsService` (`getSmsDoNotMessageSummary`: blocked numbers and customers who opted out; needs `view_smsdonotmessage`) |
| `/api/v1/sms-logs/send-test/` | POST | SMS | `useSmsService` (optional `sender_type`, default `MASKED`) |
| `/api/v1/sms-logs/{id}/check-status/` | POST | SMS | `useSmsService` |
| `/api/v1/email-logs/` | GET | Email | `useEmailService` (`?campaign=<id>` limits it to one campaign's messages; `?status=3,4` takes one or several statuses; `?email_type=` limits it to one kind of message; `?provider=`) |
| `/api/v1/email-logs/send-test/` | POST | Email | `useEmailService` (`recipient`, optional `subject`/`body`, defaulted on the server) |
| `/api/v1/email-logs/summary/` | GET | Email | `useEmailService` (`getEmailLogsSummary`: counts by status and failure rate for `period`, following `search`, `campaign`, `email_type` and `provider` but not `status`; needs `view_emaillog`) |
| `/api/v1/email-templates/` | GET, POST | Email | `useEmailService` (`getEmailTemplates`, `createEmailTemplate`) |
| `/api/v1/email-templates/{id}/` | GET, PATCH, DELETE | Email | `useEmailService` (`getEmailTemplate`, used to resolve the Edit modal's `?modal=edit&id=` directly; `updateEmailTemplate`, `deleteEmailTemplate`; soft delete) |
| `/api/v1/email-templates/preview/` | POST | Email | `useEmailService` (`previewEmailTemplate`: renders a subject/body with a sample name; sends and saves nothing) |
| `/api/v1/email-campaigns/` | GET, POST | Email | `useEmailService` (`getEmailCampaigns` — `status` is exact-match, not comma-joined; `createEmailCampaign`) |
| `/api/v1/email-campaigns/{id}/` | GET, PATCH | Email | `useEmailService` (`getEmailCampaign`, `updateEmailCampaign`; a draft or scheduled campaign only) |
| `/api/v1/email-campaigns/{id}/preview/` | GET | Email | `useEmailService` (`previewEmailCampaign`: recipients, skipped by reason, sample subjects/bodies, warnings) |
| `/api/v1/email-campaigns/{id}/send/` | POST | Email | `useEmailService` (`sendEmailCampaign`: now, or `scheduled_at` read in `SMS_CAMPAIGN_TIMEZONE`; needs `email_api.send_email_campaign`) |
| `/api/v1/email-campaigns/{id}/cancel/` | POST | Email | `useEmailService` (`cancelEmailCampaign`; there is no delete) |
| `/api/v1/email-campaigns/{id}/test-send/` | POST | Email | `useEmailService` (`testSendEmailCampaign(id, email)`) |
| `/api/v1/email-campaigns/summary/` | GET | Email | `useEmailService` (`getEmailCampaignsSummary`: campaigns by status, next scheduled send, messages sent/failed in the period, and `stalled`; needs `view_emailcampaign`) |
| `/api/v1/email-contact-lists/` | GET, POST | Email | `useEmailService` (`getEmailContactLists`, `createEmailContactList`: multipart `file` or `text`, `name`, `source`, `consent_confirmed`; no leading-zero concept) |
| `/api/v1/email-contact-lists/{id}/` | GET, DELETE | Email | `useEmailService` (`getEmailContactList`, `deleteEmailContactList`; refused while an unfinished campaign uses the list) |
| `/api/v1/email-contact-lists/{id}/contacts/` | GET | Email | `useEmailService` (`getEmailContacts`: paged, `search` on address or name) |
| `/api/v1/email-contact-lists/import-preview/` | POST | Email | `useEmailService` (`previewEmailImport`: what an import would do; saves nothing) |
| `/api/v1/email-contact-lists/{id}/import-preview/` | POST | Email | `useEmailService` (`previewEmailImport` with a list id) |
| `/api/v1/email-contact-lists/{id}/import/` | POST | Email | `useEmailService` (`appendEmailContacts`: needs `consent_confirmed`) |
| `/api/v1/email-contact-lists/summary/` | GET | Email | `useEmailService` (`getEmailContactListsSummary`; needs `view_emailcontactlist`) |
| `/api/v1/email-do-not-message/` | GET, POST | Email | `useEmailService` (`getEmailDoNotMessage`, `addEmailDoNotMessage`) |
| `/api/v1/email-do-not-message/{id}/` | DELETE | Email | `useEmailService` (`removeEmailDoNotMessage`) |
| `/api/v1/email-do-not-message/summary/` | GET | Email | `useEmailService` (`getEmailDoNotMessageSummary`: blocked addresses and customers who opted out of the shared SMS/email flag; needs `view_emaildonotmessage`) |
| `/api/v1/email/unsubscribe/` | GET, POST | Email | `useEmailService` (`getEmailUnsubscribeStatus`, `confirmEmailUnsubscribe`; public, unauthenticated, used by the storefront `/unsubscribe/` page) |
| `/api/v1/auth/email-verification/status/` | GET | Auth | `useEmailVerification` |
| `/api/v1/auth/email-verification/request/` | POST | Auth | `useEmailVerification` |
| `/api/v1/auth/phone-verification/request/` | POST | Auth | `usePhoneVerification` |
| `/api/v1/auth/phone-verification/confirm/` | POST | Auth | `usePhoneVerification` |
| `/api/v1/permissions/` | GET | Permissions | `usePermissionService` |
| `/api/v1/roles/` | GET | Roles | `useRoleService` |
| `/api/v1/roles/` | POST | Roles | `useRoleService` |
| `/api/v1/roles/{id}/` | PATCH | Roles | `useRoleService` |
| `/api/v1/roles/{id}/` | DELETE | Roles | `useRoleService` |
| `/api/v1/roles/{id}/` | GET | Roles | `useRoleService` |
| `/api/v1/users/` | GET | Users | `useUserService` (`getUsers`: `page`, `page_size`, `search`, `role`, `duplicate_email`, `duplicate_phone`) |
| `/api/v1/users/{id}/` | GET | Users | `useUserService` |
| `/api/v1/users/` | POST | Users | `useUserService` |
| `/api/v1/users/{id}/` | PATCH | Users | `useUserService` |
| `/api/v1/users/{id}/` | DELETE | Users | `useUserService` |
| `/api/v1/users/{id}/assign-role/` | POST | Users | `useUserService` |
| `/api/v1/users/{id}/remove-role/` | POST | Users | `useUserService` |
| `/api/v1/users/me/change-password/` | PATCH | Users | `useUserService` |
| `/api/v1/users/me/` | PATCH | Users | `useUserService` (`updateSelfProfile`: name and username; `email` / `phone` are accepted only while the account has none, the storefront sends them only for a field that was empty, and the backend ignores them once set. `role` and `groups` are always ignored) |
| `/api/v1/users/{id}/change-password/` | POST | Users | `useUserService` |
| `/api/v1/users/{id}/change-username/` | POST | Users | `useUserService` |
| `/api/v1/users/{id}/change-email/` | POST | Users | `useUserService` |
| `/api/v1/auth/login/` | POST | Auth | `useApiClient` (`{ credential, password }`; the credential is an email, a username or a phone number such as `01XXXXXXXXX`; an unknown user and a wrong password both return `401 Invalid credential`, an inactive account `403 This account is deactivated.`) |
| `/api/v1/auth/refresh/` | POST | Auth | `useApiClient` |
| `/api/v1/auth/register/` | POST | Auth | `useApiClient` |
| `/api/v1/auth/logout/` | POST | Auth | `useApiClient` |
| `/api/v1/auth/password-reset/request/` | POST | Auth | `useApiClient` |
| `/api/v1/auth/password-reset/confirm/` | POST | Auth | `useApiClient` |

| `/api/v1/content-security/keyword-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/keyword-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/keyword-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/keyword-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/keyword-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/domain-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/domain-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/domain-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/domain-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/domain-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/hidden-content-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/hidden-content-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/hidden-content-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/hidden-content-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/hidden-content-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/obfuscation-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/obfuscation-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/obfuscation-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/obfuscation-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/obfuscation-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/request-logs/` | GET | System | `useRequestLogService` |
| `/api/v1/request-logs/{id}/` | GET | System | `useRequestLogService` |
| `/api/v1/categories/children/` | GET | Categories | `useMegaMenu` |
| `/api/v1/system-builder/builders/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/{slug}/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/{slug}/steps/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/{builder_slug}/steps/{step_slug}/products/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/{slug}/` | PATCH | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builders/{slug}/` | DELETE | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/{id}/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/{id}/` | PATCH | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/{id}/` | DELETE | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-steps/{id}/reorder/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-groups/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-groups/{id}/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-groups/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-groups/{id}/` | PATCH | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-groups/{id}/` | DELETE | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/{id}/` | GET | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/{id}/` | PATCH | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/{id}/` | DELETE | System Builder | `useSystemBuilderService` |
| `/api/v1/system-builder/builder-step-categories/{id}/reorder/` | POST | System Builder | `useSystemBuilderService` |
| `/api/v1/cms/section-types/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/sections/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/sections/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/sections/{id}/` | PUT | CMS | `useCmsService` |
| `/api/v1/cms/sections/{id}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/pages/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/pages/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/` | PUT | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/sections/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/sections/{sectionId}/` | PATCH | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/sections/{sectionId}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/sections/{sectionId}/duplicate/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/sections/reorder/` | PUT | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/revisions/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/rollback/` | POST | CMS | `useCmsService` (`rollbackPageRevision`; body `{ revision_id }`) |
| `/api/v1/cms/pages/{id}/publish/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/unpublish/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/archive/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/restore/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/pages/{id}/preview-token/` | POST | CMS | `useCmsService` (`createPagePreviewToken`; optional `{ revision_id }`) |
| `/api/v1/cms/public/preview/{token}/` | GET | CMS | `useCmsService` (`getPreviewByToken`; token-gated) |
| `/api/v1/cms/navigation/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/navigation/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{id}/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{id}/` | PATCH | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{id}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{menuId}/items/` | POST | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{menuId}/items/{itemId}/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{menuId}/items/{itemId}/` | PATCH | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{menuId}/items/{itemId}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/navigation/{menuId}/items/reorder/` | PUT | CMS | `useCmsService` |
| `/api/v1/cms/media/images/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/media/images/` | POST | CMS | `useCmsService` (multipart) |
| `/api/v1/cms/media/images/{id}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/media/documents/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/media/documents/` | POST | CMS | `useCmsService` (multipart, form key `file`) |
| `/api/v1/cms/media/documents/{id}/` | DELETE | CMS | `useCmsService` |
| `/api/v1/cms/audit-logs/` | GET | CMS | `useCmsService` |
| `/api/v1/cms/redirects/` | GET | CMS | `useCmsService` (read-only: the backend creates redirects itself when a published page's slug changes) |
| `/api/v1/cms/public/pages/` | GET | CMS | `useCmsService` (public; `path` or `slug`) |
| `/api/v1/cms/public/navigation/{key}/` | GET | CMS | `useCmsService` (public) |
| `/api/v1/cms/public/sitemap/` | GET | CMS | `useCmsService` (public) |
| `/api/v1/content-security/redirect-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/redirect-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/redirect-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/redirect-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/redirect-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-tag-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-tag-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-tag-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-tag-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-tag-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-attribute-rules/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-attribute-rules/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-attribute-rules/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-attribute-rules/{id}/` | PATCH | Security | `useContentSecurityService` |
| `/api/v1/content-security/html-attribute-rules/{id}/` | DELETE | Security | `useContentSecurityService` |
| `/api/v1/content-security/scans/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/scans/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/scans/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/findings/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/findings/{id}/` | GET | Security | `useContentSecurityService` |
| `/api/v1/content-security/findings/{id}/review/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/findings/{id}/resolve/` | POST | Security | `useContentSecurityService` |
| `/api/v1/content-security/detection-rules/summary/` | GET | Security | `useContentSecurityService` |
| `/api/v1/suppliers/` | GET | Suppliers | `useSupplierService` |
| `/api/v1/suppliers/` | POST | Suppliers | `useSupplierService` |
| `/api/v1/suppliers/{id}/` | GET | Suppliers | `useSupplierService` |
| `/api/v1/suppliers/{id}/` | PATCH | Suppliers | `useSupplierService` |
| `/api/v1/suppliers/{id}/` | DELETE | Suppliers | `useSupplierService` |
| `/api/v1/purchases/` | GET | Purchases | `usePurchaseService` |
| `/api/v1/purchases/` | POST | Purchases | `usePurchaseService` |
| `/api/v1/purchases/{id}/` | GET | Purchases | `usePurchaseService` |
| `/api/v1/purchases/{id}/` | PATCH | Purchases | `usePurchaseService` |
| `/api/v1/purchases/{id}/` | DELETE | Purchases | `usePurchaseService` |
| `/api/v1/purchases/{id}/confirm/` | POST | Purchases | `usePurchaseService` |
| `/api/v1/purchases/{id}/cancel/` | POST | Purchases | `usePurchaseService` |
| `/api/v1/transactions/` | GET | Accounting | `useTransactionService` |
| `/api/v1/transactions/` | POST | Accounting | `useTransactionService` |
| `/api/v1/transactions/{id}/` | GET | Accounting | `useTransactionService` |
| `/api/v1/transactions/{id}/` | PATCH | Accounting | `useTransactionService` |
| `/api/v1/transactions/{id}/` | DELETE | Accounting | `useTransactionService` |
| `/api/v1/transactions/{id}/post/` | POST | Accounting | `useTransactionService` |
| `/api/v1/chart-of-accounts/` | GET | Accounting | `useChartOfAccountService` |
| `/api/v1/chart-of-accounts/` | POST | Accounting | `useChartOfAccountService` |
| `/api/v1/chart-of-accounts/{id}/` | GET | Accounting | `useChartOfAccountService` |
| `/api/v1/chart-of-accounts/{id}/` | PATCH | Accounting | `useChartOfAccountService` |
| `/api/v1/chart-of-accounts/{id}/` | DELETE | Accounting | `useChartOfAccountService` |
| `/api/v1/product-variants/` | GET | Products | `useProductVariantService` |
| `/api/v1/categories/bulk-delete/` | POST | Categories | `useCategoryService` (admin bulk delete with `dry_run` preview) |
| `/api/v1/categories/featured/` | GET | Categories | `useCategoryService` |
| `/api/v1/categories/featured/reorder/` | PATCH | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/feature/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/unfeature/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/featured-icon/` | POST | Categories | `useCategoryService` (multipart upload) |
| `/api/v1/categories/{id}/featured-icon/` | DELETE | Categories | `useCategoryService` |
| `/api/v1/categories/{slug}/reorder/` | POST | Categories | `useCategoryService` |
| `/api/v1/categories/{id}/price-range/` | GET | Categories | `useCategoryService` (`{id}` may also be a slug) |
| `/api/v1/analytics/heartbeat/` | POST | Analytics | `useAnalyticsService` (public, storefront visitor presence) |
| `/api/v1/analytics/live-visitors/` | GET | Analytics | `useAnalyticsService` (needs `analytics_api.view_analytics_report`) |
| `/api/v1/analytics/traffic/` | GET | Analytics | `useAnalyticsService` (GA4 report; needs `analytics_api.view_analytics_report`) |
| `/api/v1/sales/pending-count/` | GET | Sales | `useSalesService` |
| `/api/v1/sales/summary/` | GET | Sales | `useSalesService` (order counts per status) |
| `/api/v1/sales/reports/period-counts/` | GET | Sales | `useSalesService` (today / week / month order counts vs previous period) |
| `/api/v1/sales/track/{invoice_number}/` | GET | Sales | `useSalesService` (public order tracking) |
| `/api/v1/products/reports/restock-insight/` | GET | Products | `useProductService` (needs `product_api.view_product`) |
| `/api/v1/product-images/{id}/optimize/` | POST | Products | `useProductService` |
| `/api/v1/product-images/bulk-optimize/` | POST | Products | `useProductService` (`?ids=` query, no body) |
| `/api/v1/product-images/recalculate-resolution/` | POST | Products | `useProductService` |
| `/api/v1/phone-verifications/` | GET | Phone verification | `usePhoneVerificationHistory` (staff; needs `sms_api.view_phoneverification`) |

## 3. Detailed Endpoint Contracts

### Domain: Sales (`useSalesService`)

#### Get Sales List
- **Endpoint**: `/api/v1/sales/`
- **Method**: `GET`
- **Request Parameters**: `page` (number), `page_size` (number), `search` (string)
- **Response Structure**: `PaginatedResponse<Order>`
- **Normalization**: Maps backend order list object to frontend `Order` type via `mapOrderSummary`.

#### Get Order Statuses
- **Endpoint**: `/api/v1/sales/statuses/`
- **Method**: `GET`
- **Response Structure**: `OrderStatusResponse`

#### Get Sale Details
- **Endpoint**: `/api/v1/sales/{id}/`
- **Method**: `GET`
- **Response Structure**: `BackendOrderDetail`. The address and method arrive as `shipping_address_snapshot` / `shipping_method_snapshot` (`{}` on staff-created orders), the customer type and status as `customer.customer_type` / `customer.is_active`, plus `channel` and `payment_method.code`.
- **Items**: each item carries `product_slug` and `product_image` (absolute URL, `null` without an image). `mapOrderDetail` turns them into the item's product slug and `images` (empty when absent or when the backend does not send the field yet), so `/my-account/orders/[id]` shows the image and links the name.
- **Normalization**: Maps backend detail object to frontend `Order` type via `mapOrderDetail`, which accepts both this shape and the customer order API's (`shipping_address`, `shipping_method`).

#### Download Order Invoice
- **Endpoints**: `/api/v1/orders/{id}/invoice/` (customer, own order) and `/api/v1/sales/{id}/invoice/` (staff, `view_sale`)
- **Method**: `GET`, fetched with `responseType: 'blob'` by `useOrderInvoice`
- **Response**: `application/pdf`. The backend prints "Order Summary" for pending and cancelled orders and "Invoice" otherwise (`utils/orderInvoice.ts` mirrors this for the button label).

#### Update Order Status
- **Endpoint**: `/api/v1/sales/{id}/update-status/`
- **Method**: `POST`
- **Request Body**: `{ status: string }`
- **Response Structure**: `Order`

#### Mark Order as Paid
- **Endpoint**: `/api/v1/sales/{id}/mark-paid/`
- **Method**: `POST`
- **When**: the backend accepts it only for a DELIVERED, `WEBSITE`, Cash on Delivery (`COD`) order whose payment is still `UNPAID`, from a user with `sale_api.collect_sale_payment`. `<AdminOrderActions>` shows the button only then.
- **Response Structure**: `Order`

#### Get Sales Performance Report
- **Endpoint**: `/api/v1/sales/reports/performance/`
- **Method**: `GET`
- **Query Parameters**: `days` (number, default `90`)
- **Response Structure**: `SalesPerformanceReport` (`overview`, `comparison`, `daily_trend`, `today_orders`, `last_order`)

#### Get Sales by Category Report
- **Endpoint**: `/api/v1/sales/reports/by-category/`
- **Method**: `GET`
- **Query Parameters**: `days` (number, default `90`)
- **Response Structure**: `CategorySalesReport` (`period: { days, start_date, end_date }`, `total_sales`, `categories: Array<{ id, name, slug, sales_amount, units_sold }>`)

#### Get Sales by Brand Report
- **Endpoint**: `/api/v1/sales/reports/by-brand/`
- **Method**: `GET`
- **Query Parameters**: `days` (integer between `1` and `365`, default `90`)
- **Response Structure**: `BrandSalesReport` (`period: { days, start_date, end_date }`, `total_sales`, `brands: Array<{ id, name, slug, sales_amount, units_sold }>`)

#### Get Recent Orders
- **Endpoint**: `/api/v1/sales/recent/`
- **Method**: `GET`
- **Query Parameters**: None
- **Response Structure**: `{ success: boolean, data: RecentOrder[] }` where each `RecentOrder` contains `{ invoice_number: string, customer_name: string, items: Array<{ id: number | string, slug?: string | null, name: string }>, status: string, total: number | string }`

#### Get Pending Orders Count
- **Endpoint**: `/api/v1/sales/pending-count/`
- **Method**: `GET`
- **Permission**: `sale_api.view_sale`.
- **Response Structure**: `{ success, data: { pending_orders } }` (active sales in `PENDING` status). The service returns `null` when the value is not a finite number.
- **Used By**: `useSalesService.getPendingOrdersCount`

#### Get Sales Summary
- **Endpoint**: `/api/v1/sales/summary/`
- **Method**: `GET`
- **Permission**: `sale_api.view_sale`.
- **Response Structure**: `{ success, data: Record<status, number> }`, one count per sale status (zero when none), computed over the same queryset and filters as the sales list.
- **Used By**: `useSalesService.getSalesSummary`

#### Get Order Period Counts
- **Endpoint**: `/api/v1/sales/reports/period-counts/`
- **Method**: `GET`
- **Permission**: `sale_api.view_sale`.
- **Response Structure**: `{ success, data: { today, week, month } }`; each has `current`, `previous`, `growth_percentage` (`null` when `previous` is 0) and the four dates used. Active orders except `CANCELLED` and `RETURNED`; today vs yesterday, week (Monday start) and month vs the same span so far of last week / last month. Ignores list filters.
- **Used By**: `useSalesService.getOrderPeriodCounts`, `<OrderPeriodCards>`

#### Get Monthly Orders Report
- **Endpoint**: `/api/v1/sales/reports/monthly-orders/`
- **Method**: `GET`
- **Permission**: `sale_api.view_sale`.
- **Response Structure**: `{ success, data: { period: { months, start_date, end_date }, monthly_trend: [{ month: 'YYYY-MM', count }] } }`. Last 12 months including the current (unfinished) month, oldest first, zero-filled; active orders except `CANCELLED` and `RETURNED`. No parameters.
- **Used By**: `useSalesService.getMonthlyOrders`, `<AnalyticsMonthlyBarCard>`

#### Get Monthly Customer Signups Report
- **Endpoint**: `/api/v1/customers/reports/monthly-signups/`
- **Method**: `GET`
- **Permission**: `customer_api.view_customerprofile`.
- **Response Structure**: same shape as the monthly orders report; counted by account registration date.
- **Used By**: `useCustomerService.getMonthlySignups`, `<AnalyticsMonthlyBarCard>`

#### Track Order by Invoice Number (public)
- **Endpoint**: `/api/v1/sales/track/{invoice_number}/`
- **Method**: `GET`
- **Permission**: public (`isPublic: true`; no token sent).
- **Response Structure**: whitelist only: `invoice_number`, `sale_date`, `created_at`, `status`, `status_label`, `subtotal_amount`, `discount_amount`, `tax_amount`, `shipping_amount`, `total_amount`, `shipping_method_snapshot`, `items` (`product_name`, `variant_name`, `sku`, `quantity`, `unit_price`, `line_total`). Customer identity, addresses, notes and payment information are never returned.
- **Errors**: `404` for an unknown or inactive invoice.
- **Used By**: `useSalesService.trackOrderByInvoice` (maps the response to `TrackedOrder`)

### Domain: Campaigns (`useCampaignService`)

#### Staff: list, detail, create, edit, delete
- **Endpoints**: `/api/v1/campaigns/` (`GET` list with `phase`/`search`, `POST`), `/api/v1/campaigns/{id}/` (`GET`, `PATCH` only, `DELETE` drafts only)
- **Permissions**: Django model permissions (`campaign_api.view/add/change/delete_campaign`). `PATCH` of a **live** campaign accepts only `name`, `description`, `note`, `banners`, `cms_page` and `end_at`; the rule, start and selections are locked. The `phase` (`DRAFT`/`SCHEDULED`/`LIVE`/`ENDED`/`CANCELLED`) comes from the backend clock, never computed here. `PATCH` returns the detail plus `left_out` (products kept out by another campaign); a refused date change is a 400 with `errors.conflicts`.

#### Staff actions
- **Endpoints**: `.../{id}/preview/` (`POST`, no changes), `.../{id}/publish/` (`POST` `{ start_now }`, behind `campaign_api.publish_campaign`), `.../{id}/refresh-products/` (`POST`, `publish_campaign`), `.../{id}/cancel/` (`POST`, behind `campaign_api.cancel_campaign`), `.../{id}/clone/` (`POST`, `add_campaign`)
- **Response**: preview `{ matched_count, discounted_count, skipped: [{ product_id, product_name, reason, campaign_name? }], dates_checked }`; publish and refresh `{ campaign, product_count, discounted_count, left_out }`.

#### Public
- **Endpoints**: `/api/v1/campaigns/public/live/` (`GET`, live campaigns for footer/homepage links), `/api/v1/campaigns/public/{slug}/` (`GET`, landing data incl. `cms_page.path`, `ends_at`, `server_time`; **404 before start and after end or cancel**). Products of a campaign: `GET /api/v1/products/?campaign=<slug>` (live only, upcoming and out-of-stock excluded).

### Domain: Competitor Price Watch (`usePriceWatchService`, admin only)

#### Competitors / Product Links
- **Endpoints**: `/api/v1/price-watch/competitors/`, `/api/v1/price-watch/product-links/` (standard CRUD; list/detail embed the latest snapshot)
- **Permissions**: Django model permissions (`price_watch_api.view/add/change/delete_*`). Creating or editing a link **never fetches** a price — it records the URL only.

#### Product Price Comparison
- **Endpoint**: `/api/v1/price-watch/products/{product_id}/prices/` (`GET`)
- **Response**: `{ product_id, product_name, product_slug, our_price, competitors: [{ competitor, url, status, price, regular_price, http_status, fetched_at, is_stale, is_paused, delta, delta_percent, … }] }` — deltas/percentages are backend-computed; a missing `price` means blocked, stale or never fetched (shown as `—`, never as zero).

#### Link Actions
- **Endpoints**: `/api/v1/price-watch/product-links/{id}/refresh/` (`POST`, 202 — **queues** a background fetch, behind `price_watch_api.refresh_competitor_prices`), `/api/v1/price-watch/product-links/{id}/snapshots/` (`GET`, paginated fetch history, newest first, failures included)

### Domain: Products (`useProductService`)

#### List Products
- **Endpoint**: `/api/v1/products/`
- **Method**: `GET`
- **Query Parameters**: `page` (integer), `page_size` (integer), `search` (string), `categories` (comma-separated integer IDs), `brands` (comma-separated integer IDs), `is_zero` (boolean; omitted when unfiltered, `true` or `false` when filtered), `is_out_of_stock` (boolean; omitted when unfiltered, `true` or `false` when filtered), `is_upcoming` (boolean; omitted when unfiltered, `true` or `false` when filtered), `has_image` / `has_category` / `has_warranty` (boolean; the admin sends only `false`, to list products missing an active image, a category or a warranty text), `attr_<attribute-slug>` (comma-separated value slugs; OR within one attribute, AND across attributes)
- **Response Structure**: `PaginatedResponse<Product>` (each `Product` includes `is_out_of_stock: boolean`, `is_upcoming: boolean` and `warranty: string`, empty when the product has none). For an upcoming product, `current_selling_price` is `null` unless the caller may edit products — the price must not be displayed on the storefront.

#### Bulk Product Categories Lookup
- **Endpoint**: `/api/v1/products/categories/`
- **Method**: `GET`
- **Query Parameters**: `product_ids` (comma-separated integer IDs) OR `slugs` (comma-separated product slugs); exactly one is required.
- **Response Structure**: `ProductBulkCategoriesResponse` (`{ success: boolean, data: Array<{ product_id: number, product_slug: string, categories: ProductCategoryRef[] }> }`)

#### Get Top Selling Products Report
- **Endpoint**: `/api/v1/products/top-selling/`
- **Method**: `GET`
- **Query Parameters**: `days` (number, default `90`)
- **Response Structure**: `TopSellingProductsReport` (`period: { days, start_date, end_date }`, `products: Array<{ product_name, slug, default_image, sold_units, order_count }>`)

#### Products Overview (admin)
- **Endpoint**: `/api/v1/products/reports/overview/`
- **Method**: `GET`
- **Permission**: `product_api.view_product`
- **Purpose**: Catalog figures for the `/admin/products` summary cards and the dashboard "Needs attention" panel. Over the whole catalog, independent of the list filters; no stock figure (stock is not real time).
- **Response Structure**: `ProductOverview`: `total`, `new_last_30_days`, `available`, `out_of_stock` (manual flag), `upcoming`, `zero_price` (upcoming excluded), `needs_attention` (no image, category or brand) with `no_image`, `no_category`, `no_brand`, and `no_warranty` (reported on its own, not part of `needs_attention`). `pending_reviews`, `unanswered_questions` and `best_seller_30d` are `null` unless the caller also holds the matching view permission.
- **Used By**: `ProductOverviewCards`, `useDashboardAttention` (`buildProductAttentionItems` links each item to the matching list filter).

#### Bulk Update Product Brand (admin)
- **Endpoint**: `/api/v1/products/bulk-update-brand/`
- **Method**: `POST`
- **Permission**: `product_api.change_product`
- **Body**: `{ product_ids: number[] (1-100), brand: number | null, dry_run?: boolean }`; `brand: null` clears the brand.
- **Purpose**: Change the brand of the checked products on `/admin/products`. The page first calls it with `dry_run: true` to show a preview, then again without it to apply.
- **Response Structure**: `ProductBulkBrandResult` (`brand`, `dry_run`, `to_change: [{ id, name, current_brand }]`, `unchanged: [{ id, name }]`, `updated`).
- **Behavior**: All-or-nothing in one transaction. An unknown or deleted product, an unknown or inactive brand, or more than 100 ids returns `400` and changes nothing. Products already on the target brand are listed under `unchanged` and not rewritten.

#### Bulk Update Product Warranty (admin)
- **Endpoint**: `/api/v1/products/bulk-update-warranty/`
- **Method**: `POST`
- **Permission**: `product_api.change_product`
- **Body**: `{ product_ids: number[] (1-100), warranty: string (max 100, trimmed), dry_run?: boolean }`; an empty `warranty` clears it and the field is required.
- **Purpose**: Set or clear the warranty text of the checked products on `/admin/products`, with the same preview-then-apply flow as the brand.
- **Response Structure**: `ProductBulkWarrantyResult` (`warranty`, `dry_run`, `to_change: [{ id, name, current_warranty }]`, `unchanged`, `updated`).
- **Behavior**: Same all-or-nothing rules as the bulk brand change.

#### Product Discount Prices
- **Fields (list and detail)**: `current_selling_price` is the regular price and is never changed by a discount. `effective_price` is what the customer pays (the regular price unless a discount applies now), `discount_percent` (whole percent, rounded down, `null` without a discount), `discount_ends_at` (only while a discount applies; `null` for a permanent one) and `is_on_sale`. For an upcoming product hidden from the viewer these are `null`/`false`. Users with `product_api.set_product_discount` also get the raw `discount_type`, `discount_value`, `discount_starts_at`.
- **Storefront mapping**: `useProductService.mapProductResponse` sets `price` to the price the customer pays and `originalPrice` to the regular price only while a discount applies; `current_selling_price` stays the regular price (admin forms edit it). The cart, checkout, JSON-LD, analytics and System Builder all use `getEffectivePrice`.
- **Set / replace one product's discount**: `PUT /api/v1/products/{id}/discount/` with `{ discount_type: 'FLAT' | 'PERCENTAGE', discount_value, starts_at?, ends_at? }` (give both dates for a scheduled discount, neither for a permanent one). Returns the product detail. `DELETE` removes it. Permission `product_api.set_product_discount`.
- **Bulk**: `POST /api/v1/products/bulk-set-discount/` (`product_ids` 1-100, the same discount fields, `dry_run?`) returns `{ dry_run, to_change, blocked, updated }`; applying with any blocked product fails with 400 and `errors.blocked: [{ id, name, reason, message }]` and changes nothing. `POST /api/v1/products/bulk-remove-discount/` returns `{ dry_run, to_change, unchanged, updated }`.
- **List filter**: `GET /api/v1/products/?on_sale=true|false`.
- **Orders**: order items carry `original_unit_price` (the regular price when a discount applied, else `null`); `unit_price` is what was paid.

#### Product Warranty (field)
- `Product.warranty` is short free text (max 100 characters, empty when none). It is returned on the product list and detail, and accepted on `POST /api/v1/products/` and `PATCH /api/v1/products/{id}/` (an empty string clears it; leaving it out keeps it).
- **Used By**: the storefront warranty chip (inline edit sends `{ warranty }` only), the admin product form, the admin details modal, and the products "No Warranty" filter.

#### Get Restock Insight Report
- **Endpoint**: `/api/v1/products/reports/restock-insight/`
- **Method**: `GET`
- **Permission**: `product_api.view_product`.
- **Query Parameters**: `days` (integer, default `90`, 1-365; sales window), `cover_days` (integer, default `7`, 1-90; days-of-cover threshold)
- **Response Structure**: `{ success, data: { period: { days, start_date, end_date }, cover_days, products: [{ product_name, slug, sold_units, current_stock, days_of_cover }] } }`. A rule-based flag (sales velocity against stock on hand), not a prediction; products with no sales in the window are not listed.
- **Used By**: `useProductService.getRestockInsight`

#### Optimize Product Image
- **Endpoint**: `/api/v1/product-images/{id}/optimize/`
- **Method**: `POST` (no body)
- **Permission**: Django model permission for `POST` on product images (`product_api.add_productimage`).
- **Behaviour**: resizes the image so its largest dimension is at most 500px, keeping the aspect ratio.
- **Response Structure**: `{ optimized, message?, original_dimensions, optimized_dimensions, original_size, optimized_size }`
- **Used By**: `useProductService.optimizeProductImage`

#### Bulk Optimize Product Images
- **Endpoint**: `/api/v1/product-images/bulk-optimize/?ids=1&ids=2`
- **Method**: `POST` (no body; ids go in the query string, repeated or comma-separated)
- **Permission**: Django model permission for `POST` on product images (`product_api.add_productimage`).
- **Validation**: at least one positive id, at most 100 distinct ids; otherwise `400 { ids: [message] }`. Images are processed independently.
- **Response Structure**: `{ total, optimized, skipped, failed, not_found, results[] }`
- **Used By**: `useProductService.bulkOptimizeProductImages`

#### Recalculate Product Image Resolutions
- **Endpoint**: `/api/v1/product-images/recalculate-resolution/`
- **Method**: `POST` (no body)
- **Permission**: `product_api.change_productimage`.
- **Behaviour**: queues a background run that recomputes the stored width/height of every product image from its file; unreadable files count as failed and are left unchanged.
- **Response Structure**: `202 { run_id, queued, batches }`
- **Used By**: `useProductService.recalculateImageResolutions`

### Domain: Attributes (`useAttributeService`)

#### Attribute Facets (public)
- **Endpoint**: `/api/v1/products/attribute-facets/`
- **Method**: `GET` (no auth)
- **Query Parameters**: same scope as List Products: `categories`, `brands`, `search`, `attr_<attribute-slug>`
- **Response Structure**: unpaginated `AttributeFacet[]` (`{ id, name, slug, group, unit, values: [{ id, value, slug, count, selected }] }`). Only filterable attributes. Counts are disjunctive: a value's count applies every other attribute's selection but not its own. Selected values are always returned.

#### Attributes (admin)
- **Endpoints**: `/api/v1/attributes/` (`GET` paginated, `POST`), `/api/v1/attributes/{id}/` (`GET`, `PATCH`, `DELETE`)
- **Permissions**: `product_api.view_attribute`, `add_attribute`, `change_attribute`, `delete_attribute`
- **Query Parameters**: `page`, `page_size`, `search` (name, group), `is_filterable`, `group`, `ordering`
- **Body**: `{ name, group?, unit?, is_filterable?, display_order? }`; `slug` is read-only and never changes after create.
- **Response Structure**: `Attribute` (with `values_count`)
- **Delete**: `400` while an active product uses any of its values.

#### Attribute Values (admin)
- **Endpoints**: `/api/v1/attribute-values/` (`GET` paginated, `POST`), `/api/v1/attribute-values/{id}/` (`PATCH`, `DELETE`)
- **Permissions**: `product_api.view_attributevalue`, `add_attributevalue`, `change_attributevalue`, `delete_attributevalue`
- **Query Parameters**: `page`, `page_size`, `search`, `attribute` (id)
- **Create**: `{ attribute, value }` is get-or-create: `201` with a new value, `200` with the existing one when it matches ignoring case, spaces, hyphens and underscores.
- **Update**: `{ value?, display_order? }`
- **Response Structure**: `AttributeValue` (with `product_count`)
- **Delete**: `400` while an active product uses the value.

#### Product attributes on product endpoints
- Product detail returns `attributes: ProductAttribute[]` grouped per attribute.
- Product create/update accept `attribute_value_ids: number[]`, which replaces the product's full set.

### Domain: Reviews (`useReviewService`)

#### Product Reviews (public read)
- **Endpoint**: `/api/v1/products/{id}/reviews/`
- **Method**: `GET` (no auth required; sent with the session when one exists so the customer's own pending review is included)
- **Query Parameters**: `page`, `page_size`
- **Response Structure**: paginated `ProductReview` (`{ id, rating, title, body, status, status_label, is_verified_purchase, created_at, created_by: { id, full_name } }`). Approved reviews plus the caller's own `status: 1` (Pending) review. The author never carries email or username.

#### Review Summary (public)
- **Endpoint**: `/api/v1/products/{id}/review-summary/`
- **Method**: `GET` (no auth)
- **Response Structure**: `ProductReviewSummary` (`{ average_rating: number | null, total_reviews }`), approved reviews only. Product detail does not carry rating fields; use this endpoint.

#### Review Eligibility
- **Endpoint**: `/api/v1/products/{id}/review-eligibility/`
- **Method**: `GET` (authenticated)
- **Response Structure**: `ReviewEligibility` (`{ can_review, reason }`), `reason` being `NOT_PURCHASED`, `ALREADY_REVIEWED` or `null`. Only a customer with an order of the product (any channel, not cancelled or returned) may review it; staff accounts follow the same rule.

#### Create Review
- **Endpoint**: `/api/v1/reviews/`
- **Method**: `POST` (authenticated)
- **Body**: `{ product, rating (1-5), title, body }`
- **Behaviour**: requires an order of the product (otherwise `400`, message "Only customers who have ordered this product can review it."). The review is created Pending and is public only after moderation. `400 { detail: "You have already reviewed this product." }` on a second review; field errors arrive as `{ errors: { rating|title|body: [...] } }`.

#### Review Moderation (admin)
- **Endpoints**: `/api/v1/reviews/` (`GET` paginated), `/api/v1/reviews/{id}/` (`GET`), `/api/v1/reviews/{id}/approve/` (`POST`), `/api/v1/reviews/{id}/reject/` (`POST`)
- **Permissions**: `review_api.view_review` (list, detail), `review_api.approve_review`, `review_api.reject_review` (one does not grant the other)
- **Query Parameters**: `page`, `page_size`, `search` (title, body, customer name), `status` (1 Pending, 2 Approved, 3 Rejected), `rating`, `product`
- **Response Structure**: `AdminReview`: the storefront review fields plus `product { id, name, slug }`, reviewer `{ id, full_name, email, username }`, `approved_at`, `approved_by { id, full_name }`, `updated_at`. Soft-deleted reviews are excluded.
- **Approve/Reject**: `200 { detail }`. Approving a rejected review returns `400` when the customer has a newer active review of the product. A rejected review lets the customer submit a new one. No delete from the admin panel.

### Domain: Product Questions (`useProductQuestionService`)

#### Product Questions (public read)
- **Endpoint**: `/api/v1/products/{id}/questions/`
- **Method**: `GET` (no auth required; sent with the session when one exists so the signed-in asker's own pending questions are included)
- **Query Parameters**: `page`, `page_size`
- **Response Structure**: paginated `ProductQuestion` (`{ id, question, answer, asker_name, source: 'CUSTOMER' | 'STAFF', status: 'PUBLISHED' | 'PENDING', created_at, answered_at }`), ordered by staff display order, then newest. Never carries the asker's account, email or phone.

#### Ask a Question
- **Endpoint**: `/api/v1/products/{id}/questions/`
- **Method**: `POST` (no auth required)
- **Body**: signed in: `{ question }`. Guest: `{ question, name, email?, phone? }`, with at least one of `email`/`phone`. The phone is normalised by the backend (separators removed, optional leading `+`, 7-15 digits).
- **Behaviour**: `201` with the question (`status: 'PENDING'`). It is public only once staff answer it. A guest is linked to the account with that email or phone, or to a new password-less account; that account cannot sign in until its owner uses "Forgot password" (phone-only accounts cannot sign in at all). Field errors arrive as `{ errors: { question|name|email|phone|contact: [...] } }`. Rate-limited: `429` after 5/hour per guest, 20/hour per signed-in user.

#### Question Management (admin)
- **Endpoints**: `/api/v1/product-questions/` (`GET` paginated, `POST`), `/api/v1/product-questions/{id}/` (`GET`, `PATCH`, `DELETE`), `.../{id}/answer/`, `.../{id}/publish/`, `.../{id}/hide/` (`POST`)
- **Permissions**: `product_question_api.view_productquestion` (list, detail), `add_productquestion` (create), `change_productquestion` (`PATCH`, answer, publish, hide), `delete_productquestion` (delete)
- **Query Parameters**: `page`, `page_size`, `search` (question, answer, asker name, contact email/phone, product name), `status` (`PENDING`, `PUBLISHED`, `HIDDEN`), `source` (`CUSTOMER`, `STAFF`), `product`
- **Response Structure**: `AdminProductQuestion`: `{ id, product { id, name, slug }, question, answer, status, source, display_order, asker_name, asked_by { id, full_name, email, username } | null, contact_email, contact_phone, answered_by { id, full_name } | null, answered_at, created_at, updated_at }`
- **Create**: `{ product, question, answer, display_order? }` creates a staff FAQ, published at once (`201`).
- **Answer**: `{ answer }` saves the answer and publishes. **Publish** needs an answer (`400` otherwise). **Hide** removes the question from the storefront. `PATCH { question?, answer?, display_order? }` cannot clear a published question's answer (`400`). **Delete** is a soft delete (`204`).

### Domain: Cart (`useCartService`)

#### Get Cart Items
- **Endpoint**: `/api/v1/cart/items/`
- **Method**: `GET`
- **Response Structure**: `CartItem[]`
- **Normalization**: Maps backend product representation to frontend `CartItem` model.

#### Add to Cart
- **Endpoint**: `/api/v1/cart/items/`
- **Method**: `POST`
- **Request Body**: `{ product: number, quantity: number }`

#### Update Cart Item
- **Endpoint**: `/api/v1/cart/items/{id}/`
- **Method**: `PATCH`
- **Request Body**: `{ quantity: number }`

#### Remove from Cart
- **Endpoint**: `/api/v1/cart/items/{id}/`
- **Method**: `DELETE`

### Domain: Checkout (`useCheckoutService`)

#### Validate Checkout
- **Endpoint**: `/api/v1/checkout/validate/`
- **Method**: `POST`
- **Request Body**: `CheckoutValidatePayload`. The optional `billing_address_id` must be one of the customer's saved `BILLING` addresses; `null` means "same as shipping".
- **Response Structure**: `CheckoutValidateResponse`

#### Confirm Order
- **Endpoint**: `/api/v1/checkout/confirm/`
- **Method**: `POST`
- **Request Body**: `CheckoutConfirmPayload`, including the optional `billing_address_id` (as in validate). A changed billing address needs a new idempotency key.
- **Headers**: `Idempotency-Key` (required)
- **Response Structure**: `Order`

#### Get Order Details
- **Endpoint**: `/api/v1/orders/{id}/`
- **Method**: `GET`
- **Response Structure**: `Order`
- **Normalization**: Maps `BackendOrderDetail` to frontend `Order` type via `mapOrderDetail`.

### Domain: Shipping (`useShippingService`)

#### List Shipping Methods
- **Endpoint**: `/api/v1/shipping/methods/`
- **Method**: `GET`
- **Request Parameters**: `page` (number), `page_size` (number), `search` (string), `is_active` (boolean)
- **Response Structure**: `PaginatedShippingMethods`

#### Get Shipping Method Details
- **Endpoint**: `/api/v1/shipping/methods/{id}/`
- **Method**: `GET`
- **Response Structure**: `ShippingMethod`

#### Create Shipping Method
- **Endpoint**: `/api/v1/shipping/methods/`
- **Method**: `POST`
- **Request Body**: `CreateShippingMethodPayload`

#### Update Shipping Method
- **Endpoint**: `/api/v1/shipping/methods/{id}/`
- **Method**: `PATCH` / `PUT`
- **Request Body**: `UpdateShippingMethodPayload`

#### Delete Shipping Method
- **Endpoint**: `/api/v1/shipping/methods/{id}/`
- **Method**: `DELETE`

### Domain: Customers (`useCustomerAddressService`, `useCustomerService`)

#### List Customer Addresses
- **Endpoint**: `/api/v1/customer-addresses/`
- **Method**: `GET`
- **Request Parameters**: `page`, `page_size`
- **Response Structure**: `PaginatedCustomerAddresses`

#### Create Customer Address
- **Endpoint**: `/api/v1/customer-addresses/`
- **Method**: `POST`
- **Request Body**: `CreateCustomerAddressPayload`

#### Update Customer Address
- **Endpoint**: `/api/v1/customer-addresses/{id}/`
- **Method**: `PATCH`
- **Request Body**: `UpdateCustomerAddressPayload`

#### List Customers
- **Endpoint**: `/api/v1/customers/`
- **Method**: `GET`
- **Request Parameters**: `page`, `page_size`, `customer_type`, `is_active`, `search`
- **Response Structure**: `PaginatedCustomers`

#### Get Customer
- **Endpoint**: `/api/v1/customers/{id}/`
- **Method**: `GET`
- **Response Structure**: `CustomerDetail`
- **Used by**: `/admin/customers/{id}/` header.

#### Convert Customer to Staff
- **Endpoint**: `/api/v1/customers/{id}/convert-to-staff/`
- **Method**: `POST` (no body)
- **Permissions**: `customer_api.convert_customer_to_staff`
- **Response Structure**: `CustomerDetail` with `role: 'STAFF'`. Only the role changes: the customer's data is kept, no role (group) is assigned, and it cannot be undone from the admin. A `400` means the account is already staff/owner or inactive.
- **Used by**: the "Convert to staff" button on `/admin/customers/{id}/` (shown only with the permission and only while `role` is `CUSTOMER`).

#### Get Customer Summary
- **Endpoint**: `/api/v1/customers/{id}/summary/`
- **Method**: `GET`
- **Permissions**: `customer_api.view_customerprofile` and `sale_api.view_sale`
- **Response Structure**: `CustomerSummary`. From the customer's active orders on every channel:
  - `net_ltv`: delivered orders only.
  - `average_order_value`: `net_ltv` ÷ delivered orders, or `null`.
  - `total_orders`: every status, with `cancelled_orders`, `delivered_orders` and `returned_orders`.
  - `return_rate`: returned ÷ (delivered + returned) in %, or `null`.
  - `last_order`: `{ id, invoice_number, sale_date, status }` or `null`.
- **Used by**: `<AdminCustomerSummaryCards>` on `/admin/customers/{id}/`.

#### Get Customer Cart (staff)
- **Endpoint**: `/api/v1/customers/{id}/cart/`
- **Method**: `GET`
- **Permissions**: `customer_api.view_customerprofile` and `cart_api.view_cart`
- **Response Structure**: `CustomerCart`. The current (active) cart only: `items[]` with a slim `product`, plus `quantity` and `line_total`; also `total_quantity` and `subtotal`. `id` is `null` and `items` is empty when there's no active cart; viewing never creates one.
- **Used by**: `<AdminCustomerCartTab>`.

#### Get Customer Wishlist (staff)
- **Endpoint**: `/api/v1/customers/{id}/wishlist/`
- **Method**: `GET`
- **Request Parameters**: `page`, `page_size`
- **Permissions**: `customer_api.view_customerprofile` and `wishlist_api.view_wishlist`
- **Response Structure**: `PaginatedCustomerWishlist` (`CustomerWishlistItem`: `id`, slim `product`, `added_at`), newest first.
- **Used by**: `<AdminCustomerWishlistTab>`.

#### Get New Customers Daily Report
- **Endpoint**: `/api/v1/customers/reports/new-customers/`
- **Method**: `GET`
- **Query Parameters**: `days` (integer between `1` and `365`, default `90`)
- **Response Structure**: `{ success: boolean, data: NewCustomersReport }` (`period: { days, start_date, end_date }`, `daily_trend: Array<{ date: string, count: number }>`)

### Domain: Orders (`useOrderService`)

#### Get Orders List (Customer)
- **Endpoint**: `/api/v1/orders/`
- **Method**: `GET`
- **Response Structure**: `BackendOrderSummary[]` (backend may return wrapped `results` array)
- **Normalization**: Maps to `Order` list via `mapOrderSummary`.

#### Get Order Details (Customer)
- **Endpoint**: `/api/v1/orders/{id}/`
- **Method**: `GET`
- **Response Structure**: `BackendOrderDetail`
- **Normalization**: Maps to `Order` type via `mapOrderDetail`.

#### Cancel Order
- **Endpoint**: `/api/v1/orders/{id}/cancel/`
- **Method**: `POST`
- **Response Structure**: `BackendOrderCancelResponse`

### Domain: Notifications (`useOrderNotificationService`)

#### List Order Notification Recipients
- **Endpoint**: `/api/v1/email/order-notification-recipients/`
- **Method**: `GET`
- **Request Parameters**: `page`, `page_size`, `search`, `is_active`
- **Response Structure**: `PaginatedOrderNotificationRecipients`

#### Create Recipient
- **Endpoint**: `/api/v1/email/order-notification-recipients/`
- **Method**: `POST`
- **Request Body**: `CreateOrderNotificationRecipientPayload`

#### Update Recipient
- **Endpoint**: `/api/v1/email/order-notification-recipients/{id}/`
- **Method**: `PATCH`
- **Request Body**: `UpdateOrderNotificationRecipientPayload`

#### Delete Recipient
- **Endpoint**: `/api/v1/email/order-notification-recipients/{id}/`
- **Method**: `DELETE`

### Domain: Auth (`useEmailVerification`, `useApiClient`)

#### Get Email Verification Status
- **Endpoint**: `/api/v1/auth/email-verification/status/`
- **Method**: `GET`
- **Response Structure**: `{ email: string, email_verified: boolean }`

#### Request Email Verification
- **Endpoint**: `/api/v1/auth/email-verification/request/`
- **Method**: `POST`

### Domain: Phone verification (`usePhoneVerification`)

#### Request a Phone Verification Code
- **Endpoint**: `/api/v1/auth/phone-verification/request/`
- **Method**: `POST` (no body). Sends a 6-digit SMS code to the signed-in user's `User.phone`.
- **Errors (`400`/`429`)**: no phone, already verified, wait 2 minutes between codes, at most 5 per hour. The message is shown to the user.
- **Used by**: `<AccountPhoneVerification>` on `/my-account`.

#### Confirm a Phone Verification Code
- **Endpoint**: `/api/v1/auth/phone-verification/confirm/`
- **Method**: `POST`
- **Request Body**: `{ code: string }` (6 digits)
- **Errors (`400`)**: wrong code (with attempts left, 5 allowed), expired or no active code. Verification is read from `phone_verified` on `/api/v1/users/me/`, the users list/detail and the customer detail.

#### Phone Verification History (staff)
- **Endpoint**: `/api/v1/phone-verifications/?user=<id>&page=&page_size=`
- **Method**: `GET` (read-only). Needs `sms_api.view_phoneverification`.
- **Response**: paginated `{ id, user, phone, attempts, expires_at, verified_at, created_at, status }`, newest first. `status` is `VERIFIED`, `PENDING`, `EXPIRED` or `LOCKED`. The code is never returned.
- **Used by**: `<AdminPhoneVerificationHistory>` through `usePhoneVerificationHistory`. The customer detail returns `user_id` for the customer page.

#### Auth: Login, Refresh, Register, Logout, Password Reset
*(Handled centrally in `useApiClient`; backend verification required for full schema)*

### Domain: Permissions (`usePermissionService`)

#### List Permissions
- **Endpoint**: `/api/v1/permissions/`
- **Method**: `GET`
- **Response Structure**: `PaginatedPermissions` | `Permission[]`

### Domain: Roles (`useRoleService`)

#### List Roles
- **Endpoint**: `/api/v1/roles/`
- **Method**: `GET`
- **Response Structure**: `PaginatedRoles`

#### Create Role
- **Endpoint**: `/api/v1/roles/`
- **Method**: `POST`
- **Request Body**: `CreateRolePayload`

#### Update Role
- **Endpoint**: `/api/v1/roles/{id}/`
- **Method**: `PATCH`
- **Request Body**: `UpdateRolePayload`

#### Delete Role
- **Endpoint**: `/api/v1/roles/{id}/`
- **Method**: `DELETE`

### Domain: Security (`useContentSecurityService`)

#### Content Security Rules (Keyword, Domain, Hidden, Obfuscation)
- **Endpoints**: `/api/v1/content-security/{rule_type}/` (GET, POST), `/api/v1/content-security/{rule_type}/{id}/` (GET, PATCH, DELETE)
- **Rule Types**: `keyword-rules`, `domain-rules`, `hidden-content-rules`, `obfuscation-rules`
- **Query Parameters** (list): `page`, `page_size`, `search`, `ordering`, `category`, `severity`, `is_enabled`, `is_active`. Backend search/ordering fields per type: keyword → `keyword`, domain → `domain`, hidden-content → `pattern` (all also search `description`), obfuscation → ordering by `indicator`, search over `description` only (ordering also accepts `created_at`, `id`). Type-specific filters: `match_type` (keyword, domain), `indicator` (obfuscation).
- **Body** (create/update; update is `PATCH`):
  - Common: `category`, `severity`, `is_enabled`, `description`.
  - `keyword-rules`: `keyword` (required, non-blank), `match_type` (`WORD` default | `SUBSTRING`; case insensitive, no regular expression).
  - `domain-rules`: `domain` (bare host, lower-cased, no `/` or spaces), `match_type` (`SUBDOMAIN` default | `EXACT`).
  - `hidden-content-rules`: `pattern` (a CSS declaration containing `:`, e.g. `display:none`).
  - `obfuscation-rules`: `indicator` (`HTML_ENTITY` | `PERCENT_ENCODING` | `JS_ESCAPE` | `BASE64`; one active rule per indicator), `min_length` (optional, `BASE64` only, ignored by the others; the backend default is 40). The list rows carry `indicator` only; the detail adds `min_length`. There is no `pattern`.
  - `category` and `severity` use the same choices as the section below.
- **Response Structure**: `{Type}Rule` list rows, `{Type}RuleDetail`; paginated as `Paginated{Type}Rules`.
- **Frontend payloads**: `useContentSecurityService` sends only the fields above. Keyword and domain create calls refuse a match type outside the backend lists; the obfuscation calls refuse an unknown indicator and send `min_length` only for `BASE64`. Choice lists live in `constants/content-security-rules.ts`.

#### Redirect, HTML Tag & HTML Attribute Rules
- **Endpoints**: `/api/v1/content-security/{rule_type}/` (GET, POST), `/api/v1/content-security/{rule_type}/{id}/` (GET, PATCH, DELETE)
- **Rule Types**: `redirect-rules`, `html-tag-rules`, `html-attribute-rules`
- **Query Parameters** (list): `page`, `page_size`, `search`, `ordering`, `category`, `severity`, `is_enabled`, `is_active`. Backend search/ordering fields per type: redirect → `mechanism`, html-tag → `tag`, html-attribute → `pattern` (all also search `description`; ordering also accepts `created_at`, `id`). Type-specific filters: `mechanism_type` (redirect), `pattern_type` (html-attribute).
- **Body** (create/update; update is `PATCH`):
  - Common: `category`, `severity`, `is_enabled`, `description`.
  - `redirect-rules`: `mechanism` (required, non-blank; a JavaScript expression such as `window.location`, or a meta `http-equiv` value such as `refresh`), `mechanism_type` (`JAVASCRIPT` default | `META_REFRESH`).
  - `html-tag-rules`: `tag` (plain tag name; `<`/`>` stripped and lower-cased; must be alphanumeric, e.g. `script`).
  - `html-attribute-rules`: `pattern` (required, non-blank), `pattern_type` (`ATTRIBUTE` default | `SCHEME`).
  - `category`: `GAMBLING`, `ADULT`, `DRUG`, `MALWARE`, `SCAM`, `SPAM`, `PHISHING`, `REDIRECT`, `INJECTION`, `OBFUSCATION`, `HIDDEN_CONTENT`. `severity`: `INFO`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
- **Response Structure**: list rows `{ id, category, severity, is_enabled, is_active, created_at }` plus the type fields above; detail adds `description`, `updated_at`, `created_by`, `updated_by`. `is_active` is read-only. Lists are paginated (`PaginatedRedirectRules`, `PaginatedHtmlTagRules`, `PaginatedHtmlAttributeRules`).
- **Delete**: soft delete; responds `204`.
- **Permission**: Django model permissions on the rule model (`content_security_api.view_*` / `add_*` / `change_*` / `delete_*`), so each rule type is gated independently.
- **Used By**: Admin → Content Security → Detection Rules tabs.
- **Frontend payloads**: `useContentSecurityService.createRedirectRule` / `updateRedirectRule` send `mechanism` and `mechanism_type`, and `createHtmlAttributeRule` / `updateHtmlAttributeRule` send `pattern` and `pattern_type`, plus the common fields; nothing else. A blank `mechanism` / `pattern` is refused client-side with the backend wording (`A redirect rule needs a mechanism.` / `An attribute rule needs a pattern.`). The list filters `mechanism_type` and `pattern_type` are sent when chosen. The choice lists (11 categories, 5 severities, the two type lists) live in `constants/content-security-rules.ts`.

#### Detection Rules Summary
- **Endpoint**: `/api/v1/content-security/detection-rules/summary/`
- **Method**: `GET`
- **Permission**: Any authenticated user (`IsAuthenticated`).
- **Response Structure**: `DetectionRulesSummary` — `{ keyword_rules, domain_rules, hidden_content_rules, obfuscation_rules, redirect_rules, html_attribute_rules, html_tag_rules, total }` (integers). Counts include disabled and deactivated rules, exclude soft-deleted ones, and ignore any list filters.
- **Used By**: Count badges on the Detection Rules tabs.

#### List Content Scans
- **Endpoint**: `/api/v1/content-security/scans/`
- **Method**: `GET`
- **Query Parameters**: `page`, `page_size`, `search` (`field_name`, `content_type`), `content_type`, `status`, `ordering` (`risk_score`, `scanned_at`, `id`; default `-risk_score,-scanned_at`). Backend also accepts `object_id`, `field_name`, `scanner_version`, `risk_score_min`, `risk_score_max`, `scanned_after`, `scanned_before`.
- **Response Structure**: `PaginatedContentScans`; rows `{ id, content_type, object_id, field_name, status, risk_score, finding_count, scanner_version, scanned_at }`. `status`: `CLEAN`, `LOW_RISK`, `REVIEW`, `HIGH_RISK`, `CRITICAL`.
- **Permission**: Any authenticated user (`IsAuthenticated`).

#### Run Content Scan
- **Endpoint**: `/api/v1/content-security/scans/`
- **Method**: `POST`
- **Body**: `ContentScanRunRequest` — `scan_type` (`OBJECT` default | `CONTENT_TYPE` | `ALL`), `content_type` (`PRODUCT` | `CATEGORY`; the composable upper-cases it), `object_id`, `field_names` (non-empty list, optional).
  - `OBJECT`: `content_type` + `object_id` required.
  - `CONTENT_TYPE`: `content_type` required; `object_id` rejected.
  - `ALL`: send only `scan_type`; `content_type`, `object_id` and `field_names` are rejected (the backend owns the list of content types).
  - Unsupported fields for a scan type return `400` rather than being ignored.
- **Response Structure** (`201`): `ContentScanRunResult` — `{ scanned_objects, scanned_fields, flagged_fields, total_findings, status_counts, scans }`. `scans` holds the results only for `OBJECT`; `CONTENT_TYPE` and `ALL` return counters with `scans: []` — read results back through the scan list.
- **Permission**: `content_security_api.run_content_scan`.
- **Behaviour**: The scanner only detects and reports; it never modifies, unpublishes or deactivates scanned content. Bulk runs execute inside the request.

#### Get Content Scan Detail
- **Endpoint**: `/api/v1/content-security/scans/{id}/`
- **Method**: `GET`
- **Response Structure**: `ContentScanDetail` — `{ id, content_type, object_id, object_label, field_name, status, risk_score, scanner_version, content_hash, scanned_at, created_at, updated_at, findings[] }`, where `findings` are finding-detail objects (below). `object_label` is empty once the object is gone.
- **Permission**: Any authenticated user (`IsAuthenticated`).

#### List Findings
- **Endpoint**: `/api/v1/content-security/findings/`
- **Method**: `GET`
- **Query Parameters**: `page`, `page_size`, `search` (`matched_value`, `rule_value`, `message`), `scan`, `content_type`, `object_id`, `field_name`, `detector`, `category`, `severity`, `review_status`, `ordering` (`created_at`, `id`; default `scan,id`). Backend also accepts `status` (parent scan status) and `rule_id`.
- **Response Structure**: `PaginatedContentScanFindings`; rows `{ id, scan, content_type, object_id, field_name, detector, category, severity, rule_value, matched_value, message, review_status, created_at }`. `detector`: `KEYWORD`, `DOMAIN`, `HTML_TAG`, `HTML_ATTRIBUTE`, `REDIRECT`, `HIDDEN_CONTENT`, `OBFUSCATION`. `review_status`: `PENDING`, `FALSE_POSITIVE`, `CONFIRMED`, `RESOLVED`.
- **Permission**: Any authenticated user (`IsAuthenticated`).

#### Get Finding Detail
- **Endpoint**: `/api/v1/content-security/findings/{id}/`
- **Method**: `GET`
- **Response Structure**: `ContentScanFindingDetail` — list fields plus `rule_id_value`, `metadata`, `reviewed_by`, `reviewed_at`, `review_note`, `updated_at`.
- **Permission**: Any authenticated user (`IsAuthenticated`).

#### Review / Resolve Finding
- **Endpoints**: `/api/v1/content-security/findings/{id}/review/`, `/api/v1/content-security/findings/{id}/resolve/`
- **Method**: `POST`
- **Body**: review → `{ review_status: 'FALSE_POSITIVE' | 'CONFIRMED', review_note?: string (max 2000) }`; resolve → `{ review_note?: string (max 2000) }`.
- **Response Structure**: `ContentScanFindingDetail` (updated finding, `200`).
- **Permission**: `content_security_api.review_content_scan_finding` (review), `content_security_api.resolve_content_scan_finding` (resolve).
- **Workflow**: `PENDING → FALSE_POSITIVE` (terminal) or `PENDING → CONFIRMED → RESOLVED` (terminal). Any other transition returns `400` ("A finding cannot move from X to Y."). Reviewing never changes the parent scan's `risk_score` or `status`, and never changes the scanned content.

### Domain: System (`useRequestLogService`)

#### List Request Logs
- **Endpoint**: `/api/v1/request-logs/`
- **Method**: `GET`
- **Request Parameters**: `page`, `page_size`, etc.
- **Response Structure**: `PaginatedRequestLogs`

#### Get Request Log Detail
- **Endpoint**: `/api/v1/request-logs/{id}/`
- **Method**: `GET`
- **Response Structure**: `RequestLog`

### Domain: Categories / Navigation (`useMegaMenu`)

#### Get Category Children
- **Endpoint**: `/api/v1/categories/children/`
- **Method**: `GET`
- **Query Parameters**: `ids` (string), `is_menu` (boolean)
- **Response Structure**: `CategoryChildrenApiItem[]` or `{ results: CategoryChildrenApiItem[] }`
- **Normalization**: Maps backend item to frontend `Category` model.

#### Get Root Categories
- **Endpoint**: `/api/v1/categories/roots/`
- **Method**: `GET`
- **Permission**: public.
- **Query Parameters**: `page` (integer), `page_size` (integer), `is_menu` (boolean; filters on storefront menu visibility). The backend also accepts `ids` and `slugs` (comma-separated).
- **Used By**: `useCategoryService.getRootCategories`

#### Bulk Delete Categories
- **Endpoint**: `/api/v1/categories/bulk-delete/`
- **Method**: `POST`
- **Permission**: `category_api.delete_category`.
- **Body**: `{ ids: number[] (1-100 positive ids), dry_run?: boolean (default false) }`
- **Behaviour**: each category is checked against the single-delete rule on its own. A category that is featured, or still has active subcategories, products, blog posts, suppliers or System Builder step mappings, is skipped and reported with every reason; the rest are soft-deleted. Children are handled before parents, so a parent selected together with all of its deletable children is deleted too. With `dry_run: true` nothing is deleted and the response shows what would happen.
- **Response Structure**: `BulkDeleteResult` = `{ dry_run, deleted: [{ id, name }], skipped: [{ id, name, reasons }], not_found: number[], deleted_count, skipped_count }`. `reasons` is an object keyed by `featured`, `products`, `blog_posts`, `subcategories`, `suppliers`, `builder_steps`.
- **Used By**: `useCategoryService.bulkDeleteCategories`

#### Get Category Price Range
- **Endpoint**: `/api/v1/categories/{id}/price-range/` (`{id}` is a category id or slug)
- **Method**: `GET`
- **Permission**: public.
- **Response Structure**: `CategoryPriceRange` = `{ category_id, min_price, max_price }`. The range covers the active products of the category and all its descendants; both prices are `null` when no product qualifies. Upcoming products are excluded.
- **Used By**: `useCategoryService`

#### Update Category Display Order
- **Endpoint**: `/api/v1/categories/{slug}/reorder/` (id also accepted)
- **Method**: `POST`
- **Permission**: `category_api.change_category`.
- **Body**: `{ display_order: number }` (integer, at least 1; a value above the number of siblings is clamped to the last position)
- **Response Structure**: the updated category detail.
- **Used By**: `useCategoryService.reorderCategory`

#### Get Featured Categories
- **Endpoint**: `/api/v1/categories/featured/`
- **Method**: `GET`
- **Permission**: public.
- **Response Structure**: unpaginated array of `{ id, name, slug, featured_icon }`, only active featured categories, ordered by `featured_display_order`.
- **Used By**: `useCategoryService`

#### Reorder Featured Categories
- **Endpoint**: `/api/v1/categories/featured/reorder/`
- **Method**: `PATCH`
- **Permission**: `category_api.change_category`.
- **Body**: `{ category_ids: number[] }` (unique ids; must include every active featured category exactly once)
- **Response Structure**: the reordered array of featured categories.
- **Used By**: `useCategoryService.reorderFeaturedCategories`

#### Feature / Unfeature a Category
- **Endpoint**: `/api/v1/categories/{id}/feature/` and `/api/v1/categories/{id}/unfeature/`
- **Method**: `POST` (no body)
- **Permission**: `category_api.mark_category_as_featured` (feature) and `category_api.remove_category_from_featured` (unfeature).
- **Behaviour**: a category must have a valid featured icon before it can be featured. Unfeaturing keeps the stored icon.
- **Response Structure**: `{ id, name, slug, featured_icon }`
- **Used By**: `useCategoryService.markCategoryAsFeatured`, `unfeatureCategory` (also exposed as `removeCategoryFromFeatured`)

#### Upload / Remove Featured Icon
- **Endpoint**: `/api/v1/categories/{id}/featured-icon/`
- **Method**: `POST` (upload or replace) and `DELETE` (remove); both share this one route.
- **Permission**: `category_api.change_category` for both methods.
- **Body (POST)**: `multipart/form-data` with the file field `featured_icon`. The category does not need to be featured yet.
- **Behaviour (DELETE)**: no body; the category must not currently be featured.
- **Response Structure**: `{ id, name, slug, featured_icon }`
- **Used By**: `useCategoryService.uploadFeaturedCategoryIcon`, `deleteFeaturedCategoryIcon`

### Domain: Blog (`useBlogService`)

#### List Blog Categories
- **Endpoint**: `/api/v1/blog/posts/categories/`
- **Method**: `GET`
- **Request Parameters**: `page` (number, optional), `page_size` (number, optional)
- **Response Structure**: `PaginatedBlogCategories` (`{ count: number, next: string | null, previous: string | null, results: BlogCategory[] }`, where `BlogCategory` has `{ id: number, name: string, slug: string, blog_post_count: number }`)

#### List Most Viewed Blog Posts
- **Endpoint**: `/api/v1/blog/posts/most-viewed/`
- **Method**: `GET`
- **Request Parameters**: `page` (number, optional), `page_size` (number, optional)
- **Response Structure**: `PaginatedMostViewedBlogPosts` (`{ count: number, next: string | null, previous: string | null, results: MostViewedBlogPost[] }`, where `MostViewedBlogPost` has `{ id: number, slug: string, name: string, view_count: number }`)

#### List Blog Post Tags
- **Endpoint**: `/api/v1/blog/posts/{id}/tags/`
- **Method**: `GET`
- **Path Parameters**: `id` (number or string slug)
- **Response Structure**: `BlogPostTag[]` (`Array<{ id: number, name: string, slug: string }>`)

#### Assign Blog Post Categories
- **Endpoint**: `/api/v1/blog/posts/{id}/categories/`
- **Method**: `POST`
- **Path Parameters**: `id` (number or string slug)
- **Payload**: `AssignBlogPostCategoriesPayload` (`{ category_ids: number[] }`)
- **Response Structure**: `AssignBlogPostCategoriesResponse` (`BlogPostItem`, including updated `categories: BlogCategory[]`)
- **Permission**: `blog_api.change_blogpost`

#### Remove Blog Post Category
- **Endpoint**: `/api/v1/blog/posts/{id}/categories/{category_id}/`
- **Method**: `DELETE`
- **Path Parameters**: `id` (number or string slug), `category_id` (number or string)
- **Response Structure**: `RemoveBlogPostCategoryResponse` (`void` / 204 No Content)
- **Permission**: `blog_api.change_blogpost`

### Domain: System Builder (`useSystemBuilderService`)

#### List / Get Builders
- **Endpoint**: `/api/v1/system-builder/builders/`, `/api/v1/system-builder/builders/{slug}/`
- **Method**: `GET`
- **Query Parameters** (list): `page`, `page_size`
- **Path Parameters** (detail): `slug` (numeric ID or slug)
- **Response Structure**: `PaginatedSystemBuildersResponse` (list) / `SystemBuilderDetail` (detail)
- **Permission**: Public read of active builders (`AllowAny`); a user with `system_builder_api.view_builder` also sees inactive builders. Create/update/delete require `add_builder`/`change_builder`/`delete_builder`.

#### Get Builder's Public Steps
- **Endpoint**: `/api/v1/system-builder/builders/{slug}/steps/`
- **Method**: `GET`
- **Path Parameters**: `slug` (numeric ID or slug)
- **Response Structure**: `BuilderStep[]` (unpaginated; active steps only, ordered by `display_order`)
- **Permission**: Public (`AllowAny`).

#### Get Builder Step's Eligible Products
- **Endpoint**: `/api/v1/system-builder/builders/{builder_slug}/steps/{step_slug}/products/`
- **Method**: `GET`
- **Path Parameters**: `builder_slug`, `step_slug` (numeric ID or slug)
- **Query Parameters**: `page`, `page_size`, `search`, `ordering` (`price_low` | `price_high` | `popularity` | `rating` | `latest` | `name_asc` | `name_desc`)
- **Response Structure**: `PaginatedResponse<Product>` — raw results are `ProductListSerializer` rows, mapped through `useProductService().mapProductResponse`. The backend resolves the step's mapped categories (including descendants where opted in) and excludes zero-priced and multi-variant products; no category/brand filter is accepted here.
- **Permission**: Public (`AllowAny`).

#### Builder Steps & Step Categories (Admin)
- **Endpoints**: `/api/v1/system-builder/builder-steps/`, `/api/v1/system-builder/builder-steps/{id}/`, `/api/v1/system-builder/builder-steps/{id}/reorder/`, `/api/v1/system-builder/builder-step-categories/`, `/api/v1/system-builder/builder-step-categories/{id}/`, `/api/v1/system-builder/builder-step-categories/{id}/reorder/`
- **Methods**: `GET`, `POST`, `PATCH`, `DELETE`
- **Response Structure**: `PaginatedBuilderStepsResponse` / `BuilderStepDetail`; `PaginatedBuilderStepCategoriesResponse` / `BuilderStepCategoryDetail`
- **Permission**: Admin-only (`IsAuthenticated` + the matching `view_*`/`add_*`/`change_*`/`delete_*` codename per action; `reorder` requires `change_*`). Never called by the storefront — customers only ever see a builder's active steps and a step's eligible products through the public endpoints above.
- **Bulk category mapping**: `POST /api/v1/system-builder/builder-step-categories/` takes `CreateBuilderStepCategoriesPayload` (`builder_step`, `categories: number[]`, optional `include_descendants`) and creates one mapping per category atomically, returning `BuilderStepCategoryDetail[]` in the order submitted. It does not accept `display_order` — reorder afterwards via the `reorder` action. The admin create form at `/admin/system-builder/step-categories` always uses this multi-select form, even for a single category.

### Domain: CMS (`useCmsService`)

Admin endpoints require authentication plus Django model permissions (a self-registered customer gets `403`); the `/public/` endpoints are anonymous. Lists use the standard `PaginatedResponse`. Write bodies that carry `base_revision_id` use it for optimistic concurrency against the page/section revision.

> **Frontend/backend mismatches found while documenting** (the composable calls routes the backend does not serve):
> - `GET /api/v1/cms/pages/{id}/sections/` — the route only accepts `POST`; read the composition from the page detail instead (`sections`).
> - `POST /api/v1/cms/pages/{id}/revisions/{revisionId}/rollback/` — the backend rollback is `POST /api/v1/cms/pages/{id}/rollback/` with body `{ revision_id }`.
> - `GET /api/v1/cms/pages/{id}/preview/` — no such route. Preview is `POST /api/v1/cms/pages/{id}/preview-token/` (body `{ revision_id? }`, returns `{ token, revision_id, expires_in }`), then the anonymous `GET /api/v1/cms/public/preview/{token}/`.
> - `POST /api/v1/cms/redirects/` and `DELETE /api/v1/cms/redirects/{id}/` — redirects are read-only (`GET` list and `GET /redirects/resolve/?path=`); they are created automatically when a published page's slug changes.

#### Section Types
- **Endpoint**: `/api/v1/cms/section-types/`
- **Method**: `GET`
- **Permission**: authenticated only
- **Response Structure**: unpaginated `Array<{ type, label, content }>` (the schema of each code-registered section type). The composable also accepts `{ results }`.

#### Global Sections
- **Endpoints**: `/api/v1/cms/sections/` (`GET` paginated, `POST`), `/api/v1/cms/sections/{id}/` (`PUT`, `DELETE`)
- **Permissions**: `cms_api.view_cmssection`, `add_cmssection`, `change_cmssection`, `delete_cmssection`
- **Query Parameters** (list): `page`, `page_size`; `archived=true` lists archived sections (archived ones are excluded by default).
- **Body**: create `{ name, section_type, content }`; update `{ name?, content?, base_revision_id? }`. `content` is a one-item list of `{ type, value }` and `type` must equal `section_type`; `value` is validated against the section type's schema.
- **Response Structure**: `CmsSection` detail (`201` on create, `200` on update, `204` on delete)
- **Delete**: refused while the section is referenced by other content.

#### Pages (list, create, detail, update, delete)
- **Endpoints**: `/api/v1/cms/pages/` (`GET` paginated, `POST`), `/api/v1/cms/pages/{id}/` (`GET`, `PUT`, `DELETE`); `{id}` also accepts the page slug.
- **Permissions**: `cms_api.view_cmspage`, `add_cmspage`, `change_cmspage`, `delete_cmspage` (reads included — drafts are returned)
- **Query Parameters** (list): `page`, `page_size`, `search` (title, slug), `archived=true` (archived pages only; they are excluded by default). `DELETE` also accepts `acknowledge=true`.
- **Body**: create `{ title, slug, parent?, template_key?, seo_title?, seo_description?, meta_keywords?, og_title?, og_description?, og_image?, canonical_url?, seo_noindex?, seo_nofollow?, sections? }` — send `template_key` or `sections`, not both. Update accepts the same fields except `parent` and `template_key`, plus `base_revision_id?`.
- **Response Structure**: list `CmsPage[]` in `PaginatedResponse`; create/read/update return `CmsPageDetail` (`201` on create); `204` on delete.
- **Delete**: guarded — the response lists dependencies (child pages, references) unless `acknowledge=true`; a page referenced by a navigation item can never be deleted.

#### Page Sections
- **Endpoints**: `POST /api/v1/cms/pages/{id}/sections/`, `PATCH|DELETE /api/v1/cms/pages/{id}/sections/{sectionId}/` (`GET` also exists on this row route), `POST .../sections/{sectionId}/duplicate/`, `PUT /api/v1/cms/pages/{id}/sections/reorder/`
- **Permissions**: `cms_api.change_cmspage` (row `GET`: `view_cmspage`)
- **Body**: add/update `{ name?, global_section?, content?, archived?, base_revision_id? }` — on add, exactly one of `global_section` or `content` is required (`400` otherwise). Reorder `{ order: number[], base_revision_id? }` (row ids in the new order). Row `DELETE` and `duplicate` take an optional `base_revision_id` query parameter.
- **Response Structure**: `PageSectionItem` (`201` for add and duplicate); reorder returns `PageSectionItem[]`; delete `204`.

#### Revisions and Rollback
- **Endpoint**: `GET /api/v1/cms/pages/{id}/revisions/`; rollback is `POST /api/v1/cms/pages/{id}/rollback/` with `{ revision_id }` (see mismatch note above).
- **Permissions**: revisions `view_cmspage`; rollback `publish_cms_page`
- **Response Structure**: revisions `Array<{ id, created_at, user }>`; rollback returns `CmsPageDetail`. Rollback restores the old content as a new revision and publishes it.

#### Page Lifecycle (publish, unpublish, archive, restore)
- **Endpoints**: `POST /api/v1/cms/pages/{id}/publish/`, `/unpublish/`, `/archive/`, `/restore/`
- **Permissions**: `publish_cms_page`, `unpublish_cms_page`, `archive_cms_page` (also required for restore)
- **Body**: publish accepts `{ revision_id?, go_live_at?, expire_at? }` (`revision_id` cannot be combined with `go_live_at`/`expire_at`); the others take no body. The composable sends none.
- **Response Structure**: `CmsPageDetail`

#### Page Preview
- **Endpoints**: `POST /api/v1/cms/pages/{id}/preview-token/` (`change_cmspage`) and `GET /api/v1/cms/public/preview/{token}/` (anonymous; the signed token carries the permission binding, response is `Cache-Control: no-store`)
- **Body**: `{ revision_id? }`; `400` when the page has no revision to preview.
- **Response Structure**: token `{ token, revision_id, expires_in }`; preview is the page with resolved sections (same shape as a public page).

#### Navigation Menus and Items
- **Endpoints**: `/api/v1/cms/navigation/` (`GET`, `POST`), `/api/v1/cms/navigation/{id}/` (`GET`, `PATCH`, `DELETE`), `/api/v1/cms/navigation/{menuId}/items/` (`POST`), `.../items/{itemId}/` (`GET`, `PATCH`, `DELETE`), `.../items/reorder/` (`PUT`)
- **Permission**: `cms_api.manage_cms_navigation` for every operation
- **Body**: menu `{ name, key }` (update: both optional; `is_active` is not writable). Item `{ label, link_type, parent?, page?, external_url?, is_visible?, open_in_new_tab? }`: `PAGE` requires `page` and a blank `external_url`; `EXTERNAL` requires `external_url` and no `page`. When changing `link_type` on update, send the new target and clear the old one in the same request. Reorder `{ parent?, order: number[] }` (item ids among one parent).
- **Response Structure**: menu list `{ id, name, key, is_active }` (the composable accepts an array or `{ results }`); menu detail adds `created_at`, `updated_at`, `items`; items are `CmsNavigationItem`; reorder returns the reordered siblings array.
- **Delete**: a menu `DELETE` is a soft delete with no restore. A page referenced by a navigation item cannot be deleted.

#### Media (images and documents)
- **Endpoints**: `/api/v1/cms/media/images/` and `/api/v1/cms/media/documents/` (`GET` paginated, `POST`), `.../{id}/` (`DELETE`; the backend also serves `GET`, `PUT`, `PATCH`)
- **Permission**: `cms_api.manage_cms_media` for every operation
- **Query Parameters** (list): `page`, `page_size`
- **Body**: `multipart/form-data`. Image `{ image (file), title?, alt_text? }`; document `{ file, title? }`. The composable sends the document under the form key `document`, but the backend field is `file` — verify before relying on document upload. Limits (size, pixels, allowed extensions) come from the `/api/v1/cms/media-config/` singleton and are validated server-side (real image decode, extension/format match).
- **Response Structure**: `CmsMediaImage` (`alt_text` maps to the Wagtail image description) / `CmsMediaDocument`; `201` on upload, `204` on delete.
- **Delete**: `400` with a structured dependency list while the file is referenced from CMS content; there is no override.

#### Audit Logs
- **Endpoint**: `/api/v1/cms/audit-logs/`
- **Method**: `GET`
- **Permission**: `cms_api.view_cmspage`
- **Query Parameters**: `page`, `page_size`; the backend also accepts `start_date`, `end_date` (ISO 8601; default window 90 days, clamped to 365), `action`, `content_type`.
- **Response Structure**: `PaginatedResponse<CmsAuditLog>` (`{ actor, actor_id, action, model, object_id, object, timestamp, data }`), newest first.

#### Redirects
- **Endpoint**: `/api/v1/cms/redirects/`
- **Method**: `GET`
- **Permission**: `cms_api.view_cmspage`
- **Response Structure**: `CmsRedirect[]` (paginated by the backend; the composable accepts an array or `{ results }`). Only slug-change redirects of CMS pages are listed. `GET /api/v1/cms/redirects/resolve/?path=` is anonymous (`400` without `path`, `404` when none).

#### Public Pages, Navigation and Sitemap
- **Endpoints**: `GET /api/v1/cms/public/pages/`, `GET /api/v1/cms/public/navigation/{key}/`, `GET /api/v1/cms/public/sitemap/`
- **Permission**: none (anonymous; the composable sends `isPublic: true`)
- **Query Parameters** (pages): `path` (full tree path, e.g. `/about-us/`) or `slug` (the page's own slug); `path` wins when both are sent. With neither, the published page list is returned. An unknown, unpublished or archived page returns `404`.
- **Response Structure**: pages — `PublicCmsPage` (`id, title, slug, path, template_key, seo_*, og_*, canonical_url, sections`, with global sections resolved to their published content); navigation — nested `PublicCmsNavigationItem[]` (`{ id, label, slug, url, open_in_new_tab, children }`; invisible items and unpublished/archived page targets are omitted; `404` for an unknown or inactive key); sitemap — published, indexable pages (`{ id, title, slug, path, seo_noindex, lastmod }`). Responses are cached server-side and invalidated on publish/unpublish.

### Domain: Purchasing & Accounting (`useSupplierService`, `usePurchaseService`, `useTransactionService`, `useChartOfAccountService`, `useProductVariantService`)

All list endpoints are paginated (`{ count, next, previous, results }`); each composable normalises a missing page to an empty one.

#### Suppliers (`useSupplierService`)
- **Endpoints**: `/api/v1/suppliers/` (`GET`, `POST`), `/api/v1/suppliers/{id}/` (`GET`, `PATCH`, `DELETE`)
- **Permission**: Django model permissions `supplier_api.view/add/change/delete_supplier`.
- **Query Parameters** (`GET` list): `page`, `page_size`, `search` (name, phone, email), `payment_type` (the composable sends it uppercased: `COD`/`CREDIT`/`PREPAID`), `category` (category id), `ordering` (`name`, `created_at`, `payment_type`, `id`; default `name`).
- **Body** (`POST`/`PATCH`): `name` (required, unique case-insensitively among active suppliers), `payment_type` (uppercased by the composable), `credit_days`, `contact_person`, `phone`, `email`, `address`, `notes`. `credit_days` is required and must be `15`, `30` or `45` when `payment_type` is `CREDIT`, and must be empty otherwise. The backend also accepts `categories` (list of category ids); the admin UI does not send it yet.
- **Response Structure**: list items carry `id, name, contact_person, phone, email, payment_type, credit_days, categories` (category names); detail adds `address, notes, is_active, created_at, updated_at`. `payment_type` is lower-cased by the composable.
- **Behaviour**: `DELETE` is a soft delete (`204`); deleted suppliers disappear from every read.
- **Used By**: Suppliers admin page, Purchases form (supplier picker).

#### Purchases (`usePurchaseService`)
- **Endpoints**: `/api/v1/purchases/` (`GET`, `POST`), `/api/v1/purchases/{id}/` (`GET`, `PATCH`, `DELETE`), `/api/v1/purchases/{id}/confirm/` (`POST`), `/api/v1/purchases/{id}/cancel/` (`POST`, no body)
- **Permission**: authentication only (`IsAuthenticated`); the backend does **not** yet require Django model permissions on this ViewSet, so any signed-in account can call it. Route guards in the admin are not a security boundary.
- **Query Parameters** (`GET` list): `page`, `page_size`, `supplier` (id), `status` (`DRAFT`/`CONFIRMED`/`CANCELLED`), `purchase_date_min`, `purchase_date_max` (`YYYY-MM-DD`). `search` and `ordering` are declared on the frontend type but the backend registers no search or ordering filter, so they are ignored.
- **Body** (`POST`/`PATCH`): `supplier` (id), `purchase_date`, `account_id` (optional; must be an active ASSET or LIABILITY account), `invoice_number` (optional; blank is replaced by `PUR-YYYYMMDD-<id>`), `discount_amount`, `tax_amount`, `notes`, `items: [{ product_variant_id, quantity, unit_cost }]` (at least one item; `quantity` > 0, `unit_cost` ≥ 0). `confirm` body: `{ account_id? }`, which replaces the purchase's account before confirming.
- **Response Structure**: list item `{ id, supplier, account, purchase_date, invoice_number, status, total_amount, accounting_transaction }`; detail adds `subtotal_amount, discount_amount, tax_amount, notes, cancellation_transaction, items[]` (each `{ id, product_variant, quantity, unit_cost, line_total }`). `create`, `PATCH`, `confirm` and `cancel` return the detail shape.
- **Behaviour**:
  - A new purchase is always `DRAFT`. Only a draft can have its supplier, date, account, invoice number or items changed (a non-draft `PATCH` may change only `discount_amount`, `tax_amount` and `notes`, never `items`); sending `items` on a draft replaces all of them. Only a draft can be deleted (soft delete, `204`); otherwise `400`.
  - `confirm` (draft only, needs at least one item, a total above zero and an active ASSET/LIABILITY account) posts a `PURCHASE` transaction (Dr Inventory Asset / Cr the chosen account) and adds a `PURCHASE` inventory movement of `+quantity` per item.
  - `cancel` (confirmed only) posts a reversing `ADJUSTMENT` transaction and adds an `ADJUSTMENT` movement of `-quantity` per item; status becomes `CANCELLED`.
  - Rule violations return `400` with field errors or `{ detail }`.
- **Used By**: Purchases admin pages.

#### Product Variants lookup (`useProductVariantService`)
- **Endpoint**: `/api/v1/product-variants/`
- **Method**: `GET` (read-only in the frontend)
- **Permission**: `product_api.view_productvariant` (model permissions).
- **Query Parameters**: `page`, `page_size`, `search` (SKU, color, size, product name), `product` (product id).
- **Response Structure**: `PaginatedResponse<{ id, product (name string), name, sku, color, size, current_stock }>`; only active variants; `current_stock` is the sum of inventory movements.
- **Used By**: Purchases item picker.

#### Transactions (`useTransactionService`)
- **Endpoints**: `/api/v1/transactions/` (`GET`, `POST`), `/api/v1/transactions/{id}/` (`GET`, `PATCH`, `DELETE`), `/api/v1/transactions/{id}/post/` (`POST`, no body)
- **Permission**: authentication only (`IsAuthenticated`); no Django model permission check on this ViewSet today.
- **Query Parameters** (`GET` list): `page`, `page_size`, `search` (transaction no, reference, description, line account code/name), `transaction_type`, `status` (`DRAFT`/`POSTED`), `account` (account id on any line), `transaction_date_min`, `transaction_date_max`, `ordering` (default `-transaction_datetime`; also `transaction_no`, `transaction_date`, `transaction_type`, `status`, `total_debit`, `id`).
- **Body** (`POST`/`PATCH`): `transaction_date`, `transaction_type` (`JOURNAL`, `PAYMENT`, `RECEIPT`, `INVESTMENT`, `OWNER_WITHDRAWAL`, `PURCHASE`, `SALE`, `ADJUSTMENT`, `OPENING_BALANCE`, `TRANSFER`), `reference`, `description`, `lines: [{ account_id, description?, debit_amount, credit_amount }]`.
- **Response Structure**: list item `{ id, transaction_no, transaction_date, transaction_datetime, transaction_type, reference, description, status, total_debit, total_credit, primary_debit_account, primary_credit_account, debit_line_count, credit_line_count }`; detail returns the same header with `lines[]` (`{ id, account, description, debit_amount, credit_amount }`).
- **Behaviour**: a new entry is `DRAFT` with a generated `TRX-YYYYMMDD-<id>` number. Lines need at least two entries, active accounts, one side per line (debit or credit, not both, not zero), and equal non-zero totals. Only a draft can be edited (sending `lines` replaces them), posted or deleted; `post` makes it `POSTED` (immutable) and `DELETE` is a soft delete of drafts only. Failures return `400 { detail }` with a generic message.
- **Used By**: Transactions admin pages.

#### Chart of Accounts (`useChartOfAccountService`)
- **Endpoints**: `/api/v1/chart-of-accounts/` (`GET`, `POST`), `/api/v1/chart-of-accounts/{id}/` (`GET`, `PATCH`, `DELETE`)
- **Permission**: Django model permissions `account_api.view/add/change/delete_chartofaccount`.
- **Query Parameters** (`GET` list): `page`, `page_size`, `search` (code, name, description), `account_type` (`ASSET`/`LIABILITY`/`EQUITY`/`REVENUE`/`EXPENSE`; comma-separated or repeated values allowed, unknown values ignored), `parent` (id), `is_active` (boolean), `ordering` (`code`, `name`, `created_at`, `id`; default `code`).
- **Body** (`POST`): `name`, `account_type`, `description`, `parent` (id; must be active, same `account_type`, no cycles), `is_active`, and optional opening fields `opening_balance`, `opening_date`, `opening_contra_account_id` (create-only; they post an opening-balance transaction). `code` is generated and read-only. `PATCH` rejects the opening fields (use the `set-opening-balance` action, not yet used by the frontend).
- **Response Structure**: `{ id, code, name, account_type, description, parent (display string "CODE - Name"), opening_balance, opening_date, is_active, created_at, updated_at }`.
- **Behaviour**: `DELETE` is a soft delete (`204`).
- **Used By**: Chart of Accounts admin page, Transactions lines and Purchases account picker.

**Not documented (no frontend caller):** `/api/v1/inventory-movements/` (no composable calls it), `/api/v1/transactions/statuses/`, `/api/v1/transactions/types/`, `/api/v1/chart-of-accounts/{id}/set-opening-balance/`, and write methods on `/api/v1/product-variants/`.

### Domain: Analytics (`useAnalyticsService`)

#### Record Visitor Heartbeat
- **Endpoint**: `/api/v1/analytics/heartbeat/`
- **Method**: `POST`
- **Permission**: public.
- **Body**: `{ session_id: string }` (1-64 characters; a client-generated, non-persistent id, not tied to any account)
- **Response Structure**: `204 No Content`. Failures are swallowed by the caller and never shown to a visitor.
- **Used By**: `useVisitorPresence` through `useAnalyticsService.recordHeartbeat`

#### Get Live Visitors
- **Endpoint**: `/api/v1/analytics/live-visitors/`
- **Method**: `GET`
- **Permission**: `analytics_api.view_analytics_report`.
- **Response Structure**: `{ success, data: { count, as_of } }` (distinct sessions with a heartbeat in the last 90 seconds). The service normalises it to `LiveVisitorsReport`.
- **Used By**: `useAnalyticsService.getLiveVisitors`

#### Get Traffic Report
- **Endpoint**: `/api/v1/analytics/traffic/`
- **Method**: `GET`
- **Permission**: `analytics_api.view_analytics_report`.
- **Query Parameters**: `days` (integer, default `30`, 1-365)
- **Response Structure**: `{ success, data: { configured, error, period: { days, start_date, end_date }, total_sessions, conversion_rate, channels: [{ channel, sessions }], countries: [{ country, sessions }] } }`, read from Google Analytics 4.
- **Not configured**: when GA4 is not set up (or the GA4 call failed) the backend answers `503` with `data.configured: false`. That body is real data, so the service reads it normally and any other error is rethrown.
- **Used By**: `useAnalyticsService.getTrafficReport`

## 4. Type Coverage Analysis
- Most operations are strongly typed via interfaces in `/types/`.
- **Inadequate Type Coverage (Requires Backend Schema Verification)**:
  - `GET /api/v1/cart/items/`: Current frontend mapping requires stricter typing for complex nested product representations.
  - `GET /api/v1/sales/statuses/`: Requires exact DRF choice-field mapping verification.

## 5. Route Relationships

### 5.1 Route-API Mapping
- **Many-to-Many**: Frontend routes often consume multiple endpoints to assemble view state (e.g., product detail pages call `/api/v1/products/{id}/`, `/api/v1/product-images/{id}/`, and relevant category endpoints).
- **Aliases & Redirects**:
  - `/account/orders/` and `/my-account/orders/`: `/account/orders/` is the primary route; `/my-account/orders/` redirects to it to maintain legacy compatibility. Both use `useOrderService.getOrders()`.
  - `/shop/` and `/shop-now/`: `/shop/` is the main storefront listing; `/shop-now/` redirects to the shop page via a temporary alias used in marketing campaigns. Both ultimately fetch product data via `useProductService.getProducts()`.

### 5.2 Consumption Logic
- All API consumption occurs via `useApiClient.request()`, ensuring standardized headers, authentication, and error handling.
- Storefront navigation uses `useRouter` and URL params, while API requests dynamically construct paths based on these parameters and required domain services.
