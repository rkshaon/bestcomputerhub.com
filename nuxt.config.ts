// File: /nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  srcDir: '.',
  telemetry: false,
  devtools: { enabled: false },
  devServer: {
    port: 3000,
    host: '0.0.0.0'
  },
  ignore: [
    'docs/**',
    'skills/**',
    'tests/**',
    '.aistudio/**',
    '.data/**'
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      titleTemplate: '%s | Best Computer Hub',
      title: 'Best Computer Hub | Gaming PC, Laptop & Computer Accessories in Bangladesh',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=5' },
        { name: 'description', content: 'Best Computer Hub is your trusted destination for gaming PCs, laptops, computer components, networking devices, accessories, and enterprise hardware in Bangladesh. Shop authentic products at competitive prices with reliable support.' },
        { name: 'brand', content: 'Best Computer Hub' },
        
        // Theme Colors
        { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#237BEA' },
        { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#090d16' },
        { name: 'theme-color', content: '#237BEA' },

        // Open Graph Metadata
        { property: 'og:site_name', content: 'Best Computer Hub' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'Best Computer Hub | Gaming PC, Laptop & Computer Accessories in Bangladesh' },
        { property: 'og:description', content: 'Best Computer Hub is your trusted destination for authentic computer hardware, gaming components, laptops, networking equipment, and accessories.' },
        { property: 'og:image', content: '/logo.png' },

        // Twitter Card Metadata
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Best Computer Hub' },
        { name: 'twitter:description', content: 'Gaming PCs, Laptops, Components & Accessories.' },
        { name: 'twitter:image', content: '/logo.png' }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon-48x48.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }
      ]
    }
  },
  modules: [
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    '@nuxtjs/sitemap'
  ],
  tailwindcss: {
    viewer: false
  },
  // Canonical origin for sitemap <loc> values and the sitemap viewer heading.
  // Override per deployment at runtime with NUXT_PUBLIC_SITE_URL and
  // NUXT_PUBLIC_SITE_NAME (no rebuild needed; empty values are ignored).
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || 'https://bestcomputerhub.com',
    name: 'Best Computer Hub',
    trailingSlash: true
  },
  sitemap: {
    xsl: false,
    // Allowlist only: page files are not auto-listed, so placeholder,
    // private and mock-data routes never leak into the sitemap.
    excludeAppSources: true,
    // Public, indexable static pages with real content.
    urls: [
      { loc: '/', priority: 1.0, changefreq: 'daily' },
      { loc: '/shop-now/', priority: 0.9, changefreq: 'daily' },
      { loc: '/blog/', priority: 0.7, changefreq: 'weekly' },
      { loc: '/blog/categories/', priority: 0.6, changefreq: 'weekly' },
      { loc: '/about-us/', priority: 0.5, changefreq: 'yearly' },
      { loc: '/privacy-policy/', priority: 0.3, changefreq: 'yearly' },
      { loc: '/return-refund-policy/', priority: 0.4, changefreq: 'yearly' },
      { loc: '/warranty-policy/', priority: 0.4, changefreq: 'yearly' },
      { loc: '/disclaimer/', priority: 0.3, changefreq: 'yearly' },
      { loc: '/digital-ecom-2021/', priority: 0.3, changefreq: 'yearly' },
      { loc: '/emi-information/', priority: 0.4, changefreq: 'yearly' },
      { loc: '/delivery-policy/', priority: 0.4, changefreq: 'yearly' }
    ],
    // Products, categories, brands and blog posts from the backend,
    // fetched at request time (see server/api/__sitemap__/urls.ts).
    sources: [
      ['/api/__sitemap__/urls', { timeout: 30000 }]
    ],
    // Rendered sitemap is cached server-side for 10 minutes, then
    // revalidated, so catalog changes appear without a rebuild.
    cacheMaxAgeSeconds: 600
  },
  css: [
    'assets/css/main.css'
  ],
  typescript: {
    strict: true
  },
  sourcemap: {
    client: false,
    server: false
  },
  vite: {
    server: {
      hmr: process.env.DISABLE_HMR !== 'true' && !process.env.CONTROL_PLANE_PORT,
      watch: (process.env.DISABLE_HMR === 'true' || Boolean(process.env.CONTROL_PLANE_PORT))
        ? null
        : {
            ignored: ['**/docs/**', '**/skills/**', '**/tests/**', '**/.aistudio/**', '**/.data/**']
          },
    },
    optimizeDeps: {
      include: [
        'clsx',
        'lucide-vue-next',
        'tailwind-merge',
        'vue-sonner'
      ]
    }
  },
  nitro: {
    preset: 'node-server',
    prerender: {
      failOnError: false
    }
  },
  runtimeConfig: {
    public: {
      appUrl: '',
      apiBase: '',
      // Google Tag Manager container ID (NUXT_PUBLIC_GTM_ID). Empty disables tracking.
      gtmId: ''
    }
  },
  compatibilityDate: '2025-11-01',
  routeRules: {
    '/products/**': { redirect: '/shop-now/' },
    '/account/**': { redirect: '/my-account/' },
    // Builders moved under /system-builder/<slug>/ (#214), then the feature was renamed to
    // Smart Builder (#232). Old and indexed links go straight to the final URL (no chain).
    '/pc-builder/**': { redirect: { to: '/smart-builder/pc-builder/', statusCode: 301 } },
    '/cc-builder/**': { redirect: { to: '/smart-builder/cc-builder/', statusCode: 301 } },
    // The bare section URL needs its own rule: the /** forward would drop its trailing slash.
    '/system-builder/': { redirect: { to: '/smart-builder/', statusCode: 301 } },
    '/system-builder/**': { redirect: { to: '/smart-builder/**', statusCode: 301 } },
    '/admin/system-builder/**': { redirect: { to: '/admin/smart-builder/**', statusCode: 301 } },
    // These two URLs used to be served by a frozen static stub instead of the CMS (#557).
    // The CMS pages themselves are published under different slugs, so the old,
    // previously sitemap-indexed URLs redirect there rather than 404.
    '/return-refund-after-sales-policy/': { redirect: { to: '/return-refund-policy/', statusCode: 301 } },
    '/digital-commerce-guidelines/': { redirect: { to: '/digital-ecom-2021/', statusCode: 301 } },
    // The homepage's admin-editable CMS content lives on its own page
    // (reserved slug, issue #641), which pages/[slug].vue would otherwise
    // also serve at this single-segment URL; redirect it to the homepage
    // it actually belongs to instead of serving the same content twice.
    '/home-content/': { redirect: { to: '/', statusCode: 301 } }
  }
})
