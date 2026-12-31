# Best Computer Hub — Design System

This document defines the visual language, UI principles, component conventions, interaction patterns, and accessibility expectations for the Best Computer Hub frontend.

The goal is to maintain a consistent, professional, customer-oriented e-commerce experience across the storefront and administrative interfaces.

---

## 1. Design Direction

The primary visual direction is:

**Technical Premium**

The interface should feel:

* clean
* modern
* professional
* trustworthy
* precise
* spacious
* technology-focused
* commerce-oriented

The design should prioritize usability and product discovery over decoration.

Avoid excessive visual effects that compete with product information or customer actions.

---

## 2. Core Design Principles

When designing or modifying UI, prioritize in this order:

1. Usability
2. Accessibility
3. Information clarity
4. Commerce conversion
5. Visual consistency
6. Responsive behavior
7. Performance
8. Animation and decoration

A visually impressive interface must not make shopping harder.

Important customer actions such as:

* searching
* browsing categories
* viewing prices
* checking availability
* adding to cart
* managing wishlist
* checking out

must remain obvious and easy to use.

---

## 3. Styling Technology

The project currently uses:

* Tailwind CSS 3
* CSS custom properties
* semantic color tokens
* class-based dark mode

Prefer Tailwind utility classes for component styling.

Avoid introducing additional styling frameworks without an architectural reason.

---

## 4. Semantic Color System

The design system uses CSS variables exposed through Tailwind semantic colors.

### Light / Default Palette

| Token | Value |
| --- | --- |
| `background` | `#F7F9FC` |
| `foreground` | `#101828` |
| `card` | `#FFFFFF` |
| `card-foreground` | `#101828` |
| `primary` | `#237BEA` |
| `primary-foreground` | `#FFFFFF` |
| `primary-hover` | `#1764C0` |
| `primary-soft` | `#EAF3FF` |
| `secondary` | `#E9EEF5` |
| `secondary-foreground` | `#243247` |
| `muted` | `#EEF2F7` |
| `muted-foreground` | `#667085` |
| `border` | `#E2E8F0` |
| `input` | `#FFFFFF` |
| `ring` | `#237BEA` |

### Dark Palette

| Token | Value |
| --- | --- |
| `background` | `#071426` |
| `foreground` | `#F8FAFC` |
| `card` | `#111F33` |
| `card-foreground` | `#F8FAFC` |
| `primary` | `#3B8DF5` |
| `primary-foreground` | `#FFFFFF` |
| `primary-hover` | `#65A5F7` |
| `primary-soft` | `#102E52` |
| `secondary` | `#1A2A40` |
| `secondary-foreground` | `#E2E8F0` |
| `muted` | `#16253A` |
| `muted-foreground` | `#94A3B8` |
| `border` | `#26364B` |
| `input` | `#0D1B2E` |
| `ring` | `#3B8DF5` |

### Header and Footer Accent

The header and footer always use the dark `--header-*` tokens. Their accent (`--header-primary`, with `-hover`, `-soft` and `-ring`) is the logo's royal blue (hue 217), lightened to `217 100% 66%` so small text keeps 6:1 contrast on the dark header (the exact logo blue is only 3.7:1). It drives the menu hover text and underline, the cart badge, the footer social hover and focus rings. Keep the hue on the logo's and the contrast at 4.5:1 or more (`tests/header-theme-colors.test.ts` checks both). The storefront's own `--primary` is a separate token.

### Semantic State Colors

| State | Light Value | Dark Value |
| --- | --- | --- |
| `success` | `#16A34A` | `#4ADE80` |
| `warning` | `#D97706` | `#FBBF24` |
| `destructive` | `#DC2626` | `#F87171` |
| `info` | `#0284C7` | `#38BDF8` |

Prefer semantic colors over hard-coded theme-specific colors.

### Preferred

```text
bg-background
text-foreground

bg-card
text-card-foreground

bg-primary
text-primary-foreground

bg-secondary
text-secondary-foreground

bg-muted
text-muted-foreground

bg-destructive
text-destructive-foreground

border-border
```

### Avoid

Avoid unnecessarily hard-coding colors such as:

```text
bg-white
text-black
bg-gray-100
text-gray-900
```

when an equivalent semantic token exists.

Hard-coded colors may still be used when the color itself carries intentional meaning, such as a specific rating or status treatment, but semantic tokens should remain the default.

---

## 5. Foreground Contrast

Background and foreground semantic tokens should normally be paired.

For example:

```text
bg-primary
text-primary-foreground
```

and:

```text
bg-card
text-card-foreground
```

Do not assume `text-white` will always contrast with `bg-primary`.

The primary color changes between light and dark themes.

Incorrect:

```text
bg-primary text-white
```

Preferred:

```text
bg-primary text-primary-foreground
```

Apply the same principle to other semantic background/foreground pairs.

---

## 6. Dark Mode

Light mode is the default theme. An explicitly saved user theme preference takes precedence.

Dark mode uses the `.dark` class.

All reusable UI should remain usable in both light and dark modes.

Prefer semantic tokens because they automatically adapt to theme changes.

