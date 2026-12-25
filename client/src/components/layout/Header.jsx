import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard,
  Store,
  Shield,
  Search,
} from 'lucide-react';
import BrandLogo from '../brand/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

export default function Header() {
  const { user, logout, openAuthModal } = useAuth();
  const { cart, wishlistCount, unreadNotifications } = useCart();
  const { lang, setLang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleLogout = async () => {
    await logout();
    showToast('You have been signed out.', 'info');
    setMobileOpen(false);
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setMobileOpen(false);
  };

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin-dashboard'
      : user?.role === 'SELLER'
      ? '/seller-dashboard'
      : '/customer-dashboard';

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap transition-colors pb-0.5 ${
      isActive
        ? 'text-primary border-b-2 border-primary'
        : 'text-on-surface hover:text-primary'
    }`;

  return (
    <div className="w-full">
      {/* Top Utility & Language Strip */}
      <div className="bg-primary text-on-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-on-primary/95">{t('promo_strip')}</p>
          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center rounded-full bg-on-primary/15 p-0.5"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                  lang === 'en' ? 'bg-surface text-primary' : 'text-on-primary hover:bg-on-primary/10'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                  lang === 'te' ? 'bg-surface text-primary' : 'text-on-primary hover:bg-on-primary/10'
                }`}
              >
                తెలుగు
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Glassmorphic Sticky Header */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-3.5">
            <Link to="/" className="shrink-0">
              <BrandLogo />
            </Link>

            {/* Desktop Navigation */}
            <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
              <NavLink to="/" end className={navLinkClass}>
                {t('nav_home')}
              </NavLink>
              <NavLink to="/products" className={navLinkClass}>
                {t('nav_explore')}
              </NavLink>
              <NavLink to="/nearby" className={navLinkClass}>
                {t('nav_nearby')}
              </NavLink>
              <NavLink to="/seller-registration" className={navLinkClass}>
                {t('nav_become_seller')}
              </NavLink>
            </nav>

            {/* Global Actions */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <form onSubmit={handleSearchSubmit} className="hidden xl:flex items-center relative">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search pickles, sarees..."
                  aria-label="Search products"
                  className="w-48 pl-9 pr-3 py-1.5 rounded-full border border-outline-variant bg-soft-ivory text-xs focus:border-primary focus:w-56 transition-all"
                />
              </form>

              <Link
                to={user ? '/customer-dashboard?tab=wishlist' : '/auth?redirect=/customer-dashboard?tab=wishlist'}
                aria-label="Wishlist"
                className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface text-on-surface border border-outline-variant hover:bg-primary-container hover:text-primary transition-colors"
              >
                <Heart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to={user ? '/customer-dashboard?tab=cart' : '/auth?redirect=/customer-dashboard?tab=cart'}
                aria-label="Shopping cart"
                className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface text-on-surface border border-outline-variant hover:bg-primary-container hover:text-primary transition-colors"
              >
                <ShoppingBag className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {cart.itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {cart.itemCount}
                  </span>
                )}
              </Link>

              {user ? (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to={dashboardPath}
                    className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    {user.role === 'ADMIN' ? (
                      <Shield className="w-3.5 h-3.5" />
                    ) : user.role === 'SELLER' ? (
                      <Store className="w-3.5 h-3.5" />
                    ) : (
                      <LayoutDashboard className="w-3.5 h-3.5" />
                    )}
                    <span className="max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
                    {unreadNotifications > 0 && (
                      <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-outline-variant text-on-surface-variant hover:border-error hover:text-error transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-surface text-primary border border-primary text-xs font-medium hover:bg-primary-container transition-colors whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{t('nav_login')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface text-on-surface border border-outline-variant hover:bg-primary-container"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen && (
            <nav
              aria-label="Mobile Navigation"
              className="lg:hidden border-t border-outline-variant py-4 space-y-3"
            >
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search homemade products..."
                  className="w-full pl-9 pr-3 py-2 rounded-md border border-outline-variant bg-soft-ivory text-sm"
                />
              </form>
              <div className="flex flex-col gap-2">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-on-surface hover:text-primary"
                >
                  {t('nav_home')}
                </Link>
                <Link
                  to="/products"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-on-surface hover:text-primary"
                >
                  {t('nav_explore')}
                </Link>
                <Link
                  to="/nearby"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-on-surface hover:text-primary"
                >
                  {t('nav_nearby')}
                </Link>
                <Link
                  to="/seller-registration"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-on-surface hover:text-primary"
                >
                  {t('nav_become_seller')}
                </Link>
              </div>
              <div className="pt-3 border-t border-outline-variant flex flex-wrap gap-2">
                {user ? (
                  <>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center py-2 px-4 rounded-md bg-primary text-on-primary text-sm font-medium"
                    >
                      Dashboard ({user.role})
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="py-2 px-4 rounded-md border border-outline text-sm font-medium text-on-surface"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal('login');
                    }}
                    className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
                  >
                    {t('nav_login')}
                  </button>
                )}
              </div>
            </nav>
          )}
        </div>
      </header>
    </div>
  );
}
