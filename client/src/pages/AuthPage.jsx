import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/brand/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateEmail, validatePhone } from '../utils/format';

export default function AuthPage() {
  const { login, registerCustomer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const [tab, setTab] = useState(searchParams.get('tab') === 'register' ? 'register' : 'login');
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

  const redirectUser = (user) => {
    if (redirect && redirect.startsWith('/')) {
      navigate(redirect);
      return;
    }
    if (user.role === 'ADMIN') navigate('/admin-dashboard');
    else if (user.role === 'SELLER') navigate('/seller-dashboard');
    else navigate('/customer-dashboard');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(loginForm.email)) return setError('Enter a valid email address.');
    setSubmitting(true);
    try {
      const user = await login(loginForm);
      showToast(`Welcome back, ${user.fullName}.`, 'success');
      redirectUser(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (regForm.fullName.trim().length < 2) return setError('Enter your full name.');
    if (!validateEmail(regForm.email)) return setError('Enter a valid email address.');
    if (!validatePhone(regForm.phone)) return setError('Enter a valid 10-digit mobile number.');
    if (regForm.password.length < 8) return setError('Password must be at least 8 characters.');
    if (regForm.password !== regForm.confirmPassword) return setError('Passwords do not match.');
    setSubmitting(true);
    try {
      const user = await registerCustomer(regForm);
      showToast(`Account created. Welcome, ${user.fullName}.`, 'success');
      redirectUser(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-outline-variant shadow-ambient-lg bg-surface">
        {/* Brand Side Panel */}
        <div className="lg:col-span-5 bg-primary text-on-primary p-8 flex flex-col justify-between gap-6">
          <BrandLogo inverted />
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-semibold text-on-primary leading-tight">
              Support Women Home Entrepreneurs.
            </h1>
            <p className="text-sm text-on-primary/85 leading-relaxed">
              Sign in as a Customer, verified Home Maker Seller, or Platform Administrator to manage
              orders, storefronts, and local discovery.
            </p>
          </div>
          <div className="rounded-lg bg-on-primary/10 border border-on-primary/20 p-4 text-xs space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-accent" />
              Local Demo Accounts
            </p>
            <p className="text-on-primary/85">Customer: kavya.reddy@example.in / Customer@12345</p>
            <p className="text-on-primary/85">Seller: bhavani.handloom@hernestmarket.in / Seller@12345</p>
            <p className="text-on-primary/85">Admin: admin@hernestmarket.in / Admin@12345</p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="lg:col-span-7 p-8 space-y-6">
          <div className="grid grid-cols-2 p-1 rounded-md bg-surface-variant">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`py-2 rounded text-sm font-medium transition-colors ${
                tab === 'login' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`py-2 rounded text-sm font-medium transition-colors ${
                tab === 'register'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant'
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

          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface">Email Address</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="you@example.in"
                  className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface">Password</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="+91 98480 12345"
                    className="w-full px-3 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium">Email Address *</label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">Password *</label>
                  <input
                    type="password"
                    required
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    value={regForm.confirmPassword}
                    onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </button>
            </form>
          )}

          <p className="text-center text-xs text-on-surface-variant pt-2 border-t border-outline-variant">
            Want to sell your homemade creations?{' '}
            <Link to="/seller-registration" className="text-primary font-semibold hover:underline">
              Register as a Woman Home Entrepreneur
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