**Forced light subtree (`.theme-light`)**: content that must always look the same, such as a document the user saves as a file (e.g. the Smart Builder build sheet, `<SystemBuilderBuildSheet>`), adds `.theme-light` to its root. That re-declares the light token values for the subtree (`:root, .theme-light` in `/assets/css/main.css`), so the same semantic classes (`bg-card`, `text-foreground`, `border-border`, …) stay light even when `<html>` has `.dark`. Don't use it for regular on-screen UI, which should follow the user's theme.

When introducing custom colors, verify:

* text contrast
* borders
* hover states
* disabled states
* focus states
* cards
* overlays
* inputs
* icons

in both themes.

Do not create components that depend exclusively on light-mode assumptions.

---

## 7. Typography

Typography should communicate a clean enterprise technology aesthetic.

Use clear hierarchy between:

* page titles
* section headings
* product names
* prices
* supporting labels
* metadata
* descriptions

UI text should prioritize readability.

Uppercase text with increased tracking may be used for small labels, category indicators, metadata, and technical labels.

Example:

```text
text-xs
font-medium
uppercase
tracking-widest
```

Do not overuse uppercase text for long content.

Product names and important customer information should remain easy to scan.

### Standard Heading Typography Scale

All storefront and administrative headings must adhere to the standardized H1–H6 scale. Weight is part of the standard: headings are `font-bold` (700); do not use `font-black` (900) or `font-extrabold` (800) on a heading.

| Heading | Font Size | Weight | Tailwind Usage | Semantic Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **H1** | 26px (24px below `sm`) | 700 | `text-2xl sm:text-[26px] font-bold` | Primary page title / main storefront category header |
| **H2** | 24px | 700 | `text-[24px] font-bold` / `text-2xl font-bold` | Product-list category heading / major section title |
| **H3** | 20px | 700 | `text-[20px] font-bold` / `text-xl font-bold` | Card group title / modal title / widget header / page section title |
| **H4** | 18px | 700 | `text-[18px] font-bold` / `text-lg font-bold` | Sub-section title |
| **H5** | 16px | 600 | `text-base font-semibold` | Minor sub-heading |
| **H6** | 16px | 600 | `text-base font-semibold` | Minor sub-heading (same size as H5) |

Heading rules:

- **One H1 per page.** Account or page chrome that shows a name (for example the My Account header) is not an H1 when the page body already has one.
- **The size follows the level, not the other way round.** An H2 is 24px and an H3 is 20px on every page. Do not shrink a heading tag to fit a small box; use one of the small-text tokens below instead.
- **No hero-size titles.** A page title is never larger than the H1 size (for example `text-4xl`/`text-5xl`).
- **Heading font.** Headings use the same font as the body (the system sans stack). The `font-display` class currently resolves to no font (none is defined in Tailwind or CSS), so it has no effect; do not rely on it for appearance.
- **Content headings.** Headings inside long-form content (blog articles, CMS pages) follow `.cms-prose` in `assets/css/main.css`, which uses this same scale (26 / 24 / 20 / 18 / 16 / 16).

Listing filter sidebar (category and brand pages): the "Filters" title is an H3. The block labels below it (Price Range, Brands, Categories, Active Filters and the attribute facet headings) are `h4` elements in the **H5 style** (`text-base font-semibold`, 16px / 600), so the title stands out and the blocks read as lighter sub-labels.

### Small Text Tokens (not headings)

Some small titles are part of a component, not of the page outline. They keep their own size and are not measured against the H1–H6 scale (use the heading tag that fits the outline, but this size).

| Token | Size / Weight | Tailwind Usage | Use |
| :--- | :--- | :--- | :--- |
| **Card title** | 14px / 700 | `text-sm font-bold` | Product card name, compact list item title |
| **Label** | 10–12px / 700–800, uppercase, tracked | `text-[10px] font-bold uppercase tracking-wider` (up to `text-xs`) | Form labels, filter group labels, metadata, badges |

### Paragraph Typography

| Token | Size / Line height | Weight | Spacing | Use |
| :--- | :--- | :--- | :--- | :--- |
| **Long-form text** | 16px / 28px | 400 | 20px after each paragraph | Blog articles, CMS pages, product description body |
| **Interface text** | 14px / 20px | 400 (500–600 for emphasis) | 12px after each paragraph where paragraphs stack | Commerce UI: product details, filters, order details, SEO text under a listing |
| **Caption** | 12px / 16px | 400–500 | none | Helper text, timestamps, fine print |

Muted body text uses `text-muted-foreground`; primary body text uses `text-foreground`.

---

## 8. Spacing

Prefer consistent spacing over arbitrary values.

Use Tailwind's spacing scale whenever practical.

Layouts should feel spacious without wasting screen area.

Commerce pages should maintain enough separation between:

* product information
* pricing
* purchasing actions
* specifications
* reviews
* related products

Avoid excessively dense interfaces.

Administrative interfaces may use slightly tighter spacing where information density is more important.

### Storefront Page Layout Standard

Applies to every storefront page, including the dynamic routes (product, product category, brand, blog post, Smart Builder, CMS page and customer order). Admin screens follow the compact rules in their own sections.

