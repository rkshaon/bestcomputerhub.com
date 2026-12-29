// File: /composables/useAdminPermissions.ts
import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';

export interface AdminModuleConfig {
  key: string;
  route: string;
  name: string;
  iconKey?: string;
  viewPermission?: string | string[] | null;
  createPermission?: string | string[] | null;
  editPermission?: string | string[] | null;
  deletePermission?: string | string[] | null;
}

export const ADMIN_MODULES: Record<string, AdminModuleConfig> = {
  dashboard: {
    key: 'dashboard',
    route: '/admin',
    name: 'Dashboard',
    iconKey: 'LayoutDashboard',
    viewPermission: null
  },
  products: {
    key: 'products',
    route: '/admin/products',
    name: 'Products',
    iconKey: 'Package',
    viewPermission: ['store.view_product', 'view_product', 'products.view_product', 'product_api.add_product', 'product_api.view_product'],
    createPermission: ['store.add_product', 'add_product', 'products.add_product', 'product_api.add_product'],
    editPermission: ['store.change_product', 'change_product', 'products.change_product', 'product_api.change_product'],
    deletePermission: ['store.delete_product', 'delete_product', 'products.delete_product', 'product_api.delete_product']
  },
  priceInsights: {
    key: 'priceInsights',
    route: '/admin/price-insights',
    name: 'Price Insights',
    iconKey: 'Coins',
    viewPermission: ['price_watch_api.view_competitorproductlink', 'view_competitorproductlink'],
    createPermission: ['price_watch_api.add_competitorproductlink', 'add_competitorproductlink'],
    editPermission: ['price_watch_api.change_competitorproductlink', 'change_competitorproductlink'],
    deletePermission: ['price_watch_api.delete_competitorproductlink', 'delete_competitorproductlink']
  },
  campaigns: {
    key: 'campaigns',
    route: '/admin/campaigns',
    name: 'Campaigns',
    iconKey: 'Megaphone',
    viewPermission: ['campaign_api.view_campaign', 'view_campaign'],
    createPermission: ['campaign_api.add_campaign', 'add_campaign'],
    editPermission: ['campaign_api.change_campaign', 'change_campaign'],
    deletePermission: ['campaign_api.delete_campaign', 'delete_campaign']
  },
  competitors: {
    key: 'competitors',
    route: '/admin/competitors',
    name: 'Competitors',
    iconKey: 'Tag',
    viewPermission: ['price_watch_api.view_competitor', 'view_competitor'],
    createPermission: ['price_watch_api.add_competitor', 'add_competitor'],
    editPermission: ['price_watch_api.change_competitor', 'change_competitor'],
    deletePermission: ['price_watch_api.delete_competitor', 'delete_competitor']
  },
  productImages: {
    key: 'productImages',
    route: '/admin/product-images',
    name: 'Product Images',
    iconKey: 'ImageIcon',
    viewPermission: ['product_api.view_productimage', 'view_productimage', 'product_api.change_productimage']
  },
  categories: {
    key: 'categories',
    route: '/admin/categories',
    name: 'Categories',
    iconKey: 'Layers',
    viewPermission: ['store.view_category', 'view_category', 'categories.view_category', 'category_api.view_category'],
    createPermission: ['store.add_category', 'add_category', 'categories.add_category', 'category_api.add_category'],
    editPermission: ['store.change_category', 'change_category', 'categories.change_category', 'category_api.change_category'],
    deletePermission: ['store.delete_category', 'delete_category', 'categories.delete_category', 'category_api.delete_category']
  },
  brands: {
    key: 'brands',
    route: '/admin/brands',
    name: 'Brands',
    iconKey: 'Tag',
    viewPermission: ['store.view_brand', 'view_brand', 'brands.view_brand'],
    createPermission: ['store.add_brand', 'add_brand', 'brands.add_brand'],
    editPermission: ['store.change_brand', 'change_brand', 'brands.change_brand'],
    deletePermission: ['store.delete_brand', 'delete_brand', 'brands.delete_brand']
  },
  attributes: {
    key: 'attributes',
    route: '/admin/attributes',
    name: 'Attributes',
    iconKey: 'SlidersHorizontal',
    viewPermission: 'product_api.view_attribute',
    createPermission: 'product_api.add_attribute',
    editPermission: 'product_api.change_attribute',
    deletePermission: 'product_api.delete_attribute'
  },
  reviews: {
    key: 'reviews',
    route: '/admin/reviews',
    name: 'Reviews',
    iconKey: 'MessageSquareText',
    viewPermission: 'review_api.view_review'
  },
  productQuestions: {
    key: 'productQuestions',
    route: '/admin/product-questions',
    name: 'Product Questions',
    iconKey: 'MessageCircleQuestion',
    viewPermission: 'product_question_api.view_productquestion',
    createPermission: 'product_question_api.add_productquestion',
    editPermission: 'product_question_api.change_productquestion',
    deletePermission: 'product_question_api.delete_productquestion'
  },
  banners: {
    key: 'banners',
    route: '/admin/banners',
    name: 'Banners',
    iconKey: 'ImagePlus',
    viewPermission: ['banner_api.view_banner', 'view_banner', 'banners.view_banner', 'banner.view_banner'],
    createPermission: ['banner_api.add_banner', 'add_banner', 'banners.add_banner', 'banner.add_banner'],
    editPermission: ['banner_api.change_banner', 'change_banner', 'banners.change_banner', 'banner.change_banner'],
    deletePermission: ['banner_api.delete_banner', 'delete_banner', 'banners.delete_banner', 'banner.delete_banner']
  },
  shippingZones: {
    key: 'shippingZones',
    route: '/admin/shipping/zones',
    name: 'Shipping Zones',
    iconKey: 'Globe',
    viewPermission: ['shipping.view_shippingzone', 'shipping_api.view_shippingzone', 'view_shippingzone'],
    createPermission: ['shipping.add_shippingzone', 'shipping_api.add_shippingzone', 'add_shippingzone'],
    editPermission: ['shipping.change_shippingzone', 'shipping_api.change_shippingzone', 'change_shippingzone'],
    deletePermission: ['shipping.delete_shippingzone', 'shipping_api.delete_shippingzone', 'delete_shippingzone']
  },
  shippingRates: {
    key: 'shippingRates',
    route: '/admin/shipping/rates',
    name: 'Shipping Rates',
    iconKey: 'Coins',
    viewPermission: ['shipping.view_shippingrate', 'shipping_api.view_shippingrate', 'view_shippingrate'],
    createPermission: ['shipping.add_shippingrate', 'shipping_api.add_shippingrate', 'add_shippingrate'],
    editPermission: ['shipping.change_shippingrate', 'shipping_api.change_shippingrate', 'change_shippingrate'],
    deletePermission: ['shipping.delete_shippingrate', 'shipping_api.delete_shippingrate', 'delete_shippingrate']
  },
  blogTags: {
    key: 'blogTags',
    route: '/admin/blog/tags',
    name: 'Blog Tags',
    iconKey: 'Tag',
    viewPermission: 'blog_api.view_blogtag',
    createPermission: 'blog_api.add_blogtag',
    editPermission: 'blog_api.change_blogtag',
    deletePermission: 'blog_api.delete_blogtag'
  },
  blogPosts: {
    key: 'blogPosts',
    route: '/admin/blog/posts',
    name: 'Blog Posts',
    iconKey: 'FileText',
    viewPermission: 'blog_api.view_blogpost',
    editPermission: 'blog_api.change_blogpost'
  },
  inventory: {
    key: 'inventory',
    route: '/admin/inventory',
    name: 'Inventory',
    iconKey: 'Boxes',
    viewPermission: ['store.view_product', 'view_product', 'inventory.view_inventory'],
    editPermission: ['store.change_product', 'change_product', 'inventory.change_inventory']
  },
  accountingSuppliers: {
    key: 'accountingSuppliers',
    route: '/admin/accounting/suppliers',
    name: 'Suppliers',
    iconKey: 'Building2',
    viewPermission: ['supplier_api.view_supplier', 'view_supplier'],
    createPermission: ['supplier_api.add_supplier', 'add_supplier'],
    editPermission: ['supplier_api.change_supplier', 'change_supplier'],
    deletePermission: ['supplier_api.delete_supplier', 'delete_supplier']
  },
  accountingPurchases: {
    key: 'accountingPurchases',
    route: '/admin/accounting/purchases',
    name: 'Purchases',
    iconKey: 'ShoppingBag',
    viewPermission: ['purchase_api.view_purchase', 'view_purchase'],
    createPermission: ['purchase_api.add_purchase', 'add_purchase'],
    editPermission: ['purchase_api.change_purchase', 'change_purchase'],
    deletePermission: ['purchase_api.delete_purchase', 'delete_purchase']
  },
  accountingChartOfAccounts: {
    key: 'accountingChartOfAccounts',
    route: '/admin/accounting/chart-of-accounts',
    name: 'Chart of Accounts',
    iconKey: 'BookOpenCheck',
    viewPermission: ['account_api.view_chartofaccount', 'view_chartofaccount'],
    createPermission: ['account_api.add_chartofaccount', 'add_chartofaccount'],
    editPermission: ['account_api.change_chartofaccount', 'change_chartofaccount'],
    deletePermission: ['account_api.delete_chartofaccount', 'delete_chartofaccount']
  },
  accountingTransactions: {
    key: 'accountingTransactions',
    route: '/admin/accounting/transactions',
    name: 'Transactions',
    iconKey: 'ArrowRightLeft',
    viewPermission: ['transaction_api.view_accountingtransaction', 'view_accountingtransaction'],
    createPermission: ['transaction_api.add_accountingtransaction', 'add_accountingtransaction'],
    editPermission: ['transaction_api.change_accountingtransaction', 'change_accountingtransaction'],
    deletePermission: ['transaction_api.delete_accountingtransaction', 'delete_accountingtransaction']
  },
  systemBuilders: {
    key: 'systemBuilders',
    route: '/admin/smart-builder/builders',
    name: 'Builders',
    iconKey: 'Cpu',
    viewPermission: 'system_builder_api.view_builder',
    createPermission: 'system_builder_api.add_builder',
    editPermission: 'system_builder_api.change_builder',
    deletePermission: 'system_builder_api.delete_builder'
  },
  systemBuilderStepGroups: {
    key: 'systemBuilderStepGroups',
    route: '/admin/smart-builder/step-groups',
    name: 'Step Groups',
    iconKey: 'LayoutList',
    viewPermission: 'system_builder_api.view_builderstepgroup',
    createPermission: 'system_builder_api.add_builderstepgroup',
    editPermission: 'system_builder_api.change_builderstepgroup',
    deletePermission: 'system_builder_api.delete_builderstepgroup'
  },
  systemBuilderSteps: {
    key: 'systemBuilderSteps',
    route: '/admin/smart-builder/steps',
    name: 'Builder Steps',
    iconKey: 'Layers',
    viewPermission: 'system_builder_api.view_builderstep',
    createPermission: 'system_builder_api.add_builderstep',
    editPermission: 'system_builder_api.change_builderstep',
    deletePermission: 'system_builder_api.delete_builderstep'
  },
  systemBuilderStepCategories: {
    key: 'systemBuilderStepCategories',
    route: '/admin/smart-builder/step-categories',
    name: 'Step Categories',
    iconKey: 'FolderTree',
    viewPermission: 'system_builder_api.view_builderstepcategory',
    createPermission: 'system_builder_api.add_builderstepcategory',
    editPermission: 'system_builder_api.change_builderstepcategory',
    deletePermission: 'system_builder_api.delete_builderstepcategory'
  },
  orders: {
    key: 'orders',
    route: '/admin/orders',
    name: 'Orders',
    iconKey: 'ShoppingCart',
    viewPermission: ['sale_api.view_sale', 'store.view_order', 'view_order', 'orders.view_order'],
    createPermission: ['store.add_order', 'add_order', 'orders.add_order'],
    editPermission: ['sale_api.change_sale', 'store.change_order', 'change_order', 'orders.change_order'],
    deletePermission: ['store.delete_order', 'delete_order', 'orders.delete_order']
  },
  orderNotifications: {
    key: 'orderNotifications',
    route: '/admin/order-notifications',
    name: 'Order Notifications',
    iconKey: 'Mail',
    viewPermission: 'email_api.view_ordernotificationrecipient',
    createPermission: 'email_api.add_ordernotificationrecipient',
    editPermission: 'email_api.change_ordernotificationrecipient',
    deletePermission: 'email_api.delete_ordernotificationrecipient'
  },
  // Before `sms`: findModule() prefix-matches `/admin/sms` otherwise.
  smsCampaigns: {
    key: 'smsCampaigns',
    route: '/admin/sms/campaigns',
    name: 'SMS Campaigns',
    iconKey: 'Smartphone',
    viewPermission: 'sms_api.view_smscampaign',
    createPermission: 'sms_api.add_smscampaign',
    editPermission: 'sms_api.change_smscampaign'
  },
  smsTemplates: {
    key: 'smsTemplates',
    route: '/admin/sms/templates',
    name: 'SMS Templates',
    iconKey: 'Smartphone',
    viewPermission: 'sms_api.view_smstemplate',
    createPermission: 'sms_api.add_smstemplate',
    editPermission: 'sms_api.change_smstemplate',
    deletePermission: 'sms_api.delete_smstemplate'
  },
  smsContactLists: {
    key: 'smsContactLists',
    route: '/admin/sms/lists',
    name: 'SMS Lists',
    iconKey: 'Smartphone',
    viewPermission: 'sms_api.view_smscontactlist',
    createPermission: 'sms_api.add_smscontactlist',
    editPermission: 'sms_api.change_smscontactlist',
    deletePermission: 'sms_api.delete_smscontactlist'
  },
  smsDoNotMessage: {
    key: 'smsDoNotMessage',
    route: '/admin/sms/do-not-message',
    name: 'SMS Do Not Message',
    iconKey: 'Smartphone',
    viewPermission: 'sms_api.view_smsdonotmessage',
    createPermission: 'sms_api.add_smsdonotmessage',
    deletePermission: 'sms_api.delete_smsdonotmessage'
  },
  sms: {
    key: 'sms',
    route: '/admin/sms',
    name: 'SMS',
    iconKey: 'Smartphone',
    viewPermission: 'sms_api.view_smslog',
    createPermission: 'sms_api.send_test_sms',
    editPermission: 'sms_api.check_sms_delivery'
  },
  // Before `email`: findModule() prefix-matches `/admin/email` otherwise.
  emailCampaigns: {
    key: 'emailCampaigns',
    route: '/admin/email/campaigns',
    name: 'Email Campaigns',
    iconKey: 'Mails',
    viewPermission: 'email_api.view_emailcampaign',
    createPermission: 'email_api.add_emailcampaign',
    editPermission: 'email_api.change_emailcampaign'
  },
  emailTemplates: {
    key: 'emailTemplates',
    route: '/admin/email/templates',
    name: 'Email Templates',
    iconKey: 'Mails',
    viewPermission: 'email_api.view_emailtemplate',
    createPermission: 'email_api.add_emailtemplate',
    editPermission: 'email_api.change_emailtemplate',
    deletePermission: 'email_api.delete_emailtemplate'
  },
  emailContactLists: {
    key: 'emailContactLists',
    route: '/admin/email/lists',
    name: 'Email Lists',
    iconKey: 'Mails',
    viewPermission: 'email_api.view_emailcontactlist',
    createPermission: 'email_api.add_emailcontactlist',
    editPermission: 'email_api.change_emailcontactlist',
    deletePermission: 'email_api.delete_emailcontactlist'
  },
  emailDoNotMessage: {
    key: 'emailDoNotMessage',
    route: '/admin/email/do-not-message',
    name: 'Email Do Not Message',
    iconKey: 'Mails',
    viewPermission: 'email_api.view_emaildonotmessage',
    createPermission: 'email_api.add_emaildonotmessage',
    deletePermission: 'email_api.delete_emaildonotmessage'
  },
  email: {
    key: 'email',
    route: '/admin/email',
    name: 'Email',
    iconKey: 'Mails',
    viewPermission: 'email_api.view_emaillog',
    createPermission: 'email_api.send_test_email'
  },
  customers: {
    key: 'customers',
    route: '/admin/customers',
    name: 'Customers',
    iconKey: 'Users',
    viewPermission: ['store.view_customer', 'view_customer', 'customers.view_customer', 'user_api.view_customer', 'customer_api.view_customerprofile']
  },
  users: {
    key: 'users',
    route: '/admin/users',
    name: 'Users & Staff',
    iconKey: 'ShieldCheck',
    viewPermission: ['user_api.view_user', 'view_user', 'auth.view_user'],
    createPermission: ['user_api.add_user', 'add_user', 'auth.add_user'],
    editPermission: ['user_api.change_user', 'change_user', 'auth.change_user'],
    deletePermission: ['user_api.delete_user', 'delete_user', 'auth.delete_user']
  },
  staff: {
    key: 'staff',
    route: '/admin/staff',
    name: 'Staff Management',
    iconKey: 'ShieldCheck',
    viewPermission: ['user_api.view_user', 'view_user', 'auth.view_user']
  },
  roles: {
    key: 'roles',
    route: '/admin/roles',
    name: 'Roles',
    iconKey: 'ShieldAlert',
    viewPermission: ['auth.view_group', 'view_group'],
    createPermission: ['auth.add_group', 'add_group'],
    editPermission: ['auth.change_group', 'change_group'],
    deletePermission: ['auth.delete_group', 'delete_group']
  },
  analytics: {
    key: 'analytics',
    route: '/admin/analytics',
    name: 'Analytics',
    iconKey: 'BarChart3',
    viewPermission: ['analytics.view_analytics', 'view_analytics']
  },
  profile: {
    key: 'profile',
    route: '/admin/profile',
    name: 'Profile',
    iconKey: 'UserIcon',
    viewPermission: null
  },
  security: {
    key: 'security',
    route: '/admin/security',
    name: 'Security',
    iconKey: 'ShieldAlert',
    viewPermission: ['admin.view_logentry', 'view_logentry', 'security.view_security']
  },
  'content-security': {
    key: 'content-security',
    route: '/admin/content-security',
    name: 'Content Security',
    iconKey: 'ShieldAlert',
    viewPermission: null
  },
  'request-logs': {
    key: 'request-logs',
    route: '/admin/request-logs',
    name: 'Request Logs',
    iconKey: 'Terminal',
    viewPermission: ['admin.view_logentry', 'view_logentry', 'security.view_security', 'request_log.view_requestlog', 'view_requestlog']
  },
  notifications: {
    key: 'notifications',
    route: '/admin/notifications',
    name: 'Notifications',
    iconKey: 'Bell',
    viewPermission: ['notifications.view_notification', 'view_notification']
  },
  seo: {
    key: 'seo',
    route: '/admin/seo',
    name: 'SEO & Sitemap',
    iconKey: 'Globe',
    viewPermission: ['seo.view_seo', 'view_seo']
  },
  // Before `settings`: findModule() prefix-matches `/admin/settings` otherwise.
  companySettings: {
    key: 'companySettings',
    route: '/admin/settings/company',
    name: 'Company Settings',
    iconKey: 'Building2',
    viewPermission: 'meta_api.manage_company_settings',
    editPermission: 'meta_api.manage_company_settings'
  },
  settings: {
    key: 'settings',
    route: '/admin/settings',
    name: 'Settings',
    iconKey: 'Settings',
    viewPermission: ['settings.view_setting', 'view_setting', 'settings.change_setting']
  },
  cmsPages: {
    key: 'cmsPages',
    route: '/admin/cms/pages',
    name: 'CMS Pages',
    iconKey: 'FileCode',
    viewPermission: ['cms.view_cmspage', 'cms_api.view_cmspage', 'view_cmspage'],
    createPermission: ['cms.add_cmspage', 'cms_api.add_cmspage', 'add_cmspage'],
    editPermission: ['cms.change_cmspage', 'cms_api.change_cmspage', 'change_cmspage'],
    deletePermission: ['cms.delete_cmspage', 'cms_api.delete_cmspage', 'delete_cmspage']
  },
  cmsSections: {
    key: 'cmsSections',
    route: '/admin/cms/sections',
    name: 'Global Sections',
    iconKey: 'Layers',
    viewPermission: ['cms.view_cmsglobalsection', 'cms_api.view_cmsglobalsection', 'view_cmsglobalsection'],
    createPermission: ['cms.add_cmsglobalsection', 'cms_api.add_cmsglobalsection', 'add_cmsglobalsection'],
    editPermission: ['cms.change_cmsglobalsection', 'cms_api.change_cmsglobalsection', 'change_cmsglobalsection'],
    deletePermission: ['cms.delete_cmsglobalsection', 'cms_api.delete_cmsglobalsection', 'delete_cmsglobalsection']
  },
  cmsMedia: {
    key: 'cmsMedia',
    route: '/admin/cms/media',
    name: 'CMS Media',
    iconKey: 'ImageIcon',
    viewPermission: ['cms.view_cmsmedia', 'cms_api.view_cmsmedia', 'view_cmsmedia'],
    createPermission: ['cms.add_cmsmedia', 'cms_api.add_cmsmedia', 'add_cmsmedia'],
    editPermission: ['cms.change_cmsmedia', 'cms_api.change_cmsmedia', 'change_cmsmedia'],
    deletePermission: ['cms.delete_cmsmedia', 'cms_api.delete_cmsmedia', 'delete_cmsmedia']
  },
  cmsNavigation: {
    key: 'cmsNavigation',
    route: '/admin/cms/navigation',
    name: 'Navigation Menus',
    iconKey: 'Menu',
    viewPermission: ['cms.manage_cms_navigation', 'cms_api.manage_cms_navigation', 'manage_cms_navigation'],
    createPermission: ['cms.manage_cms_navigation', 'cms_api.manage_cms_navigation', 'manage_cms_navigation'],
    editPermission: ['cms.manage_cms_navigation', 'cms_api.manage_cms_navigation', 'manage_cms_navigation'],
    deletePermission: ['cms.manage_cms_navigation', 'cms_api.manage_cms_navigation', 'manage_cms_navigation']
  },
  cmsRedirects: {
    key: 'cmsRedirects',
    route: '/admin/cms/redirects',
    name: 'Redirects',
    iconKey: 'Globe',
    viewPermission: ['cms.view_cmsredirect', 'cms_api.view_cmsredirect', 'view_cmsredirect'],
    createPermission: ['cms.add_cmsredirect', 'cms_api.add_cmsredirect', 'add_cmsredirect'],
    editPermission: ['cms.change_cmsredirect', 'cms_api.change_cmsredirect', 'change_cmsredirect'],
    deletePermission: ['cms.delete_cmsredirect', 'cms_api.delete_cmsredirect', 'delete_cmsredirect']
  }
};

