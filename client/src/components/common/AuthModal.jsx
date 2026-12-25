import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmail, validatePhone } from '../../utils/format';

export default function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    setAuthModalTab,
    closeAuthModal,
    login,
    registerCustomer,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    preferredCity: '',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(loginForm.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(loginForm);
      showToast(`Welcome back, ${user.fullName}.`, 'success');
      closeAuthModal();
      if (user.role === 'ADMIN') navigate('/admin-dashboard');
      else if (user.role === 'SELLER') navigate('/seller-dashboard');
      else navigate('/customer-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (regForm.fullName.trim().length < 2) return setError('Please enter your full name.');
    if (!validateEmail(regForm.email)) return setError('Please enter a valid email address.');
    if (!validatePhone(regForm.phone)) return setError('Please enter a valid 10-digit mobile number.');
    if (regForm.password.length < 8) return setError('Password must be at least 8 characters.');
    if (regForm.password !== regForm.confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      const user = await registerCustomer(regForm);
      showToast(`Welcome to HerNest Market, ${user.fullName}.`, 'success');
      closeAuthModal();
      navigate('/customer-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      title={authModalTab === 'login' ? 'Sign In to HerNest Market' : 'Create Customer Account'}
      subtitle="Access your orders, wishlist, cart, or Home Maker workspace."
      size="md"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 p-1 rounded-md bg-surface-variant">
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('login');
              setError('');
            }}
            className={`py-2 rounded text-sm font-medium transition-colors ${
              authModalTab === 'login'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('register');
              setError('');
            }}
            className={`py-2 rounded text-sm font-medium transition-colors ${
              authModalTab === 'register'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Customer Register
          </button>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-sm">
            {error}
          </div>
        )}

        {authModalTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="modal-login-email" className="block text-xs font-medium text-on-surface">
                Email Address
              </label>
              <input
                id="modal-login-email"
                type="email"
                required
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="you@example.in"
                className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="modal-login-password" className="block text-xs font-medium text-on-surface">
                Password
              </label>
              <div className="relative">
                <input
                  id="modal-login-password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="p-3 rounded-md bg-surface-variant border border-outline-variant text-xs text-on-surface-variant space-y-1">
              <p className="font-medium text-on-surface flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                Local Seed Demo Accounts
              </p>
              <p>Customer: kavya.reddy@example.in / Customer@12345</p>
              <p>Seller: bhavani.handloom@hernestmarket.in / Seller@12345</p>
              <p>Admin: admin@hernestmarket.in / Admin@12345</p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-on-surface">Full Name *</label>
                <input
                  type="text"
                  required
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  placeholder="Kavya Reddy"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-on-surface">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  placeholder="+91 98480 12345"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-on-surface">Email Address *</label>
              <input
                type="email"
                required
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                placeholder="you@example.in"
                className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-on-surface">Preferred City</label>
              <input
                type="text"
                value={regForm.preferredCity}
                onChange={(e) => setRegForm({ ...regForm, preferredCity: e.target.value })}
                placeholder="Vijayawada, Andhra Pradesh"
                className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-on-surface">Password *</label>
                <input
                  type="password"
                  required
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-on-surface">Confirm Password *</label>
                <input
                  type="password"
                  required
                  value={regForm.confirmPassword}
                  onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{submitting ? 'Creating Account...' : 'Create Customer Account'}</span>
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-outline-variant text-center text-xs text-on-surface-variant">
          Woman home entrepreneur?{' '}
          <Link
            to="/seller-registration"
            onClick={closeAuthModal}
            className="text-primary font-medium hover:underline"
          >
            Register as a Home Maker Seller
          </Link>
        </div>
      </div>
    </Modal>
  );
}