| Element | Standard | Tailwind Usage |
| :--- | :--- | :--- |
| **Page container** | Centered, 1280px max, 16px side padding | `container mx-auto px-4` |
| **Header** | A grey breadcrumb strip on every page: full-width `bg-muted/30 border-b`, with the breadcrumb in a container using 10px vertical padding | `bg-muted/30 border-b` + `container mx-auto px-4 py-2 sm:py-2.5` |
| **Title band** | Only on listing pages (product category, brand, blog, blog categories, all categories): the page title sits in a `bg-card border-b` band with 24px vertical padding. It is not taller than that, and carries no hero styling. | `bg-card border-b py-6` |
| **Space under the header** | 16px on phones, 24px from `sm`, 32px from `lg` | `mt-4 sm:mt-6 lg:mt-8` |
| **Gap between page blocks** | 24px; 32px between major sections (filters sidebar and results, content and sidebar) | `space-y-6` / `gap-6`; `space-y-8` / `gap-8` |
| **Card padding** | 24px; 40px for a long-form article card | `p-6`; `p-6 sm:p-10` |
| **Section divider** | A top border with 24 to 40px of padding above and 16 to 32px of margin above | `pt-6 sm:pt-8 lg:pt-10 border-t mt-4 sm:mt-6 lg:mt-8` |
| **Narrow content** | Pages that are a single column of details may narrow the inner width (for example the order page at `max-w-4xl`) but keep the same container, header and spacing | `max-w-4xl` inside the container |

Rules:

- Do not introduce a second header style (hero sections, 48px or 128px bands) on a storefront page.
- Use one `<main>` per page: the layout provides it, so pages must not add another `<main>`.
- Prefer these Tailwind values over arbitrary pixels.

---

## 9. Border Radius

The visual language favors rounded interfaces.

Reusable controls commonly use moderate rounding:

```text
rounded-lg
rounded-xl
rounded-2xl
```

Large visual containers may use stronger rounding when appropriate:

```text
rounded-3xl
rounded-[2.5rem]
rounded-[3rem]
```

Large radius values should primarily be used for major visual sections, hero containers, promotional areas, or intentionally prominent cards.

Do not apply extreme rounding to every element.

Maintain visual hierarchy through different radius sizes.

---

## 10. Borders and Shadows

Borders should generally use:

```text
border
border-border
```

Use borders to establish structure without creating excessive visual noise.

Shadows should be subtle by default.

Stronger shadows may appear during interactive states such as:

```text
hover:shadow-xl
hover:shadow-2xl
```

Avoid heavy permanent shadows across every card.

Cards should usually gain visual emphasis through a combination of:

* border
* background
* spacing
* hover state
* subtle shadow

---

## 11. Buttons

Prefer reusable button components such as:

```text
UiButton
Button
```

rather than repeatedly implementing button styles manually.

Supported conceptual variants include:

```text
primary
outline
ghost
```

Additional variants should only be introduced when there is a recurring UI requirement.

### Primary Button

Use for the dominant action.

Examples:

* Add to Cart
* Checkout
* Save
* Submit
* Confirm

### Outline Button

Use for secondary actions.

### Ghost Button

Use for low-emphasis actions, toolbar controls, and contextual interactions.

Avoid placing multiple visually dominant primary actions next to each other unless the workflow genuinely requires equal emphasis.

---

## 12. Button Behavior

Buttons must communicate interaction states.

Consider:

* default
* hover
* focus
* active
* loading
* disabled

Buttons performing asynchronous operations should prevent accidental repeated submission when appropriate.

Buttons inside forms must explicitly use the correct HTML type.

Use:

```html
<button type="button">
```

for non-submission actions.

Use:

```html
<button type="submit">
```

for form submission.

---

## 13. Icon Buttons & Action Controls

### Icon-Only Action Buttons

For common, visually recognizable actions such as:

- View
- Edit
- Delete
- Add
- Remove

prefer compact icon-only action buttons when they are used as secondary actions on cards, tables, list items, or similar dense admin interfaces.

Use visible text when:

- the action is not immediately recognizable from its icon
- the action is a primary/important CTA
- additional context is needed to prevent ambiguity
- the surrounding UI does not provide enough context

Icon-only buttons MUST:

- use the project's existing icon library (`lucide-vue-next`)
- have an accessible `aria-label`
- use an appropriate tooltip/title when useful for sighted users
- remain visually consistent with similar actions

Do not treat this as an absolute rule. Use judgment based on context and clarity.

Do not rely on the icon alone to communicate meaning to assistive technologies.

---

## 14. Icons

Use:

```text
lucide-vue-next
```

for application icons.

Do not introduce `lucide-react` or other React icon packages into Vue components.

Keep icon sizing consistent within similar controls.

Typical sizes include:

```text
w-4 h-4
w-5 h-5
w-6 h-6
```

Icons should support the interface rather than become decorative clutter.

---

## 15. Cards

Cards are used extensively for:

* products
* categories
* brands
* dashboard information
* content previews
* account information

A typical card should use semantic styling such as:

```text
bg-card
text-card-foreground
border
border-border
rounded-2xl
```

Interactive cards may add:

```text
hover:shadow-xl
hover:border-primary/20
transition-all
```

Do not make every card excessively animated.

---

## 16. Product Cards

