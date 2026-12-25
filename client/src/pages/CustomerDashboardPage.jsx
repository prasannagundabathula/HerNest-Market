import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  CreditCard,
  Heart,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Modal from '../components/common/Modal';
import { EmptyState, LoadingSpinner } from '../components/common/StateViews';
import { formatDate, formatDateTime, formatINR, ORDER_STATUS_META } from '../utils/format';

const TRACK_STEPS = ['PENDING', 'ACCEPTED', 'PROCESSING', 'READY', 'SHIPPED', 'DELIVERED'];

export default function CustomerDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const { user, setUser } = useAuth();
  const {
    cart,
    wishlistItems,
    refreshCart,
    refreshWishlist,
    refreshNotificationsCount,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
  } = useCart();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Checkout state
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Address modal
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: user?.fullName || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    area: '',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pinCode: '',
    isDefault: true,
  });

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    preferredCity: user?.customerProfile?.preferredCity || '',
    preferredArea: user?.customerProfile?.preferredArea || '',
    deliveryNotes: user?.customerProfile?.deliveryNotes || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [ordRes, addrRes, payRes, notifRes] = await Promise.all([
        api.get('/orders/my'),
        api.get('/addresses'),
        api.get('/payments/my'),
        api.get('/notifications'),
      ]);
      setOrders(ordRes.orders || []);
      const addrs = addrRes.addresses || [];
      setAddresses(addrs);
      const def = addrs.find((a) => a.isDefault) || addrs[0];
      if (def) setSelectedAddressId((prev) => prev || def.id);
      setPayments(payRes.payments || []);
      setNotifications(notifRes.notifications || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const setTab = (tab) => {
    setSearchParams({ tab });
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      const res = await api.post(`/orders/${orderId}/cancel`, { reason: 'Cancelled by customer' });
      showToast(res.message, 'success');
      loadDashboardData();
      refreshNotificationsCount();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/addresses', addrForm);
      showToast('Delivery address saved.', 'success');
      setAddrModalOpen(false);
      setSelectedAddressId(res.address.id);
      setAddrForm({
        label: 'Home',
        recipientName: user?.fullName || '',
        phone: user?.phone || '',
        line1: '',
        line2: '',
        area: '',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        pinCode: '',
        isDefault: false,
      });
      loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/addresses/${id}`);
      showToast('Address removed.', 'info');
      loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please add or select a delivery address first.', 'error');
      setAddrModalOpen(true);
      return;
    }
    setPlacingOrder(true);
    try {
      const res = await api.post('/orders', {
        addressId: selectedAddressId,
        paymentMethod,
        customNotes: checkoutNotes || undefined,
      });

      // Verify Razorpay test-mode payment immediately in local simulated mode
      if (paymentMethod === 'RAZORPAY' && res.paymentOrder?.mode === 'simulated_test') {
        await api.post('/orders/verify-payment', {
          orderId: res.order.id,
          razorpayOrderId: res.paymentOrder.orderId,
          razorpayPaymentId: `pay_dev_${Date.now()}`,
          razorpaySignature: 'simulated_sig',
        });
        showToast(
          `Order ${res.order.orderNumber} placed and paid (Razorpay test mode simulation).`,
          'success'
        );
      } else {
        showToast(`Order ${res.order.orderNumber} placed successfully.`, 'success');
      }

      setCheckoutNotes('');
      await Promise.all([refreshCart(), loadDashboardData(), refreshNotificationsCount()]);
      setTab('orders');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', profileForm);
      setUser(res.user);
      showToast('Profile preferences saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      await refreshNotificationsCount();
      loadDashboardData();
      showToast('All notifications marked read.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activeOrdersCount = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(o.status)
  ).length;

  const tabs = [
    { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
    { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: Heart },
    { id: 'cart', label: `Shopping Cart (${cart.itemCount})`, icon: ShoppingBag },
    { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      {/* Welcome Header & KPI Row (Matching Stitch Customer Dashboard) */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
            Customer Account
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="text-sm text-on-surface-variant">
            Track your handmade orders, manage saved favourites, and update your local delivery area.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
          <div className="bg-surface rounded-lg border border-outline-variant px-4 py-3">
            <p className="text-[11px] font-medium text-on-surface-variant">Active Orders</p>
            <p className="font-display text-2xl font-semibold text-primary tabular-nums">
              {activeOrdersCount}
            </p>
          </div>
          <div className="bg-surface rounded-lg border border-outline-variant px-4 py-3">
            <p className="text-[11px] font-medium text-on-surface-variant">Wishlist</p>
            <p className="font-display text-2xl font-semibold text-on-surface tabular-nums">
              {wishlistItems.length}
            </p>
          </div>
          <div className="bg-surface rounded-lg border border-outline-variant px-4 py-3">
            <p className="text-[11px] font-medium text-on-surface-variant">In Cart</p>
            <p className="font-display text-2xl font-semibold text-on-surface tabular-nums">
              {cart.itemCount}
            </p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-4">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium transition-colors ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
        <Link
          to="/products"
          className="ml-auto text-xs font-semibold text-primary hover:underline px-2 py-1"
        >
          Browse Marketplace
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your workspace..." />
      ) : (
        <>
          {/* TAB: ORDERS */}
          {activeTab === 'orders' && (
            <section className="space-y-5">
              {orders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No orders yet"
                  description="Explore homemade food, sarees, jewellery, and crafts from local women entrepreneurs."
                  action={
                    <Link
                      to="/products"
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
                    >
                      Explore Products
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {orders.map((order) => {
                    const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.PENDING;
                    const stepIndex = TRACK_STEPS.indexOf(order.status);
                    return (
                      <article
                        key={order.id}
                        className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient"
                      >
                        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
                          <div>
                            <p className="text-xs text-on-surface-variant tabular-nums">
                              Order #{order.orderNumber} · Placed {formatDate(order.createdAt)}
                            </p>
                            <h2 className="font-display text-lg font-semibold text-on-surface mt-0.5">
                              {order.items[0]?.productName}
                              {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                            </h2>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {order.items.map((item) => (
                            <div key={item.id} className="flex items-center gap-3">
                              <ImageWithFallback
                                src={item.productImage}
                                alt={item.productName}
                                className="w-16 h-16 rounded-md shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-on-surface truncate">
                                  {item.productName}
                                </p>
                                <p className="text-xs text-on-surface-variant">
                                  {item.seller?.businessName} · Qty: {item.quantity}
                                </p>
                                <p className="text-xs font-semibold text-primary tabular-nums">
                                  {formatINR(item.lineTotal)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Visual Tracker */}
                        {stepIndex >= 0 && (
                          <div className="pt-2">
                            <div className="flex items-center justify-between gap-1">
                              {TRACK_STEPS.map((st, idx) => (
                                <div key={st} className="flex-1 flex flex-col items-center gap-1">
                                  <div
                                    className={`h-1.5 w-full rounded-full ${
                                      idx <= stepIndex ? 'bg-primary' : 'bg-outline-variant'
                                    }`}
                                  />
                                  <span className="text-[9px] text-on-surface-variant hidden sm:block">
                                    {st.slice(0, 4)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="bg-surface-variant rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-on-surface-variant tabular-nums">
                            Total: <strong className="text-on-surface">{formatINR(order.totalAmount)}</strong>{' '}
                            · Payment: <strong>{order.paymentStatus}</strong>
                          </span>
                          {['PENDING', 'ACCEPTED'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order.id)}
                              className="text-error font-semibold hover:underline"
                            >
                              Cancel Order
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB: WISHLIST */}
          {activeTab === 'wishlist' && (
            <section>
              {wishlistItems.length === 0 ? (
                <EmptyState
                  icon={Heart}
                  title="Your wishlist is empty"
                  description="Tap the heart icon on any creation to save it for later."
                  action={
                    <Link
                      to="/products"
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
                    >
                      Discover Creations
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {wishlistItems.map((w) => (
                    <article
                      key={w.id}
                      className="bg-surface rounded-xl border border-outline-variant overflow-hidden flex flex-col shadow-ambient"
                    >
                      <ImageWithFallback
                        src={w.product.images?.[0]?.imageUrl}
                        alt={w.product.name}
                        className="w-full h-48"
                      />
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-on-surface">
                            {w.product.name}
                          </h3>
                          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                            {w.product.seller?.businessName} · {formatINR(w.product.price)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await addToCart(w.productId, 1);
                              if (ok) {
                                await toggleWishlist(w.productId);
                                await refreshWishlist();
                              }
                            }}
                            className="flex-1 py-2 rounded-md bg-primary text-on-primary text-xs font-medium hover:bg-primary/90"
                          >
                            Move to Cart
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(w.productId)}
                            aria-label="Remove from wishlist"
                            className="p-2 rounded-md border border-outline text-on-surface-variant hover:border-error hover:text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: CART */}
          {activeTab === 'cart' && (
            <section>
              {cart.items.length === 0 ? (
                <EmptyState
                  icon={ShoppingBag}
                  title="Your shopping cart is empty"
                  description="Add homemade food, handloom sarees, or artisan gifts to place your order."
                  action={
                    <Link
                      to="/products"
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
                    >
                      Start Shopping
                    </Link>
                  }
                />
              ) : (
                <div className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-ambient">
                  <div className="lg:col-span-7 space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-on-surface">
                      Shopping Cart Items
                    </h2>
                    {cart.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-4 p-4 rounded-lg border border-outline-variant"
                      >
                        <ImageWithFallback
                          src={item.product.images?.[0]?.imageUrl}
                          alt={item.product.name}
                          className="w-20 h-20 rounded-md shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-on-surface truncate">
                            {item.product.name}
                          </h3>
                          <p className="text-xs text-on-surface-variant">
                            {item.product.seller?.businessName}
                          </p>
                          <p className="text-xs text-primary font-medium tabular-nums mt-0.5">
                            {formatINR(item.product.price)} each
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity > 1
                                ? updateCartQuantity(item.id, item.quantity - 1)
                                : removeFromCart(item.id)
                            }
                            aria-label="Decrease quantity"
                            className="w-7 h-7 rounded border border-outline flex items-center justify-center hover:bg-surface-variant"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 rounded border border-outline flex items-center justify-center hover:bg-surface-variant"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-right min-w-[72px]">
                          <p className="text-sm font-semibold text-primary tabular-nums">
                            {formatINR(item.lineTotal)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="text-[11px] text-error hover:underline mt-0.5"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Summary */}
                  <div className="lg:col-span-5 bg-surface-variant rounded-xl p-6 space-y-5 h-fit">
                    <h3 className="font-display text-xl font-semibold text-on-surface">
                      Order Summary &amp; Checkout
                    </h3>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-on-surface">
                          Delivery Address
                        </label>
                        <button
                          type="button"
                          onClick={() => setAddrModalOpen(true)}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      {addresses.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => setAddrModalOpen(true)}
                          className="w-full py-2.5 px-3 rounded-md border border-dashed border-primary text-xs text-primary font-medium bg-surface"
                        >
                          Add Delivery Address to Checkout
                        </button>
                      ) : (
                        <select
                          value={selectedAddressId}
                          onChange={(e) => setSelectedAddressId(e.target.value)}
                          className="w-full px-3 py-2 rounded-md border border-outline bg-surface text-xs"
                        >
                          {addresses.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}: {a.line1}, {a.area}, {a.city} ({a.pinCode})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-on-surface">Payment Method</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('RAZORPAY')}
                          className={`py-2 px-3 rounded-md border text-xs font-medium ${
                            paymentMethod === 'RAZORPAY'
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface border-outline'
                          }`}
                        >
                          Razorpay (Test)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('COD')}
                          className={`py-2 px-3 rounded-md border text-xs font-medium ${
                            paymentMethod === 'COD'
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface border-outline'
                          }`}
                        >
                          Cash on Delivery
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={checkoutNotes}
                      onChange={(e) => setCheckoutNotes(e.target.value)}
                      placeholder="Optional delivery instructions..."
                      className="w-full px-3 py-2 rounded-md border border-outline bg-surface text-xs"
                    />

                    <div className="space-y-2 text-sm border-b border-outline-variant pb-4">
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Items Subtotal</span>
                        <span className="tabular-nums font-medium">{formatINR(cart.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Local Delivery</span>
                        <span className="tabular-nums font-medium">
                          {cart.deliveryFee === 0 ? 'Free' : formatINR(cart.deliveryFee)}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between text-base font-semibold text-on-surface">
                      <span>Total</span>
                      <span className="text-primary tabular-nums">{formatINR(cart.total)}</span>
                    </div>

                    <button
                      type="button"
                      disabled={placingOrder}
                      onClick={handlePlaceOrder}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
                    >
                      {placingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{placingOrder ? 'Placing Order...' : 'Place Order'}</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB: ADDRESSES */}
          {activeTab === 'addresses' && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-on-surface">
                  Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => setAddrModalOpen(true)}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-medium"
                >
                  + Add Address
                </button>
              </div>
              {addresses.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="No saved addresses"
                  description="Add a delivery address for faster checkout."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className="bg-surface rounded-lg border border-outline-variant p-5 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs text-on-surface-variant">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-on-surface">{a.label}</span>
                          {a.isDefault && (
                            <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[10px] font-medium">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-on-surface">{a.recipientName}</p>
                        <p>
                          {a.line1}
                          {a.line2 ? `, ${a.line2}` : ''}
                        </p>
                        <p>
                          {a.area}, {a.city}, {a.state} - {a.pinCode}
                        </p>
                        <p className="tabular-nums">{a.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(a.id)}
                        className="text-on-surface-variant hover:text-error p-1.5"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: PAYMENTS */}
          {activeTab === 'payments' && (
            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-on-surface">
                Payment History
              </h2>
              {payments.length === 0 ? (
                <p className="text-sm text-on-surface-variant">No payments recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant text-on-surface-variant uppercase">
                        <th className="py-3 pr-4">Order</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 pl-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pr-4 font-semibold tabular-nums">
                            #{p.order?.orderNumber}
                          </td>
                          <td className="py-3 px-4 text-on-surface-variant">
                            {formatDate(p.createdAt)}
                          </td>
                          <td className="py-3 px-4">{p.method}</td>
                          <td className="py-3 px-4 font-semibold text-primary tabular-nums">
                            {formatINR(p.amount)}
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-medium ${
                                p.status === 'PAID'
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-accent-container text-on-accent-container'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* TAB: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-on-surface">
                  Notifications
                </h2>
                {notifications.some((n) => !n.isRead) && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-on-surface-variant">You are all caught up.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-lg border ${
                        n.isRead
                          ? 'bg-surface border-outline-variant'
                          : 'bg-primary-container/40 border-primary/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-on-surface">{n.title}</p>
                        <span className="text-[11px] text-on-surface-variant">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <section className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 max-w-3xl shadow-ambient">
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-on-surface">
                  Customer Profile &amp; Preferred Location
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-on-surface">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-on-surface">Email</label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline-variant bg-surface-variant text-sm text-on-surface-variant"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-on-surface">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-on-surface">
                      Preferred Discovery City
                    </label>
                    <input
                      type="text"
                      value={profileForm.preferredCity}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, preferredCity: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="block text-xs font-medium text-on-surface">Neighbourhood</label>
                    <input
                      type="text"
                      value={profileForm.preferredArea}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, preferredArea: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Preferences'}
                </button>
              </form>
            </section>
          )}
        </>
      )}

      {/* Add Address Modal */}
      <Modal
        open={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title="Add Delivery Address"
        size="md"
      >
        <form onSubmit={handleSaveAddress} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium">Label</label>
              <input
                type="text"
                required
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                placeholder="Home / Office"
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium">Recipient Name *</label>
              <input
                type="text"
                required
                value={addrForm.recipientName}
                onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium">Mobile Number *</label>
            <input
              type="tel"
              required
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-outline text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium">Address Line 1 *</label>
            <input
              type="text"
              required
              value={addrForm.line1}
              onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
              placeholder="House / Flat, Street"
              className="w-full px-3 py-2 rounded-md border border-outline text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium">Area / Locality *</label>
              <input
                type="text"
                required
                value={addrForm.area}
                onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium">City *</label>
              <input
                type="text"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium">State *</label>
              <input
                type="text"
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium">PIN Code *</label>
              <input
                type="text"
                required
                maxLength={6}
                value={addrForm.pinCode}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, pinCode: e.target.value.replace(/\D/g, '') })
                }
                className="w-full px-3 py-2 rounded-md border border-outline text-sm tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
          >
            Save Address
          </button>
        </form>
      </Modal>
    </div>
  );
}
