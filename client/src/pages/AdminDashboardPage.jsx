import { useEffect, useState } from 'react';
import {
  BarChart3,
  FolderKanban,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Modal from '../components/common/Modal';
import { ErrorBanner, LoadingSpinner } from '../components/common/StateViews';
import {
  APPROVAL_STATUS_META,
  formatDate,
  formatINR,
  ORDER_STATUS_META,
} from '../utils/format';

export default function AdminDashboardPage() {
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('ALL');

  // Reject feedback modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectFeedback, setRejectFeedback] = useState('');

  // New category modal
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, apps, us, prods, ords, cats] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/seller-applications'),
        api.get('/admin/users'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
        api.get('/admin/categories'),
      ]);
      setOverview(ov);
      setApplications(apps.applications || []);
      setUsers(us.users || []);
      setProducts(prods.products || []);
      setOrders(ords.orders || []);
      setCategories(cats.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleApplicationDecision = async (id, decision, feedback = '') => {
    try {
      const res = await api.put(`/admin/seller-applications/${id}`, { decision, feedback });
      showToast(res.message, 'success');
      setRejectTarget(null);
      setRejectFeedback('');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleModerateProduct = async (id, status) => {
    try {
      const res = await api.put(`/admin/products/${id}/moderate`, { status });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Remove this product from the platform?')) return;
    try {
      await api.delete(`/admin/products/${id}`);
      showToast('Product removed.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUser = async (id) => {
    try {
      const res = await api.put(`/admin/users/${id}/toggle-status`);
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/categories', catForm);
      showToast(res.message, 'success');
      setCatForm({ name: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      showToast('Category deleted.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Admin Governance..." />;
  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <ErrorBanner message={error} onRetry={loadAll} />
      </div>
    );
  }

  const stats = overview.stats;
  const maxRev = Math.max(...(overview.revenueByMonth || []).map((r) => r.revenue), 1);

  const filteredUsers = users.filter((u) => {
    const matchesRole = userRole === 'ALL' || u.role === userRole;
    const q = userSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q);
    return matchesRole && matchesQ;
  });

  const pendingApps = applications.filter((a) => a.status === 'PENDING');
  const pendingProds = products.filter((p) => p.moderationStatus === 'PENDING');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      {/* Header & KPI Row (Matching Stitch Admin Dashboard) */}
      <section className="space-y-5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
            Admin Operations
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Marketplace Governance
          </h1>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Pending KYC', val: stats.pendingApplications, highlight: true },
            { label: 'Approved Sellers', val: stats.approvedSellers },
            { label: 'Total Customers', val: stats.totalCustomers },
            { label: 'Total Sellers', val: stats.totalSellers },
            { label: 'Total Products', val: stats.totalProducts },
            { label: 'Total Orders', val: stats.totalOrders },
            { label: 'Total Revenue', val: formatINR(stats.totalRevenue), highlight: true },
          ].map((k) => (
            <div
              key={k.label}
              className="bg-surface rounded-xl border border-outline-variant p-4 shadow-ambient"
            >
              <p className="text-[11px] text-on-surface-variant">{k.label}</p>
              <p
                className={`font-display text-xl font-semibold tabular-nums mt-1 ${
                  k.highlight ? 'text-primary' : 'text-on-surface'
                }`}
              >
                {k.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-4">
        {[
          { id: 'overview', label: 'Governance Overview', icon: ShieldCheck },
          { id: 'sellers', label: `Seller KYC (${pendingApps.length})`, icon: UserCheck },
          { id: 'products', label: `Products (${pendingProds.length} pending)`, icon: Package },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
          { id: 'categories', label: 'Categories', icon: FolderKanban },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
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

      {/* TAB: OVERVIEW (Matching Stitch Admin Dashboard Sections) */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-5 shadow-ambient">
            <div className="border-b border-outline-variant pb-3">
              <h2 className="font-display text-2xl font-semibold text-on-surface">
                Seller Verification Applications
              </h2>
              <p className="text-xs text-on-surface-variant">
                Verify women-owned eligibility, contact information, and craft details before publishing.
              </p>
            </div>
            {renderApplicationsTable(pendingApps.length ? pendingApps : applications.slice(0, 5))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient">
              <h2 className="font-display text-xl font-semibold text-on-surface border-b border-outline-variant pb-3">
                Product Moderation Queue
              </h2>
              {pendingProds.length === 0 ? (
                <p className="text-sm text-on-surface-variant">All products have been reviewed.</p>
              ) : (
                pendingProds.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-4 p-4 rounded-lg bg-surface-variant"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ImageWithFallback
                        src={p.images?.[0]?.imageUrl}
                        alt={p.name}
                        className="w-14 h-14 rounded-md shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">{p.name}</p>
                        <p className="text-xs text-on-surface-variant tabular-nums">
                          {p.seller?.businessName} · {formatINR(p.price)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleModerateProduct(p.id, 'APPROVED')}
                        className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-medium"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerateProduct(p.id, 'REJECTED')}
                        className="px-3 py-2 rounded-md border border-outline text-xs font-medium bg-surface"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient">
              <h2 className="font-display text-xl font-semibold text-on-surface border-b border-outline-variant pb-3">
                Recent Accounts &amp; Standing
              </h2>
              <div className="space-y-3">
                {users.slice(0, 5).map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-outline-variant"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{u.fullName}</p>
                      <p className="text-xs text-on-surface-variant truncate">
                        Role: {u.role} · {u.email}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 ${
                        u.isActive
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-error-container text-on-error-container'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB: ALL SELLER APPLICATIONS */}
      {activeTab === 'sellers' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            All Seller Applications
          </h2>
          {renderApplicationsTable(applications)}
        </section>
      )}

      {/* TAB: PRODUCTS MODERATION */}
      {activeTab === 'products' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            All Marketplace Products
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant uppercase">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 px-4">Seller</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <ImageWithFallback
                          src={p.images?.[0]?.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded shrink-0"
                        />
                        <span className="font-semibold text-on-surface">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant">{p.seller?.businessName}</td>
                    <td className="py-3 px-4">{p.category?.name}</td>
                    <td className="py-3 px-4 font-semibold text-primary tabular-nums">
                      {formatINR(p.price)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          APPROVAL_STATUS_META[p.moderationStatus]?.className || ''
                        }`}
                      >
                        {p.moderationStatus}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                      {p.moderationStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleModerateProduct(p.id, 'APPROVED')}
                          className="px-2.5 py-1 rounded bg-primary text-on-primary font-medium"
                        >
                          Approve
                        </button>
                      )}
                      {p.moderationStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => handleModerateProduct(p.id, 'REJECTED')}
                          className="px-2.5 py-1 rounded border border-outline font-medium"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 rounded text-error hover:bg-error-container"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: USERS */}
      {activeTab === 'users' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-5 shadow-ambient">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-on-surface">User Management</h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, phone..."
                  className="pl-9 pr-3 py-2 rounded-md border border-outline text-xs w-56"
                />
              </div>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="px-3 py-2 rounded-md border border-outline text-xs bg-surface"
              >
                <option value="ALL">All Roles</option>
                <option value="CUSTOMER">Customers</option>
                <option value="SELLER">Sellers</option>
                <option value="ADMIN">Admins</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant uppercase">
                  <th className="py-3 pr-4">Name &amp; Contact</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Business / Orders</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-on-surface">{u.fullName}</p>
                      <p className="text-on-surface-variant">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 font-medium">{u.role}</td>
                    <td className="py-3 px-4 text-on-surface-variant">
                      {u.sellerProfile?.businessName || `${u._count?.orders || 0} orders`}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          u.isActive
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u.id)}
                          className="px-3 py-1 rounded border border-outline hover:border-primary font-medium"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: ORDERS */}
      {activeTab === 'orders' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Platform Orders &amp; Payments
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant uppercase">
                  <th className="py-3 pr-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 pl-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-semibold tabular-nums">#{o.orderNumber}</td>
                    <td className="py-3 px-4">{o.customer?.fullName}</td>
                    <td className="py-3 px-4 text-on-surface-variant">{formatDate(o.createdAt)}</td>
                    <td className="py-3 px-4 font-semibold text-primary tabular-nums">
                      {formatINR(o.totalAmount)}
                    </td>
                    <td className="py-3 px-4">
                      {o.paymentMethod} ({o.paymentStatus})
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          ORDER_STATUS_META[o.status]?.className || ''
                        }`}
                      >
                        {ORDER_STATUS_META[o.status]?.label || o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant p-6 space-y-3 shadow-ambient">
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Product Categories
            </h2>
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3.5 rounded-lg border border-outline-variant"
              >
                <div>
                  <p className="text-sm font-semibold text-on-surface">{c.name}</p>
                  <p className="text-xs text-on-surface-variant">
                    {c.description} ({c._count?.products || 0} products)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="p-1.5 text-error hover:bg-error-container rounded"
                  aria-label="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateCategory}
              className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4 shadow-ambient"
            >
              <h3 className="font-display text-xl font-semibold text-on-surface">
                Add New Category
              </h3>
              <div className="space-y-1">
                <label className="text-xs font-medium">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g., Organic Spices"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Short Description *</label>
                <textarea
                  rows={2}
                  required
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  placeholder="What handmade items belong here?"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
              >
                Create Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB: ANALYTICS */}
      {activeTab === 'analytics' && (
        <section className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 space-y-6 shadow-ambient">
          <div>
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Platform Revenue Trend
            </h2>
            <p className="text-xs text-on-surface-variant">
              Aggregated monthly marketplace GMV from non-cancelled orders.
            </p>
          </div>
          <div className="space-y-4">
            {(overview.revenueByMonth || []).map((m) => (
              <div key={m.key} className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>
                    {m.month} ({m.orders} orders)
                  </span>
                  <span className="text-primary tabular-nums">{formatINR(m.revenue)}</span>
                </div>
                <div className="h-3.5 rounded-full bg-surface-variant overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(8, (m.revenue / maxRev) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reject Seller Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Seller Application"
        subtitle={rejectTarget?.businessName}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleApplicationDecision(rejectTarget.id, 'REJECTED', rejectFeedback);
          }}
          className="space-y-4"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium">Feedback for Applicant *</label>
            <textarea
              rows={3}
              required
              value={rejectFeedback}
              onChange={(e) => setRejectFeedback(e.target.value)}
              placeholder="Explain what documents or details need correction..."
              className="w-full px-3 py-2 rounded-md border border-outline text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-error text-on-error text-sm font-medium"
          >
            Confirm Rejection
          </button>
        </form>
      </Modal>
    </div>
  );

  function renderApplicationsTable(rows) {
    if (!rows.length) {
      return <p className="text-sm text-on-surface-variant">No seller applications found.</p>;
    }
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant text-on-surface-variant uppercase">
              <th className="py-3 pr-4">Applicant &amp; Business</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Service Area</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 pl-4 text-right">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((app) => (
              <tr key={app.id}>
                <td className="py-4 pr-4">
                  <p className="font-semibold text-sm text-on-surface">{app.businessName}</p>
                  <p className="text-on-surface-variant">
                    Founder: {app.fullName} · {app.email}
                  </p>
                </td>
                <td className="py-4 px-4">{app.category}</td>
                <td className="py-4 px-4">
                  {app.publicArea}, {app.city} ({app.deliveryRadius})
                </td>
                <td className="py-4 px-4">
                  <span
                    className={`px-2.5 py-1 rounded-full font-medium ${
                      APPROVAL_STATUS_META[app.status]?.className || ''
                    }`}
                  >
                    {app.status}
                  </span>
                </td>
                <td className="py-4 pl-4 text-right space-x-2 whitespace-nowrap">
                  {app.status === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplicationDecision(app.id, 'APPROVED')}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary font-medium hover:bg-primary/90"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(app);
                          setRejectFeedback('');
                        }}
                        className="px-3.5 py-1.5 rounded border border-outline font-medium hover:border-error hover:text-error"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <span className="text-on-surface-variant">
                      Reviewed {formatDate(app.reviewedAt)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}