Product cards should make the following information easy to scan:

* product image
* product name
* brand when available
* current price
* previous price when applicable
* rating when real rating data exists
* product status
* important customer actions

Product cards must not invent missing commerce information.

For example, if rating data is unavailable, do not display a fabricated rating merely to fill the layout.

Product cards should remain reusable across:

* homepage sections
* category pages
* search results
* related products
* new arrivals
* promotional listings

---

## 17. Product Images

Product imagery is a major part of the storefront experience.

Product image containers should maintain predictable dimensions to prevent layout shift.

Common product-card imagery may use:

```text
aspect-square
object-cover
```

or another intentionally defined aspect ratio.

Always provide meaningful `alt` text.

For product images, the product name is usually an appropriate baseline alt value unless more specific image context is available.

Do not assume a product always has an image.

Provide an intentional missing-image state.

Image loading strategy should consider whether the image is:

* above the fold
* part of the primary product gallery
* below the fold
* part of a large listing

Avoid lazy-loading critical above-the-fold imagery without considering performance impact.

---

## 18. Forms

Forms should use semantic HTML.

Interactive forms should generally use:

```html
<form @submit.prevent="submitHandler">
```

instead of depending only on button click handlers.

Forms should provide clear:

* labels
* required states
* validation errors
* disabled states
* loading states
* submission feedback

Do not rely solely on placeholder text as the field label.

Validation messages should appear close to the relevant field when possible.

---

## 19. Inputs

Inputs should use the semantic input and focus tokens.

Inputs should have visible focus behavior.

Consider:

```text
border-input
focus:ring-ring
```

or the equivalent behavior implemented by the project's reusable input components.

Input states should clearly distinguish:

* normal
* focused
* disabled
* invalid

---

## 20. Modals and Dialogs

Modals should provide predictable interaction behavior.

The backdrop should support click-outside closure when closing the modal that way is safe for the workflow.

Vue's:

```text
@click.self
```

may be used on the backdrop.

The modal container must prevent backdrop interaction from incorrectly triggering closure.

For data-entry modals:

* use a semantic `<form>`
* focus the first meaningful input when appropriate
* support keyboard submission
* use `type="button"` for auxiliary actions
* use `type="submit"` for the confirmation action

Use `nextTick()` when necessary to focus an element after the modal has rendered.

Do not automatically close destructive or sensitive dialogs from accidental interaction if doing so could cause user frustration or data loss.

---

## 21. Drawers

Drawers may be used for experiences such as:

* cart
* mobile navigation
* filters
* account actions

Drawers should:

* provide an obvious close control
* support keyboard interaction
* prevent confusing background interaction
* maintain clear visual hierarchy
* behave appropriately on mobile

Do not use drawers when a normal page provides a substantially better experience for complex workflows.

---

## 22. Accessibility

Accessibility is part of the definition of a complete UI, not an optional enhancement.

When building components, consider:

* semantic HTML
* keyboard navigation
* focus visibility
* accessible names
* form labels
* image alt text
* color contrast
* disabled states
* screen-reader context

Interactive non-button elements should not replace native buttons unnecessarily.

Prefer:

```html
<button>
```

over clickable:

```html
<div>
```

for actions.

Prefer:

```html
<NuxtLink>
```

for navigation.

---

## 23. Focus Management

Keyboard users must be able to identify the currently focused interactive element.

Do not globally remove focus outlines without providing an accessible replacement.

Dialogs and similar overlays should manage focus intentionally.

When opening a data-entry modal, focus may move to the first meaningful input.

When closing an overlay, returning focus to the triggering control is preferred where practical.

---

## 24. Responsive Design

The storefront must work across:

* mobile
* tablet
* laptop
* desktop

Design mobile behavior intentionally rather than treating it as a compressed desktop layout.

Important customer actions must remain accessible on smaller screens.

Product grids should adapt to available width.

Large multi-column product layouts should collapse into appropriate mobile structures.

Navigation should provide a dedicated mobile experience when desktop navigation cannot fit naturally.

---

## 25. Header

The storefront header supports two conceptual states:

```text
Expanded
Compact / Scrolled
```

The expanded header may contain multiple rows.

When the compact scrolled state is used, the intended order is:

```text
Logo
  →
Search
  →
Navigation
  →
Action Icons
```

Search must remain discoverable and usable in the compact state.

Header transitions should remain smooth without causing distracting layout jumps.

Mobile header behavior may differ from desktop behavior where necessary.

---

## 26. Search

Search is a primary e-commerce navigation mechanism.

The search interface should be:

* easy to find
* easy to focus
* keyboard accessible
* usable on mobile
* visually prominent without overwhelming navigation

Search UI should clearly distinguish between:

* empty state
* typing state
* loading state
* results
* no results
* errors

Do not hide search solely for visual simplification when it is a primary storefront action.

---

## 27. Navigation

Navigation should help customers understand the product catalog.

Desktop navigation may use:

* category menus
* mega menus
* nested navigation

Mobile navigation should prioritize clarity over reproducing the desktop mega menu exactly.

Navigation labels should use customer-facing terminology.

Avoid exposing internal backend terminology when a clearer customer-facing label exists.

---

