import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MessageSquare,
  Package,
  PauseCircle,
  Plus,
  ShoppingCart,
  Star,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Modal from '../components/common/Modal';
import { ErrorBanner, LoadingSpinner } from '../components/common/StateViews';
import {
  APPROVAL_STATUS_META,
  formatDate,
  formatDateTime,
  formatINR,
  ORDER_STATUS_META,
} from '../utils/format';

export default function SellerDashboardPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    description: '',
    categoryId: '',
    price: '',
    stockQuantity: '10',
    unitLabel: '1 piece',
    isAvailable: true,
    isMadeToOrder: false,
  });
  const [prodFiles, setProdFiles] = useState([]);
  const [savingProd, setSavingProd] = useState(false);

  // Custom quote modal
  const [quoteReq, setQuoteReq] = useState(null);
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteReply, setQuoteReply] = useState('');

  // Store profile form
  const [profileForm, setProfileForm] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, catRes, notifRes] = await Promise.all([
        api.get('/seller/dashboard'),
        api.get('/categories'),
        api.get('/notifications'),
      ]);
      setData(dashRes);
      setCategories(catRes.categories || []);
      setNotifications(notifRes.notifications || []);
      if (dashRes.sellerProfile) {
        setProfileForm({
          businessName: dashRes.sellerProfile.businessName,
          businessCategory: dashRes.sellerProfile.businessCategory,
          description: dashRes.sellerProfile.description,
          publicArea: dashRes.sellerProfile.publicArea,
          city: dashRes.sellerProfile.city,
          state: dashRes.sellerProfile.state,
          pinCode: dashRes.sellerProfile.pinCode,
          deliveryRadius: dashRes.sellerProfile.deliveryRadius,
          fssaiNumber: dashRes.sellerProfile.fssaiNumber || '',
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleToggleAvailability = async () => {
    try {
      const res = await api.post('/seller/availability');
      showToast(res.message, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openAddProduct = () => {
    setEditingProd(null);
    setProdForm({
      name: '',
      description: '',
      categoryId: categories[0]?.id || '',
      price: '',
      stockQuantity: '10',
      unitLabel: '1 piece',
      isAvailable: true,
      isMadeToOrder: false,
    });
    setProdFiles([]);
    setProdModalOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingProd(p);
    setProdForm({
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      price: String(p.price),
      stockQuantity: String(p.stockQuantity),
      unitLabel: p.unitLabel || '1 piece',
      isAvailable: p.isAvailable,
      isMadeToOrder: p.isMadeToOrder,
    });
    setProdFiles([]);
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProd(true);
    try {
      const fd = new FormData();
      Object.entries(prodForm).forEach(([k, v]) => fd.append(k, String(v)));
      prodFiles.forEach((f) => fd.append('images', f));

      if (editingProd) {
        const res = await api.put(`/seller/products/${editingProd.id}`, fd);
        showToast(res.message, 'success');
      } else {
        const res = await api.post('/seller/products', fd);
        showToast(res.message, 'success');
      }
      setProdModalOpen(false);
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.delete(`/seller/products/${id}`);
      showToast('Product deleted.', 'info');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderStatus = async (orderItemId, status) => {
    try {
      const res = await api.put(`/seller/order-items/${orderItemId}/status`, { status });
      showToast(res.message, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendQuote = async (e) => {
    e.preventDefault();
    if (!quoteReq) return;
    try {
      await api.put(`/seller/custom-requests/${quoteReq.id}`, {
        status: 'QUOTED',
        quotedAmount: Number(quoteAmount),
        sellerReply: quoteReply,
      });
      showToast('Quote sent to customer.', 'success');
      setQuoteReq(null);
      setQuoteAmount('');
      setQuoteReply('');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeclineRequest = async (id) => {
    try {
      await api.put(`/seller/custom-requests/${id}`, {
        status: 'DECLINED',
        sellerReply: 'Currently booked for this date. Please reach out for a later slot.',
      });
      showToast('Request declined.', 'info');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/seller/profile', profileForm);
      showToast(res.message, 'success');
      await refreshUser();
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading Home Maker Studio..." />;
  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <ErrorBanner message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  const sp = data.sellerProfile;
  const stats = data.stats;
  const isApproved = sp.approvalStatus === 'APPROVED';
  const maxRevenue = Math.max(...(data.salesByMonth || []).map((m) => m.revenue), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      {/* Approval Status Banner for Pending/Rejected Sellers */}
      {!isApproved && (
        <div
          className={`rounded-xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
            sp.approvalStatus === 'REJECTED'
              ? 'bg-error-container text-on-error-container border-error/30'
              : 'bg-accent-container text-on-accent-container border-accent'
          }`}
        >
          <div className="flex items-start gap-3">
            {sp.approvalStatus === 'REJECTED' ? (
              <XCircle className="w-6 h-6 shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-6 h-6 shrink-0 mt-0.5" />
            )}
            <div>
              <h2 className="font-display text-lg font-semibold">
                Application Status: {sp.approvalStatus}
              </h2>
              <p className="text-xs mt-0.5">
                {sp.approvalStatus === 'REJECTED'
                  ? `Admin feedback: ${sp.rejectionFeedback || 'Please update your details and contact support.'}`
                  : 'Your seller application is currently under review by the HerNest Market Admin team. Once approved, you can publish products and manage orders.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Seller Identity & Sales Overview Banner (Matching Stitch Seller Dashboard) */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-deep-charcoal text-surface rounded-xl p-6 sm:p-8 shadow-ambient-lg">
        <div className="flex items-center gap-4 min-w-0">
          <ImageWithFallback
            src={sp.profileImageUrl}
            alt={sp.businessName}
            fallback="/assets/images/woman-entrepreneur-hero.png"
            className="w-16 h-16 rounded-full border-2 border-surface/30 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                {isApproved ? 'Verified Women Entrepreneur' : `Status: ${sp.approvalStatus}`}
              </span>
              {isApproved && (
                <button
                  type="button"
                  onClick={handleToggleAvailability}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                    sp.isAcceptingOrders
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-accent-container text-on-accent-container'
                  }`}
                >
                  {sp.isAcceptingOrders ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <PauseCircle className="w-3 h-3" />
                  )}
                  {sp.isAcceptingOrders ? 'Accepting Orders' : 'Orders Paused'}
                </button>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-surface truncate mt-0.5">
              {sp.businessName}
            </h1>
            <p className="text-xs text-outline mt-0.5">
              Service Area: {sp.publicArea}, {sp.city} ({sp.deliveryRadius})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-surface/10 rounded-lg p-3.5 border border-surface/15">
            <p className="text-[11px] text-outline">Total Sales</p>
            <p className="font-display text-xl font-semibold text-surface tabular-nums">
              {formatINR(stats.totalSales)}
            </p>
          </div>
          <div className="bg-surface/10 rounded-lg p-3.5 border border-surface/15">
            <p className="text-[11px] text-outline">Pending Orders</p>
            <p className="font-display text-xl font-semibold text-surface tabular-nums">
              {stats.pendingOrders}
            </p>
          </div>
          <div className="bg-surface/10 rounded-lg p-3.5 border border-surface/15">
            <p className="text-[11px] text-outline">Completed</p>
            <p className="font-display text-xl font-semibold text-surface tabular-nums">
              {stats.completedOrders}
            </p>
          </div>
          <div className="bg-surface/10 rounded-lg p-3.5 border border-surface/15">
            <p className="text-[11px] text-outline">Listed Products</p>
            <p className="font-display text-xl font-semibold text-surface tabular-nums">
              {stats.totalProducts}
            </p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-4">
        {[
          { id: 'overview', label: 'Orders & Overview', icon: ShoppingCart },
          { id: 'products', label: `Products (${data.products.length})`, icon: Package },
          { id: 'analytics', label: 'Sales Analytics', icon: BarChart3 },
          { id: 'requests', label: `Custom Requests (${data.customRequests.length})`, icon: MessageSquare },
          { id: 'reviews', label: `Reviews (${data.reviews.length})`, icon: Star },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'profile', label: 'Store Profile', icon: Store },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW (Matching Stitch 2-Column Workspace) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-5 shadow-ambient">
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <h2 className="font-display text-xl font-semibold text-on-surface">
                  Incoming Orders
                </h2>
                <span className="text-xs font-medium text-primary tabular-nums">
                  {stats.pendingOrders} active
                </span>
              </div>

              {data.orderItems.length === 0 ? (
                <p className="text-sm text-on-surface-variant py-4">No orders received yet.</p>
              ) : (
                <div className="space-y-4">
                  {data.orderItems.map((oi) => {
                    const meta = ORDER_STATUS_META[oi.itemStatus] || ORDER_STATUS_META.PENDING;
                    return (
                      <div
                        key={oi.id}
                        className="p-4 rounded-lg border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
                              #{oi.order.orderNumber} · {oi.order.customer?.fullName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${meta.className}`}>
                              {meta.label}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-on-surface truncate">
                            {oi.productName} (Qty: {oi.quantity})
                          </p>
                          <p className="text-xs text-primary font-medium tabular-nums">
                            {formatINR(oi.lineTotal)} · {formatDate(oi.order.createdAt)}
                          </p>
                          {oi.customNote && (
                            <p className="text-[11px] text-on-surface-variant italic">
                              Note: {oi.customNote}
                            </p>
                          )}
                        </div>

                        {isApproved && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {oi.itemStatus === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOrderStatus(oi.id, 'ACCEPTED')}
                                  className="px-3.5 py-1.5 rounded bg-primary text-on-primary text-xs font-medium hover:bg-primary/90"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOrderStatus(oi.id, 'REJECTED')}
                                  className="px-3 py-1.5 rounded border border-outline text-xs font-medium hover:border-error hover:text-error"
                                >
                                  Decline
                                </button>
                              </>
                            )}
                            {oi.itemStatus === 'ACCEPTED' && (
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(oi.id, 'PROCESSING')}
                                className="px-3.5 py-1.5 rounded bg-primary text-on-primary text-xs font-medium"
                              >
                                Start Preparing
                              </button>
                            )}
                            {oi.itemStatus === 'PROCESSING' && (
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(oi.id, 'READY')}
                                className="px-3.5 py-1.5 rounded bg-deep-charcoal text-surface text-xs font-medium"
                              >
                                Mark Ready
                              </button>
                            )}
                            {oi.itemStatus === 'READY' && (
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(oi.id, 'SHIPPED')}
                                className="px-3.5 py-1.5 rounded bg-primary text-on-primary text-xs font-medium"
                              >
                                Mark Shipped
                              </button>
                            )}
                            {oi.itemStatus === 'SHIPPED' && (
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(oi.id, 'DELIVERED')}
                                className="px-3.5 py-1.5 rounded bg-success text-on-success text-xs font-medium"
                              >
                                Mark Delivered
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-5 shadow-ambient">
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <h2 className="font-display text-xl font-semibold text-on-surface">
                  Product Availability
                </h2>
                {isApproved && (
                  <button
                    type="button"
                    onClick={openAddProduct}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Product
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {data.products.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 pb-3 border-b border-outline-variant last:border-b-0 last:pb-0"
                  >
                    <ImageWithFallback
                      src={p.images?.[0]?.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 rounded-md shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{p.name}</p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {formatINR(p.price)} · Stock: {p.stockQuantity}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                        APPROVAL_STATUS_META[p.moderationStatus]?.className || ''
                      }`}
                    >
                      {p.moderationStatus === 'APPROVED'
                        ? p.isAvailable
                          ? 'Live'
                          : 'Paused'
                        : p.moderationStatus}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS CRUD */}
      {activeTab === 'products' && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Manage Products &amp; Inventory
            </h2>
            <button
              type="button"
              disabled={!isApproved}
              onClick={openAddProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-primary text-on-primary text-xs font-medium disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Add New Product
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.products.map((p) => (
              <article
                key={p.id}
                className="bg-surface rounded-xl border border-outline-variant overflow-hidden flex flex-col shadow-ambient"
              >
                <ImageWithFallback
                  src={p.images?.[0]?.imageUrl}
                  alt={p.name}
                  className="w-full h-44"
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-primary">
                        {p.category?.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          APPROVAL_STATUS_META[p.moderationStatus]?.className || ''
                        }`}
                      >
                        {p.moderationStatus}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-on-surface line-clamp-1">
                      {p.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      {formatINR(p.price)} · Stock: {p.stockQuantity} · {p.isAvailable ? 'Available' : 'Paused'}
                    </p>
                  </div>
                  <div className="flex gap-2 pt-3 border-t border-outline-variant">
                    <button
                      type="button"
                      disabled={!isApproved}
                      onClick={() => openEditProduct(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-md border border-outline text-xs font-medium hover:border-primary disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={!isApproved}
                      onClick={() => handleDeleteProduct(p.id)}
                      className="inline-flex items-center justify-center px-3 py-2 rounded-md border border-outline text-error hover:bg-error-container disabled:opacity-50"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB: SALES ANALYTICS */}
      {activeTab === 'analytics' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 space-y-6 shadow-ambient">
          <div>
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Revenue Overview
            </h2>
            <p className="text-xs text-on-surface-variant">
              Monthly gross sales computed directly from MongoDB order items.
            </p>
          </div>
          {data.salesByMonth.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sales analytics appear once orders are placed.</p>
          ) : (
            <div className="space-y-4">
              {data.salesByMonth.map((m) => (
                <div key={m.key} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{m.month} ({m.orders} orders)</span>
                    <span className="text-primary tabular-nums">{formatINR(m.revenue)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-surface-variant overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${Math.max(8, (m.revenue / maxRevenue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: CUSTOM REQUESTS */}
      {activeTab === 'requests' && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Custom Order Requests
          </h2>
          {data.customRequests.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No custom inquiries yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.customRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-surface rounded-xl border border-outline-variant p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-on-surface">{req.title}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-primary text-[10px] font-medium">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">{req.description}</p>
                  <p className="text-xs text-on-surface-variant">
                    From: <strong>{req.customer?.fullName}</strong>
                    {req.budgetEstimate ? ` · Budget: ${formatINR(req.budgetEstimate)}` : ''}
                  </p>
                  {req.status === 'NEW' && isApproved && (
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteReq(req);
                          setQuoteAmount(String(req.budgetEstimate || ''));
                        }}
                        className="px-4 py-1.5 rounded bg-primary text-on-primary text-xs font-medium"
                      >
                        Send Quote
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeclineRequest(req.id)}
                        className="px-4 py-1.5 rounded border border-outline text-xs font-medium"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: REVIEWS */}
      {activeTab === 'reviews' && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Customer Reviews
          </h2>
          {data.reviews.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No customer reviews yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.reviews.map((r) => (
                <div
                  key={r.id}
                  className="bg-surface rounded-lg border border-outline-variant p-4 space-y-2"
                >
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-on-surface">
                      {r.user?.fullName} on {r.product?.name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary font-semibold">
                      <Star className="w-3.5 h-3.5 fill-primary" /> {r.rating}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold text-on-surface">Notifications</h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className="p-4 rounded-lg border border-outline-variant bg-soft-ivory/50"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-on-surface">{n.title}</span>
                  <span className="text-on-surface-variant">{formatDateTime(n.createdAt)}</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1">{n.message}</p>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB: STORE PROFILE */}
      {activeTab === 'profile' && profileForm && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 max-w-3xl shadow-ambient">
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Business Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium">Business Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.businessName}
                  onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Category</label>
                <input
                  type="text"
                  required
                  value={profileForm.businessCategory}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, businessCategory: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Public Area</label>
                <input
                  type="text"
                  required
                  value={profileForm.publicArea}
                  onChange={(e) => setProfileForm({ ...profileForm, publicArea: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">City</label>
                <input
                  type="text"
                  required
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium">Description</label>
                <textarea
                  rows={3}
                  required
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
            >
              {savingProfile ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        </section>
      )}

      {/* Product Add/Edit Modal */}
      <Modal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProd ? 'Edit Product' : 'Add New Product'}
        subtitle="Products undergo admin moderation before appearing publicly."
        size="lg"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium">Product Name *</label>
              <input
                type="text"
                required
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Category *</label>
              <select
                required
                value={prodForm.categoryId}
                onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm bg-surface"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Price (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Stock Quantity *</label>
              <input
                type="number"
                required
                min="0"
                value={prodForm.stockQuantity}
                onChange={(e) => setProdForm({ ...prodForm, stockQuantity: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium">Unit / Pack Label</label>
              <input
                type="text"
                value={prodForm.unitLabel}
                onChange={(e) => setProdForm({ ...prodForm, unitLabel: e.target.value })}
                placeholder="e.g., 500g jar, 1 pair, 6.2m saree"
                className="w-full px-3 py-2 rounded-md border border-outline text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Description *</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-outline text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prodForm.isAvailable}
                onChange={(e) => setProdForm({ ...prodForm, isAvailable: e.target.checked })}
                className="rounded border-outline text-primary"
              />
              Available for purchase
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prodForm.isMadeToOrder}
                onChange={(e) => setProdForm({ ...prodForm, isMadeToOrder: e.target.checked })}
                className="rounded border-outline text-primary"
              />
              Made to Order
            </label>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Product Images (JPG/PNG/WebP)</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setProdFiles(Array.from(e.target.files || []).slice(0, 5))}
              className="w-full text-xs text-on-surface-variant"
            />
          </div>

          <button
            type="submit"
            disabled={savingProd}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium disabled:opacity-60"
          >
            {savingProd && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{editingProd ? 'Save Changes' : 'Create Product'}</span>
          </button>
        </form>
      </Modal>

      {/* Custom Quote Modal */}
      <Modal
        open={Boolean(quoteReq)}
        onClose={() => setQuoteReq(null)}
        title="Send Custom Order Quote"
        subtitle={quoteReq?.title}
      >
        <form onSubmit={handleSendQuote} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Quoted Amount (₹) *</label>
            <input
              type="number"
              required
              min="1"
              value={quoteAmount}
              onChange={(e) => setQuoteAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-outline text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Message to Customer *</label>
            <textarea
              rows={3}
              required
              minLength={3}
              value={quoteReply}
              onChange={(e) => setQuoteReply(e.target.value)}
              placeholder="Include timeline, customisation details, and confirmation..."
              className="w-full px-3 py-2 rounded-md border border-outline text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
          >
            Send Quote
          </button>
        </form>
      </Modal>
    </div>
  );
}
