import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: 0,
    deliveryFee: 0,
    freeDeliveryThreshold: 1500,
    total: 0,
  });
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [wishlistItems, setWishlistItems] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart({
        items: [],
        itemCount: 0,
        subtotal: 0,
        deliveryFee: 0,
        freeDeliveryThreshold: 1500,
        total: 0,
      });
      return;
    }
    try {
      const data = await api.get('/cart');
      setCart(data);
    } catch {
      // Ignore silent fetch errors on logout
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistIds(new Set());
      setWishlistItems([]);
      return;
    }
    try {
      const data = await api.get('/wishlist');
      setWishlistItems(data.items || []);
      setWishlistIds(new Set((data.items || []).map((w) => w.productId)));
    } catch {
      // ignore
    }
  }, [user]);

  const refreshNotificationsCount = useCallback(async () => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await api.get('/notifications');
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
    refreshNotificationsCount();
  }, [refreshCart, refreshWishlist, refreshNotificationsCount]);

  const addToCart = useCallback(
    async (productId, quantity = 1, customNote = '') => {
      if (!user) {
        showToast('Please sign in to add items to your cart.', 'info');
        openAuthModal('login');
        return false;
      }
      try {
        const data = await api.post('/cart', { productId, quantity, customNote: customNote || undefined });
        setCart(data);
        showToast('Added to your shopping cart.', 'success');
        return true;
      } catch (err) {
        showToast(err.message, 'error');
        return false;
      }
    },
    [user, openAuthModal, showToast]
  );

  const updateCartQuantity = useCallback(
    async (itemId, quantity) => {
      try {
        const data = await api.put(`/cart/${itemId}`, { quantity });
        setCart(data);
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [showToast]
  );

  const removeFromCart = useCallback(
    async (itemId) => {
      try {
        const data = await api.delete(`/cart/${itemId}`);
        setCart(data);
        showToast('Item removed from cart.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!user) {
        showToast('Please sign in to save items to your wishlist.', 'info');
        openAuthModal('login');
        return false;
      }
      try {
        const data = await api.post('/wishlist/toggle', { productId });
        await refreshWishlist();
        showToast(data.message, data.saved ? 'success' : 'info');
        return data.saved;
      } catch (err) {
        showToast(err.message, 'error');
        return false;
      }
    },
    [user, openAuthModal, refreshWishlist, showToast]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistIds,
        wishlistItems,
        wishlistCount: wishlistIds.size,
        unreadNotifications,
        refreshCart,
        refreshWishlist,
        refreshNotificationsCount,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