## 28. Loading States

Asynchronous UI must provide appropriate feedback.

Depending on the interaction, use:

* loading indicators
* skeletons
* disabled controls
* progress feedback

Avoid large layout jumps between loading and loaded states.

For storefront product listings, skeleton layouts are preferred when they help preserve page structure.

---

## 29. Empty States

Empty states should explain what happened and, where useful, provide a next action.

Examples:

```text
No products found.
Your cart is empty.
Your wishlist is empty.
No reviews yet.
No orders found.
```

Do not display broken or partially rendered UI when a collection is empty.

---

## 30. Error States

Errors should be understandable to customers and administrative users alike.

Avoid exposing raw backend exceptions, technical request strings, HTTP method names, URLs, or status code signatures (such as `[POST] "...": 403 Forbidden`).

Where appropriate, provide:

* concise explanation extracted from the backend response (e.g. `detail` or `message`)
* retry action
* navigation alternative
* support path

Validation errors from DRF should be presented near the relevant form fields when possible.

API error toasts must utilize the centralized error handling utilities (`handleApiError` / `extractErrorMessage`) to present user-facing API messages or clean fallbacks.

---

## 31. Toasts and Notifications

Use transient notifications for lightweight feedback such as:

* item added
* item removed
* settings saved
* operation failed

Error toasts must consistently display backend-supplied user-facing error messages (such as `detail` or `message`) or generic user-friendly fallbacks. They must never display raw technical request strings, internal error objects, or status headers.

Do not use toasts as the only mechanism for important information that the user must read or act upon.

Avoid excessive toast notifications for routine interactions.

---

## 32. Animation

Animation should communicate state and hierarchy.

Use Tailwind transitions for normal UI interactions.

Examples:

```text
transition-colors
transition-transform
transition-all
duration-200
duration-300
duration-500
```

Use more advanced animation only when it materially improves the experience.

If the `motion` package is used, use its Vue-compatible API.

Do not use React-specific imports such as:

```text
motion/react
```

inside the Nuxt/Vue application.

Avoid excessive motion on commerce pages.

Product information and customer actions should remain the visual priority.

---

## 33. Hover Behavior

Hover effects may provide additional feedback on pointer-capable devices.

Examples include:

* subtle image zoom
* border emphasis
* shadow elevation
* text color changes
* contextual quick actions

Do not make essential actions available only through hover.

Touch users must still be able to access important functionality.

---

## 34. Customer-Facing vs Admin UI

The storefront and administration interface share the same core design system but have different priorities.

### Storefront

Prioritize:

* product discovery
* visual hierarchy
* trust
* readability
* conversion
* responsive behavior
* SEO-compatible rendering

### Admin

Prioritize:

* information density
* efficiency
* predictable forms
* filtering
* tables
* status visibility
* operational clarity
* permission-based control visibility (hiding unauthorized navigation and CRUD actions via `useAdminPermissions()`)

Do not force decorative storefront patterns into dense administrative workflows.

---

## 35. Component Reuse

Before creating a new generic UI component, check whether an existing component already solves the problem.

Prefer extending reusable primitives where appropriate rather than creating visually inconsistent duplicates.

Examples include:

```text
UiButton
UiBadge
UiCard
UiSearchInput
```

Do not over-generalize components prematurely.

A component should become generic because multiple real use cases share the abstraction, not because it might theoretically be reusable later.

---

## 36. Design Consistency Rule

When implementing new UI, first inspect nearby existing components and established design tokens.

Prefer consistency with the existing system unless the task explicitly introduces a design-system change.

New components should feel like part of the same application rather than isolated designs.

---

## 37. Final UI Check

Before considering a UI implementation complete, verify:

```text
Visual hierarchy
Responsive behavior
Light mode
Dark mode
Keyboard accessibility
Focus states
Semantic colors
Loading state
Empty state
Error state
Interactive states
Commerce-data accuracy
Reuse of existing primitives
```

Not every component requires every state, but each applicable state should be considered.

The goal is a consistent, accessible, customer-oriented interface rather than visual complexity.

---

## 38. Grid/List View Toggle Standard

Whenever a page provides both Grid View and List View options:
- **Button Order**: The Grid View icon must appear first (left), and the List View icon must appear second (right).
- **Default State**: The initial view must always default to **List View**.
- **Visual Indicator**: The List View toggle button must be visually active by default.
- **Scope**: This applies consistently across all Admin pages and any future pages offering dual view layouts.

---

## 39. Admin Numbered Pagination Standard

All administrative list and table interfaces that require numbered pagination must use `<UiPagination />` from `/components/ui/UiPagination.vue`.

- **Mandatory Single Standard**: `<UiPagination />` is the sole standard component for admin numbered page navigation. Do not build bespoke or page-local pagination controls or duplicate pagination logic.
- **Standardized Features & Layout**:
  - Concise item summary format on the left: `Showing X–Y of Z` (e.g. `Showing 1–10 of 1,572`).
  - Balanced page navigation controls on the right, displaying multiple page buttons near both the start and end boundaries.
  - Ellipsis (`...`) used strictly for skipped page ranges without introducing artificial layout gaps.
  - Stable, fixed slot count layout to prevent layout shift during page navigation.
  - Previous and Next page controls.