export const useAdminPermissions = () => {
  const authStore = useAuthStore();

  const isSuperadmin = computed(() => {
    const u = authStore.user;
    if (!u) return false;
    const roleUpper = (u.role || '').toString().trim().toUpperCase();
    return !!(u.is_superadmin || u.is_superuser || roleUpper === 'OWNER');
  });

  const userPermissionsSet = computed<Set<string>>(() => {
    const u = authStore.user;
    const set = new Set<string>();
    if (!u || !Array.isArray(u.permissions)) return set;

    for (const item of u.permissions) {
      if (typeof item === 'string') {
        set.add(item);
        const parts = item.split('.');
        if (parts.length > 1 && parts[1]) {
          set.add(parts[1]);
        }
      } else if (item && typeof item === 'object') {
        if (item.codename) {
          set.add(item.codename);
          const parts = item.codename.split('.');
          if (parts.length > 1 && parts[1]) {
            set.add(parts[1]);
          }
        }
        if (item.name) {
          set.add(item.name);
        }
      }
    }
    return set;
  });

  const hasPermission = (permission: string | string[] | null | undefined): boolean => {
    if (!permission) return true;
    if (!authStore.isLoggedIn || !authStore.user) return false;
    if (isSuperadmin.value) return true;

    const reqs = Array.isArray(permission) ? permission : [permission];
    const set = userPermissionsSet.value;

    return reqs.some(req => {
      if (set.has(req)) return true;
      const parts = req.split('.');
      if (parts.length > 1 && parts[1] && set.has(parts[1])) {
        return true;
      }
      return false;
    });
  };

  const hasAnyPermission = (permissions: (string | string[])[]): boolean => {
    if (isSuperadmin.value) return true;
    return permissions.some(p => hasPermission(p));
  };

  const hasAllPermissions = (permissions: (string | string[])[]): boolean => {
    if (isSuperadmin.value) return true;
    return permissions.every(p => hasPermission(p));
  };

  const findModule = (keyOrRoute: string): AdminModuleConfig | undefined => {
    if (ADMIN_MODULES[keyOrRoute]) return ADMIN_MODULES[keyOrRoute];
    const norm = keyOrRoute.replace(/\/$/, '');
    const exact = Object.values(ADMIN_MODULES).find(m => m.route === norm || m.route === keyOrRoute);
    if (exact) return exact;
    return Object.values(ADMIN_MODULES).find(m => m.route !== '/admin' && (norm.startsWith(m.route + '/') || norm.startsWith(m.route)));
  };

  const canViewModule = (keyOrRoute: string): boolean => {
    const mod = findModule(keyOrRoute);
    if (!mod) return true;
    return hasPermission(mod.viewPermission);
  };

  const canCreateInModule = (keyOrRoute: string): boolean => {
    const mod = findModule(keyOrRoute);
    if (!mod) return false;
    return hasPermission(mod.createPermission);
  };

  const canEditInModule = (keyOrRoute: string): boolean => {
    const mod = findModule(keyOrRoute);
    if (!mod) return false;
    return hasPermission(mod.editPermission);
  };

  const canDeleteInModule = (keyOrRoute: string): boolean => {
    const mod = findModule(keyOrRoute);
    if (!mod) return false;
    return hasPermission(mod.deletePermission);
  };

  return {
    isSuperadmin,
    userPermissions: computed(() => Array.from(userPermissionsSet.value)),
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canViewModule,
    canCreateInModule,
    canEditInModule,
    canDeleteInModule,
    ADMIN_MODULES
  };
};
