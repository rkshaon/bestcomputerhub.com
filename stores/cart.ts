// File: /stores/cart.ts
import { defineStore } from 'pinia';
import type { Product, CartItem } from '@/types';
import { useCartService } from '@/composables/useCartService';
import { useProductService } from '@/composables/useProductService';
import { useToast } from '@/composables/useToast';
import { useAnalytics } from '@/composables/useAnalytics';
import { getProductAvailability } from '@/utils/productAvailability';
import { applyFreshAvailability, cartTotalPrice, hasUpcomingItems } from '@/utils/cartTotals';
import { useAuthStore } from '@/stores/auth';

const GUEST_CART_STORAGE_KEY = 'techcore_guest_cart';

// A guest cart keeps a saved copy of each product. It is refreshed from the
// backend at most this often, and never twice at the same time.
const GUEST_REFRESH_INTERVAL_MS = 60_000;
let lastGuestRefreshAt = 0;
let guestRefreshInFlight = false;

export const useCartStore = defineStore('cart', {
  state: () => {
    let initialItems: CartItem[] = [];
    if (typeof window !== 'undefined' || import.meta.client) {
      try {
        const authStore = useAuthStore();
        if (!authStore.isLoggedIn) {
          const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              initialItems = parsed.filter((item: any) =>
                item &&
                item.product &&
                item.product.id !== undefined &&
                typeof item.product.price === 'number' &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0
              );
            }
          }
        }
      } catch (err) {
        console.error('Failed to load guest cart from localStorage during initialization', err);
      }
    }

    return {
      items: initialItems,
      isLoading: false,
    };
  },
  getters: {
    totalItems: (state) => {
      const list = Array.isArray(state.items) ? state.items : [];
      return list.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
    },
    // Lines that can be ordered only: an upcoming product's price is never
    // part of a total (and so never revealed by one).
    totalPrice: (state) => cartTotalPrice(state.items),
    hasUpcomingItems: (state) => hasUpcomingItems(state.items),
  },
  actions: {
    _isLoggedIn() {
      const authStore = useAuthStore();
      return authStore.isLoggedIn;
    },

    /** Matches the cart item, product or line id used by cart callers. */
    _findItem(itemId: number | string): CartItem | undefined {
      const key = String(itemId);
      return this.items.find(i => String(i.id) === key || String(i.productId) === key || String(i.product?.id) === key);
    },

    /** Reports a quantity change as add_to_cart or remove_from_cart. */
    _trackQuantityChange(product: Product, delta: number) {
      const analytics = useAnalytics();
      if (delta > 0) analytics.trackAddToCart(product, delta);
      if (delta < 0) analytics.trackRemoveFromCart(product, -delta);
    },

    _loadGuestCart() {
      if (typeof window === 'undefined' && !import.meta.client) return;
      try {
        const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
        if (!raw) {
          this.items = [];
          return;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.items = parsed.filter((item: any) =>
            item &&
            item.product &&
            item.product.id !== undefined &&
            typeof item.product.price === 'number' &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
          );
        } else {
          this.items = [];
        }
      } catch (err) {
        console.error('Failed to parse guest cart from localStorage', err);
        this.items = [];
      }
    },

    _saveGuestCart() {
      if (typeof window === 'undefined' && !import.meta.client) return;
      try {
        localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(this.items));
      } catch (err) {
        console.error('Failed to save guest cart to localStorage', err);
      }
    },

    async fetchCart() {
      if (this._isLoggedIn()) {
        const cartService = useCartService();
        try {
          this.isLoading = true;
          const res = await cartService.getCartItems();
          this.items = Array.isArray(res) ? res : [];
        } catch (err) {
          useToast().toastError('Failed to load cart items.');
          this.items = [];
        } finally {
          this.isLoading = false;
        }
      } else {
        this._loadGuestCart();
        // Not awaited: the cart shows at once and corrects itself.
        void this.refreshGuestCartAvailability();
      }
    },

    // Replaces each guest-cart product's saved availability and price with the
    // backend's current answer, so a product that became upcoming (or changed
    // price) after it was added is not shown, or totalled, with its old data.
    // A product that cannot be loaded is left as it is.
    async refreshGuestCartAvailability(force = false) {
      if (this._isLoggedIn()) return;
      if (typeof window === 'undefined' && !import.meta.client) return;
      if (guestRefreshInFlight || !this.items.length) return;
      if (!force && Date.now() - lastGuestRefreshAt < GUEST_REFRESH_INTERVAL_MS) return;

      guestRefreshInFlight = true;
      lastGuestRefreshAt = Date.now();
      try {
        const productService = useProductService();
        const keyOf = (item: CartItem) => String(item.product?.id ?? item.productId ?? '');
        const ids = [...new Set(this.items.map(keyOf).filter(Boolean))];
        const results = await Promise.allSettled(ids.map(id => productService.getProductDetails(id)));

        const fresh = new Map<string, Product>();
        results.forEach((result, index) => {
          const id = ids[index];
          if (id && result.status === 'fulfilled' && result.value) fresh.set(id, result.value);
        });
        if (!fresh.size) return;

        this.items = this.items.map((item) => {
          const current = fresh.get(keyOf(item));
          return current ? { ...item, product: applyFreshAvailability(item.product, current) } : item;
        });
        this._saveGuestCart();
      } catch (err) {
        console.error('Failed to refresh guest cart availability', err);
      } finally {
        guestRefreshInFlight = false;
      }
    },

    async addToCart(product: Product, quantity = 1) {
      const availability = getProductAvailability(product);
      if (availability.buyDisabled) {
        useToast().toastError(
          availability.badge === 'Coming Soon'
            ? 'This product is not available for purchase yet.'
            : 'This product is currently out of stock.'
        );
        return;
      }
      const qty = Math.max(1, Math.floor(Number(quantity) || 1));
      if (this._isLoggedIn()) {
        const cartService = useCartService();
        try {
          this.isLoading = true;
          await cartService.addToCart(Number(product.id), qty);
          await this.fetchCart();
          useToast().toastSuccess('Item added to cart.');
          this._trackQuantityChange(product, qty);
        } catch (err) {
          useToast().toastError('Failed to add item to cart.');
        } finally {
          this.isLoading = false;
        }
      } else {
        this._loadGuestCart();
        const existingIndex = this.items.findIndex(i => String(i.product.id) === String(product.id) || String(i.productId) === String(product.id));
        if (existingIndex > -1 && this.items[existingIndex]) {
          this.items[existingIndex]!.quantity += qty;
        } else {
          this.items.push({ productId: String(product.id), product, quantity: qty });
        }
        this._saveGuestCart();
        useToast().toastSuccess('Item added to cart.');
        this._trackQuantityChange(product, qty);
      }
    },

    async removeFromCart(itemId: number | string) {
      if (this._isLoggedIn()) {
        const cartService = useCartService();
        const removed = this._findItem(itemId);
        try {
          this.isLoading = true;
          await cartService.removeFromCart(Number(itemId));
          await this.fetchCart();
          useToast().toastSuccess('Item removed from cart.');
          if (removed) this._trackQuantityChange(removed.product, -removed.quantity);
        } catch (err) {
          useToast().toastError('Failed to remove item from cart.');
        } finally {
          this.isLoading = false;
        }
      } else {
        this._loadGuestCart();
        const removed = this._findItem(itemId);
        this.items = this.items.filter(i => String(i.product.id) !== String(itemId) && String(i.productId) !== String(itemId));
        this._saveGuestCart();
        useToast().toastSuccess('Item removed from cart.');
        if (removed) this._trackQuantityChange(removed.product, -removed.quantity);
      }
    },

    async updateQuantity(itemId: number | string, quantity: number) {
      const qty = Math.max(1, Math.floor(Number(quantity) || 1));
      if (this._isLoggedIn()) {
        const cartService = useCartService();
        const existing = this._findItem(itemId);
        const previousQty = existing?.quantity ?? qty;
        try {
          this.isLoading = true;
          await cartService.updateCartItem(Number(itemId), qty);
          await this.fetchCart();
          if (existing) this._trackQuantityChange(existing.product, qty - previousQty);
        } catch (err) {
          useToast().toastError('Failed to update quantity.');
        } finally {
          this.isLoading = false;
        }
      } else {
        this._loadGuestCart();
        const item = this.items.find(i => String(i.product.id) === String(itemId) || String(i.productId) === String(itemId));
        if (item) {
          const delta = qty - item.quantity;
          item.quantity = qty;
          this._saveGuestCart();
          this._trackQuantityChange(item.product, delta);
        }
      }
    },

    clearCart() {
      this.items = [];
      if (!this._isLoggedIn()) {
        if (typeof window !== 'undefined' || import.meta.client) {
          try {
            localStorage.removeItem(GUEST_CART_STORAGE_KEY);
          } catch {}
        }
      }
    },

    clearAuthCart() {
      this.items = [];
    },

    async mergeGuestCartToBackend() {
      if (!this._isLoggedIn()) return;
      if (typeof window === 'undefined' && !import.meta.client) return;

      try {
        const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
        if (!raw) {
          await this.fetchCart();
          return;
        }

        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          localStorage.removeItem(GUEST_CART_STORAGE_KEY);
          await this.fetchCart();
          return;
        }

        const guestItems = parsed.filter((item: any) =>
          item &&
          item.product &&
          item.product.id !== undefined &&
          typeof item.product.price === 'number' &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
        );

        if (guestItems.length === 0) {
          localStorage.removeItem(GUEST_CART_STORAGE_KEY);
          return;
        }

        const cartService = useCartService();
        this.isLoading = true;

        let backendItems: CartItem[] = [];
        try {
          backendItems = await cartService.getCartItems();
        } catch (err) {
          console.error('Failed to fetch backend cart items during merge', err);
          this.isLoading = false;
          return;
        }

        let hasError = false;

        for (const guestItem of guestItems) {
          const productId = Number(guestItem.product.id || guestItem.productId);
          const guestQty = Number(guestItem.quantity);
          if (!productId || isNaN(productId) || guestQty <= 0) continue;

          const existingBackendItem = backendItems.find(
            bi => bi && bi.product && String(bi.product.id) === String(productId)
          );

          try {
            if (existingBackendItem && existingBackendItem.id !== undefined) {
              const newQty = Number(existingBackendItem.quantity || 0) + guestQty;
              await cartService.updateCartItem(Number(existingBackendItem.id), newQty);
              existingBackendItem.quantity = newQty;
            } else {
              await cartService.addToCart(productId, guestQty);
              backendItems.push({
                id: Date.now(),
                product: guestItem.product,
                quantity: guestQty
              });
            }
          } catch (itemErr) {
            console.error(`Failed to merge product ${productId} to backend cart`, itemErr);
            hasError = true;
          }
        }

        await this.fetchCart();

        if (!hasError) {
          localStorage.removeItem(GUEST_CART_STORAGE_KEY);
          useToast().toastSuccess('Guest cart successfully merged to your account.');
        } else {
          useToast().toastWarning('Some guest cart items could not be fully merged. Guest cart retained.');
        }
      } catch (err) {
        console.error('Error during guest cart merge', err);
        useToast().toastError('Failed to synchronize guest cart.');
      } finally {
        this.isLoading = false;
      }
    }
  },
});