- **Extensibility**: If an admin page requires additional pagination behavior not currently supported, extend `<UiPagination />` directly rather than creating a separate pagination implementation.
- **Infinite Scroll vs. Numbered Pagination**:
  - Use **`<UiPagination />`** for admin tables, list views, and records management where users benefit from page jumping, explicit page numbers, and total count awareness.
  - Use **`<UiInfiniteScroll />`** (`useInfinitePagination`) for continuous streaming lists, dropdown selectors, compact modal feeds, and paginated filter option lists where discrete page numbers are unnecessary.
  - **Paginated Filter Option Standard**: All filter option lists across Storefront and Admin whose option API is paginated must use `useInfinitePagination` / `<UiInfiniteScroll />`. They must check the API's `next` pagination URL, load and append new option pages when scrolling reaches the end of list without overwriting existing options, stop requesting pages when `next` is `null`, prevent duplicate in-flight requests, preserve loaded option state when closed and reopened where lifecycle permits, fetch options strictly on demand, and debounce option searches (300ms).

---

## 40. Admin Reusable Table Standard (`<UiTable />`)

All administrative pages displaying tabular data must use `<UiTable />` from `/components/ui/UiTable.vue` instead of implementing raw `<table>` HTML markup or inline table styling directly within pages.

- **Mandatory Reusable Primitive**: `<UiTable />` is the sole standard table primitive for all Admin dataset tables. Future and existing Admin pages displaying tabular data must first look for and reuse `<UiTable />` rather than creating raw custom table markup or duplicate table components.
- **Presentation & Visual Responsibilities**:
  - Table container/wrapper with **`rounded-xl` (12px)** outer corner radius and responsive horizontal scroll handling (`overflow-x-auto`). Any Admin table wrapper or custom table container must also use **`rounded-xl`** on its outer surface.
  - Standard header rendering (`<thead>`, `<th>`) driven by a clean column definition prop.
  - Standard row (`<tr>`) and cell (`<td>`) styling enforcing consistent padding, typography, alignment, hover states, and semantic design tokens (`bg-card`, `text-card-foreground`, `border-border`, etc.).
  - Built-in empty state display when data collection is empty.
  - Built-in loading state display (skeletons or spinners) during data operations.
- **Customization via Reusable API**:
  - Column alignment, widths, and cell content (badges, images, action buttons) are defined via props and named slot templates (`#cell(columnKey)`) without hardcoding entity-specific logic into `<UiTable />`.
- **Strict Architectural Separation**:
  - **Pagination**: Kept separate. `<UiPagination />` and `<UiInfiniteScroll />` remain responsible for pagination controls positioned outside `<UiTable />`.
  - **Data & Business Logic**: Searching, filtering, sorting computations, permission checks, row action handling, and API data-fetching remain managed by parent pages or composables and passed into `<UiTable />`.

---

## 41. Admin UI Layout & Information Density Standards

All administrative panel pages across the application (including Categories, Products, Brands, Orders, Inventory, Users/Staff, Roles, Permissions, Notifications, Security, and future Admin CRUD pages) must adhere to these project-wide layout efficiency and information density standards.

### Admin Page Header Standard

For Admin pages that contain a breadcrumb/path, page title, and page-level actions:

- **Single-Row Header Layout**: Position the breadcrumb trail and page title together on the left side of the header row, with page-level action buttons (e.g. Refresh, Import, Add Entity) right-aligned on the same horizontal row.
- **Avoid Redundant Title Rows**: Do not allocate a dedicated vertical row solely for the page title when it can be cleanly combined with the breadcrumb/header row.
- **Omit Low-Value Subtitles**: Remove descriptive page subtitles or body paragraphs that consume vertical space without providing meaningful operational value.
- **Title Prominence & Hierarchy**: Ensure the page title remains visually prominent (e.g. `text-xl` or `text-2xl` display font) and clearly distinguishable from the breadcrumb text.
- **Responsive Adaptation**: On narrower screens or mobile viewports, allow the header row to wrap smoothly (`flex flex-col sm:flex-row sm:items-center justify-between gap-3`) rather than forcing horizontal clipping or overflow.

*Note: This is a layout-efficiency principle. It does not mandate forcing every page into an identical layout if a specific complex workflow genuinely requires unique header structures.*

### Admin Information-Density Standard

Administrative workflows prioritize operational efficiency and visibility of actionable data within the primary viewport.

- **Viewport Content Maximization**: Maximize the amount of useful data, metrics, and interactive controls visible above the fold by reducing excessive vertical padding and margins between major page sections.
- **Container Padding Reduction**: Prefer compact container margins and card padding (e.g. `p-3` or `p-3.5` instead of `p-6` or `p-8` for summary metrics and toolbars).
- **Corner Radius Standard (`rounded-xl`)**: All Admin KPI, statistic, and summary metric cards must use a consistent **`rounded-xl` (12px)** outer corner radius (applying a `rounded-xl` class override when using shared `<UiCard />`, without altering `<UiCard />`'s storefront defaults).
- **Whitespace Over Font Shrinking**: Increase information density primarily by removing unnecessary outer whitespace, section gaps, and tall padding — NOT by reducing font sizes or interactive control touch targets below WCAG AA accessibility guidelines.
- **Visual Balance**: Maintain distinct section boundaries, semantic borders, and clear typographic hierarchy so dense interfaces remain easily scannable and comfortable to navigate.

### Search / Filter Bar Standard

For Admin pages containing search inputs and filter controls:

- **Compact Outer Container**: Keep the top and bottom padding of the overall search/filter bar container compact (e.g. `px-3.5 py-2.5`).
- **Comfortable Internal Controls**: Individual filter buttons, dropdown toggles, select inputs, and action buttons inside the row must retain comfortable height and internal breathing room (standard `h-9` height with clear padding) to avoid a cramped appearance.
- **Search Input Size Protection**: Never reduce the height or internal padding of the search input component (`UiSearchInput`) itself.
- **Horizontal Organization**: Arrange search inputs, boolean toggles, popover filters, ordering dropdowns, and view switchers on a single cleanly aligned horizontal flex row.

```text
Outer filter container
  → compact (e.g. px-3.5 py-2.5)

Individual filter controls & search field
  → comfortable & readable (e.g. h-9 height, full input padding)
```

#### Admin Boolean Filter Controls

Boolean filters inside Admin list/grid filter bars use interactive `<button type="button">` toggle pills rather than native `<select>` dropdowns, segmented controls, or bare checkboxes (canonical reference: `/pages/admin/product-images/index.vue`, also used by `/pages/admin/products/index.vue`, `/pages/admin/categories/index.vue`, and `/pages/admin/blog/tags/index.vue`):

- **Label & Interaction**: Display a single descriptive uppercase label with select/unselect interaction only (no `All`, `Yes`, or `No` options, dropdowns, or segmented controls).
- **Toggle Button Styling**:
  - Base classes: `h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer select-none`
  - Selected / Active state: `bg-primary/10 border-primary text-primary font-extrabold shadow-2xs`
  - Unselected / Inactive state: `bg-background border-input text-muted-foreground hover:text-foreground hover:bg-muted/50`
  - Leading status dot: `<span class="w-1.5 h-1.5 rounded-full transition-colors" :class="isActive ? 'bg-primary' : 'bg-muted-foreground/40'"></span>`
- **Accessibility**: Always provide `type="button"`, `:aria-pressed="isActive"`, and a descriptive `title`.
- **State & Query Serialization**: Default unselected (`false`, parameter omitted from URL query and API request); clicking toggles the boolean state (`true` serializes `?param=true` and `param=true` in the API request; `false` omits the parameter).
- **Reset & Pagination**: Changing a boolean filter resets `currentPage` to `1` in list mode (or refreshes infinite pagination in grid mode), preserves active filters across page navigation, and resets to unselected (`false`) in `clearAllFilters`.

---

## 42. Admin Categories Tree Sibling-Level Accordion Expansion Standard

The Admin Categories Tree view must use **sibling-level accordion behavior**, not global single-node expansion.

### Canonical Rule
> At each hierarchy level, only one sibling branch may be expanded at a time. Expanding a category collapses other expanded siblings with the same immediate parent, while all ancestors of the selected category remain expanded.

### Hierarchy & Behavior Definitions
1. **Siblings**:
   - Categories with the same immediate parent are siblings.
   - Root categories are treated as siblings under the root level.
2. **Expansion**:
   - Expanding a category collapses only other expanded siblings with the same immediate parent.
   - The selected category becomes expanded.
   - All ancestors of the selected category remain expanded.
3. **Nested Navigation**:
   - A child can be expanded while its parent remains expanded.
   - A grandchild can be expanded while both its parent and grandparent remain expanded.
   - Never collapse an ancestor simply because a descendant is expanded.
4. **Lazy Loading**:
   - Expanding a category continues to use the existing lazy child-loading mechanism (`categoryService.getCategoryChildrenBatch([node.id])`).
   - Load children only when necessary.
   - Do not introduce additional API requests because of the expansion rule.
5. **State Management**:
   - Use the existing centralized tree/category expansion state (`expandedCategoryIds`, `setNodeExpanded`, `isNodeExpanded`).
   - Do not create a second independent expansion-state system.
   - Expansion state must be hierarchical rather than globally exclusive.
6. **Menu Tree**:
   - The same hierarchical expansion principle applies to Menu Tree views.
   - Existing menu filtering behavior (`is_menu=true`) remains unchanged.

### Examples

**Root Level**:
```text
Gaming Component ▼
PC Component ▶
Gadget ▶
```
*Expanding `PC Component` collapses `Gaming Component` because they are root-level siblings.*

**Nested Level**:
```text
Gaming Component ▼
├── Laptop ▼
│   ├── Gaming Laptop
│   └── Work Laptop
├── Desktop PC Component ▶
└── Sound System ▶
```
*Expanding `Laptop` must NOT collapse `Gaming Component`.*

**Deeper Level**:
```text
Gaming Component ▼
└── Laptop ▼
    └── Gaming Laptop ▼
        ├── Gaming Laptop Accessories
        └── Gaming Laptop Parts
```
*Expanding `Gaming Laptop` must keep both `Laptop` and `Gaming Component` expanded.*

---

## 43. Admin List Page-Size Selector Standard ("Show: X / page")

All Admin list pages displaying tabular data with numbered pagination (including Products, Categories, Brands, Users, Roles, and future Admin modules) must provide a standard **Show / page-size selector** in the list filter controls.

### Design Principles & Visual Hierarchy

- **Contextual Placement**: Position the page-size selector inside the compact search/filter container on the right side, separated from preceding search or filter elements by a vertical hairline delimiter (`border-l border-border pl-2.5`).
- **Compact & Single-Line**: Keep the label and select element strictly on a single horizontal row, aligned with adjacent filter buttons and search fields (`h-9` height).
- **Responsive Labeling**: Use `<span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>` so that on narrow mobile viewports (`< 640px`) the label is hidden to prevent horizontal wrapping while the dropdown remains accessible.
- **Design Tokens**: Style the selector with semantic tokens:
  ```html
  <select 
    v-model="itemsPerPage"
    class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
  >
    <option :value="5">5 / page</option>
    <option :value="10">10 / page</option>
    <option :value="25">25 / page</option>
    <option :value="50">50 / page</option>
    <option :value="100">100 / page</option>
    <option :value="1000">1000 / page</option>
  </select>
  ```

### Standard Option Values

- **Allowed Options**: `5 / page`, `10 / page`, `25 / page`, `50 / page`, `100 / page`, and `1000 / page` (numeric values: `5`, `10`, `25`, `50`, `100`, `1000`).
- **Default Page Size**: `10`.
- Do not invent custom or non-standard page-size options.

### View-Mode Behavior (List vs. Grid)

- **List / Table View**: Display the page-size selector when List/Table view is active (`v-if="viewMode === 'list'"`). The user navigates discrete pages using `<UiPagination />`.
- **Grid View**: Hide the page-size selector when Grid view is active (`v-if="viewMode === 'list'"`), because Grid view uses continuous infinite scrolling via `useInfinitePagination` and `<UiInfiniteScroll />`.

### Integration with Filters & Pagination

- **Page Reset**: Changing the page size must immediately reset the active page number to 1 (`currentPage.value = 1`) so users do not land on an out-of-bounds page.
- **`<UiPagination />` Summary**: The active `itemsPerPage` value must be bound to `<UiPagination :items-per-page="itemsPerPage" ... />` to ensure the `Showing 1–10 of 1,572` summary range accurately reflects the selected page size.
- **URL Synchronization**: Persist the selection in the URL query (`?pageSize=25`) when non-default, and remove it when switching views or reverting to the default (10).


---

## 44. Storefront Inline Editing Pattern

The storefront must remain a customer-facing, high-performance experience. Even for authorized administrative users, the system must avoid disruptive administrative elements such as large banner warnings, prominent "Admin Workspace" panels, or intrusive action buttons. Instead, when administrative users need to manage catalog or content resources, they must do so contextually using **Storefront Inline Editing**.

### Core Philosophy

Storefront Inline Editing aligns administrative controls directly with the content being viewed, keeping the layout completely clean for normal customers, and providing a subtle, context-aware editing interface for authorized personnel.

```text
Normal content view
     │
     └── subtle edit/pencil icon (visible only to authorized users)
              ↓
        Inline edit mode (replaces read-only element with field input or rich-text editor)
              ↓
        User modifies value in-place
              ↓
        Save on focus loss (blur) / Auto-save
              ↓
        Return to normal display (with reactive UI updates)
```

### Authorization Requirements

Inline editing features must be triple-gated using the centralized permission and auth registry (`useAdminPermissions`):

1. **Authentication**: User must be logged in.
2. **User Type**: User must be of type `Owner` or `Staff`.
3. **Specific Permission**: User must possess the exact action/edit permission (e.g., `product_api.change_product` for product editing, `category_api.change_category` for categories).

Any visitor who does not satisfy all three gates must see the exact customer-facing read-only view, with zero trace or indication of editing elements.

### UI & Presentation Standards

- **Subtle Triggers**: Place a small, compact edit icon (e.g., `<Edit2 class="w-3.5 h-3.5" />` or similar) beside the heading or content block.
- **Contextual Isolation**: When clicked, only the relevant field or text element enters edit mode. Surrounding content must remain in its standard read-only presentation.
- **Preserved Layout and Typographic Math**: The editor inputs or rich text areas must adapt to the page's existing layout and grid to prevent layout shift or container overflow.
- **Aesthetic Cleanliness**: Avoid highlight backgrounds, neon outlines, or decorative badges indicating that a field is editable. Let the small icon be the sole interactive indicator.

### Save Behavior

- **Save-on-Blur**: Commit the change to the backend automatically when the input or editor container loses focus (focus loss/blur event).
- **Change Detection**: Prior to dispatching any PATCH API request, perform a strict comparison (using HTML equivalency checks for rich text fields). If the content has not changed, return to the read-only view without making an API request.
- **Independent Field PATCH**: Only send the specifically modified field in the request payload. Do not submit the entire entity object.
- **No Page Refreshes**: Update the reactive state of the affected field locally to reflect the backend's response immediately, maintaining high perceived performance.





