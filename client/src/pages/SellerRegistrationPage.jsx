import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FileUp,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageWithFallback from '../components/common/ImageWithFallback';
import { validateEmail, validatePhone, validatePinCode } from '../utils/format';

const CATEGORY_OPTIONS = [
  'Sarees & Clothing',
  'Bakery & Desserts',
  'Homemade Food',
  'Jewellery & Accessories',
  'Home Decor & Gifts',
  'Daily Meals',
];

export default function SellerRegistrationPage() {
  const { registerSeller, user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    selectedCategories: ['Sarees & Clothing'],
    description: '',
    addressLine: '',
    publicArea: '',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pinCode: '',
    deliveryRadius: 'Within 5 km (Local)',
    fssaiNumber: '',
    womenOwnedConfirmed: true,
  });

  const [profileImage, setProfileImage] = useState(null);
  const [idDocument, setIdDocument] = useState(null);
  const [sampleDocument, setSampleDocument] = useState(null);
  const [productImages, setProductImages] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedApp, setSubmittedApp] = useState(null);

  const toggleCategory = (cat) => {
    setForm((prev) => {
      const exists = prev.selectedCategories.includes(cat);
      const next = exists
        ? prev.selectedCategories.filter((c) => c !== cat)
        : [...prev.selectedCategories, cat];
      return { ...prev, selectedCategories: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) return setError('Please enter founder full name.');
    if (!validateEmail(form.email)) return setError('Please enter a valid email address.');
    if (!validatePhone(form.phone)) return setError('Please enter a valid 10-digit mobile number.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    if (form.businessName.trim().length < 2) return setError('Please enter your business name.');
    if (form.selectedCategories.length === 0)
      return setError('Please select at least one product category.');
    if (form.description.trim().length < 10)
      return setError('Please write at least 10 characters about your craft.');
    if (form.addressLine.trim().length < 5)
      return setError('Please provide your complete residential/studio address.');
    if (!validatePinCode(form.pinCode)) return setError('Please enter a valid 6-digit PIN code.');
    if (!form.womenOwnedConfirmed)
      return setError('Please confirm this business is owned and operated by a woman entrepreneur.');

    const fd = new FormData();
    fd.append('fullName', form.fullName.trim());
    fd.append('email', form.email.trim());
    fd.append('phone', form.phone.trim());
    fd.append('password', form.password);
    fd.append('confirmPassword', form.confirmPassword);
    fd.append('businessName', form.businessName.trim());
    fd.append('businessCategory', form.selectedCategories.join(', '));
    fd.append('description', form.description.trim());
    fd.append('addressLine', form.addressLine.trim());
    fd.append('publicArea', form.publicArea.trim());
    fd.append('city', form.city.trim());
    fd.append('state', form.state.trim());
    fd.append('pinCode', form.pinCode.trim());
    fd.append('deliveryRadius', form.deliveryRadius);
    if (form.fssaiNumber.trim()) fd.append('fssaiNumber', form.fssaiNumber.trim());
    fd.append('womenOwnedConfirmed', String(form.womenOwnedConfirmed));

    if (profileImage) fd.append('profileImage', profileImage);
    if (idDocument) fd.append('idDocument', idDocument);
    if (sampleDocument) fd.append('sampleDocument', sampleDocument);
    productImages.forEach((img) => fd.append('productImages', img));

    setSubmitting(true);
    try {
      const res = await registerSeller(fd);
      setSubmittedApp(res.application);
      showToast('Seller application submitted for admin verification.', 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-background">
      {/* Page Hero Banner (Matching Stitch Seller Registration) */}
      <section className="bg-primary text-on-primary border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-on-primary/15 border border-on-primary/20 text-xs font-medium">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <span>Women Home Entrepreneur Onboarding</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-on-primary leading-tight">
              Register Your Home Business.
            </h1>
            <p className="text-base text-primary-container max-w-2xl leading-relaxed">
              Turn your culinary, textile, jewellery, or craft skills into an independent brand. Only
              women entrepreneurs may register as sellers on HerNest Market.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3 sm:gap-4">
            {[
              { step: 'Step 01', label: 'Business Profile' },
              { step: 'Step 02', label: 'Service Area' },
              { step: 'Step 03', label: 'Verification' },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-surface/10 rounded-lg p-4 border border-on-primary/15"
              >
                <p className="font-display text-lg font-semibold text-on-primary">{item.step}</p>
                <p className="text-xs text-primary-container mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form Column */}
          <div className="lg:col-span-8 space-y-8">
            {submittedApp ? (
              <div className="bg-success-container text-on-success-container rounded-xl p-8 border border-success/25 space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-success shrink-0" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold">
                      Application Submitted Successfully
                    </h2>
                    <p className="text-xs opacity-80">Status: {submittedApp.status}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed">
                  Thank you, <strong>{submittedApp.fullName}</strong>. Your application for{' '}
                  <strong>{submittedApp.businessName}</strong> has been saved to the database and sent
                  to our admin team for verification. Once approved, you can publish products and
                  accept orders directly from your Seller Dashboard.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/seller-dashboard"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90"
                  >
                    <span>View Application Status</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-surface text-on-surface border border-outline text-sm font-medium"
                  >
                    Return to Marketplace
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                {user?.role === 'SELLER' && (
                  <div className="p-4 rounded-lg bg-accent-container text-on-accent-container text-sm flex flex-wrap items-center justify-between gap-3">
                    <span>You are already signed in as a seller ({user.email}).</span>
                    <Link to="/seller-dashboard" className="font-semibold underline">
                      Open Seller Dashboard
                    </Link>
                  </div>
                )}

                {error && (
                  <div role="alert" className="p-4 rounded-md bg-error-container text-on-error-container text-sm">
                    {error}
                  </div>
                )}

                {/* Section 01: Business & Founder Details */}
                <div className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 space-y-6 shadow-ambient">
                  <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                        Section 01
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-on-surface">
                        Business &amp; Founder Details
                      </h2>
                    </div>
                    <UserCheck className="w-6 h-6 text-primary shrink-0" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label htmlFor="business-name" className="block text-xs font-medium text-on-surface">
                        Business / Brand Name *
                      </label>
                      <input
                        id="business-name"
                        type="text"
                        required
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        placeholder="e.g., Annapurna Home Foods"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="founder-name" className="block text-xs font-medium text-on-surface">
                        Founder Full Name (Women Only) *
                      </label>
                      <input
                        id="founder-name"
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="e.g., Smt. Annapurna Devi"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="phone" className="block text-xs font-medium text-on-surface">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98480 12345"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="email" className="block text-xs font-medium text-on-surface">
                        Email Address *
                      </label>
                      <input
                        id="email"
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="founder@yourbrand.in"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="seller-pwd" className="block text-xs font-medium text-on-surface">
                        Password *
                      </label>
                      <input
                        id="seller-pwd"
                        type="password"
                        required
                        minLength={8}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="Minimum 8 characters"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="seller-cpwd" className="block text-xs font-medium text-on-surface">
                        Confirm Password *
                      </label>
                      <input
                        id="seller-cpwd"
                        type="password"
                        required
                        value={form.confirmPassword}
                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="story" className="block text-xs font-medium text-on-surface">
                      Business Description &amp; Craft Story *
                    </label>
                    <textarea
                      id="story"
                      rows={3}
                      required
                      minLength={10}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Share what makes your homemade products special, preparation standards, and experience..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-lg bg-primary-container/60 border border-primary/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.womenOwnedConfirmed}
                      onChange={(e) => setForm({ ...form, womenOwnedConfirmed: e.target.checked })}
                      className="mt-0.5 rounded border-primary text-primary focus:ring-primary"
                    />
                    <span className="text-xs text-on-primary-container leading-relaxed">
                      I confirm this business is owned and operated by a woman entrepreneur from home,
                      in accordance with HerNest Market&apos;s seller charter.
                    </span>
                  </label>
                </div>

                {/* Section 02: Product Categories & Address */}
                <div className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 space-y-6 shadow-ambient">
                  <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                        Section 02
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-on-surface">
                        Categories &amp; Service Area
                      </h2>
                    </div>
                    <LayoutGrid className="w-6 h-6 text-primary shrink-0" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-on-surface">Select Categories You Will Sell *</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {CATEGORY_OPTIONS.map((cat) => {
                        const checked = form.selectedCategories.includes(cat);
                        return (
                          <label
                            key={cat}
                            className={`flex items-center gap-2.5 p-3 rounded-md border cursor-pointer transition-colors ${
                              checked
                                ? 'border-primary bg-primary-container/40'
                                : 'border-outline-variant hover:border-primary'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(cat)}
                              className="rounded border-outline text-primary focus:ring-primary"
                            />
                            <span className="text-xs font-medium text-on-surface">{cat}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="address-line" className="block text-xs font-medium text-on-surface">
                      Complete Address (Kept Private) *
                    </label>
                    <input
                      id="address-line"
                      type="text"
                      required
                      value={form.addressLine}
                      onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                      placeholder="House / Flat No., Street, Landmark"
                      className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="area" className="block text-xs font-medium text-on-surface">
                        Public Neighbourhood *
                      </label>
                      <input
                        id="area"
                        type="text"
                        required
                        value={form.publicArea}
                        onChange={(e) => setForm({ ...form, publicArea: e.target.value })}
                        placeholder="e.g., Benz Circle"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="city" className="block text-xs font-medium text-on-surface">
                        City / Town *
                      </label>
                      <input
                        id="city"
                        type="text"
                        required
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Vijayawada"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="state" className="block text-xs font-medium text-on-surface">
                        State *
                      </label>
                      <input
                        id="state"
                        type="text"
                        required
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        placeholder="Andhra Pradesh"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="pincode" className="block text-xs font-medium text-on-surface">
                        PIN Code *
                      </label>
                      <input
                        id="pincode"
                        type="text"
                        required
                        maxLength={6}
                        value={form.pinCode}
                        onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                        placeholder="520010"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm tabular-nums focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="radius" className="block text-xs font-medium text-on-surface">
                        Delivery Radius
                      </label>
                      <select
                        id="radius"
                        value={form.deliveryRadius}
                        onChange={(e) => setForm({ ...form, deliveryRadius: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
                      >
                        <option>Within 5 km (Local)</option>
                        <option>Within 10 km (City-Wide)</option>
                        <option>Pan-India Courier</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="fssai" className="block text-xs font-medium text-on-surface">
                        FSSAI Number (Optional for Food/Bakery)
                      </label>
                      <input
                        id="fssai"
                        type="text"
                        value={form.fssaiNumber}
                        onChange={(e) => setForm({ ...form, fssaiNumber: e.target.value })}
                        placeholder="14-digit FSSAI registration"
                        className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm tabular-nums focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg bg-surface-variant p-4 flex items-start gap-3">
                    <Lock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      <strong className="text-on-surface">Address Privacy Guarantee:</strong> Only your
                      public neighbourhood area and delivery radius are shown to shoppers. Your exact
                      house or apartment address is protected and never displayed publicly.
                    </p>
                  </div>
                </div>

                {/* Section 03: Uploads & Verification */}
                <div className="bg-surface rounded-xl border border-outline-variant p-6 sm:p-8 space-y-6 shadow-ambient">
                  <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                        Section 03
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-on-surface">
                        Profile Image &amp; Verification Documents
                      </h2>
                    </div>
                    <BadgeCheck className="w-6 h-6 text-primary shrink-0" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="border border-dashed border-outline rounded-lg p-5 text-center space-y-2 hover:border-primary transition-colors">
                      <ImagePlus className="w-7 h-7 text-primary mx-auto" />
                      <p className="text-sm font-semibold text-on-surface">Business Profile Image</p>
                      <p className="text-xs text-on-surface-variant">
                        {profileImage ? profileImage.name : 'JPG, PNG or WebP (max 5 MB)'}
                      </p>
                      <label className="inline-block mt-2 px-4 py-2 rounded-md border border-primary text-primary text-xs font-medium cursor-pointer hover:bg-primary-container transition-colors">
                        <span>Choose Image</span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setProfileImage(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    <div className="border border-dashed border-outline rounded-lg p-5 text-center space-y-2 hover:border-primary transition-colors">
                      <FileUp className="w-7 h-7 text-primary mx-auto" />
                      <p className="text-sm font-semibold text-on-surface">Government Photo ID</p>
                      <p className="text-xs text-on-surface-variant">
                        {idDocument ? idDocument.name : 'Aadhaar, PAN, or Passport (PDF/JPG/PNG)'}
                      </p>
                      <label className="inline-block mt-2 px-4 py-2 rounded-md border border-primary text-primary text-xs font-medium cursor-pointer hover:bg-primary-container transition-colors">
                        <span>Select Document</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setIdDocument(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    <div className="border border-dashed border-outline rounded-lg p-5 text-center space-y-2 hover:border-primary transition-colors">
                      <FileUp className="w-7 h-7 text-primary mx-auto" />
                      <p className="text-sm font-semibold text-on-surface">FSSAI / Craft Certificate</p>
                      <p className="text-xs text-on-surface-variant">
                        {sampleDocument ? sampleDocument.name : 'Optional supporting certificate'}
                      </p>
                      <label className="inline-block mt-2 px-4 py-2 rounded-md border border-outline text-on-surface text-xs font-medium cursor-pointer hover:border-primary transition-colors">
                        <span>Upload File</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setSampleDocument(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    <div className="border border-dashed border-outline rounded-lg p-5 text-center space-y-2 hover:border-primary transition-colors">
                      <ImagePlus className="w-7 h-7 text-primary mx-auto" />
                      <p className="text-sm font-semibold text-on-surface">Sample Product Photos</p>
                      <p className="text-xs text-on-surface-variant">
                        {productImages.length > 0
                          ? `${productImages.length} file(s) selected`
                          : 'Up to 5 photos of your handmade goods'}
                      </p>
                      <label className="inline-block mt-2 px-4 py-2 rounded-md border border-outline text-on-surface text-xs font-medium cursor-pointer hover:border-primary transition-colors">
                        <span>Upload Photos</span>
                        <input
                          type="file"
                          multiple
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setProductImages(Array.from(e.target.files || []).slice(0, 5))}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-outline-variant">
                    <p className="text-xs text-on-surface-variant">
                      Applications are reviewed by the HerNest Admin team within 24-48 hours.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors shrink-0"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{submitting ? 'Submitting...' : 'Submit Seller Application'}</span>
                      {!submitting && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Right Empowerment Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-deep-charcoal text-surface rounded-xl overflow-hidden shadow-ambient-lg">
              <div className="aspect-[4/3] overflow-hidden">
                <ImageWithFallback
                  src="/assets/images/woman-entrepreneur-hero.png"
                  alt="Woman entrepreneur working from home"
                  className="w-full h-full"
                />
              </div>
              <div className="p-6 space-y-3">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                  Why HerNest Market
                </span>
                <h3 className="font-display text-xl font-semibold text-surface">
                  Your Home Is Your First Business Place.
                </h3>
                <p className="text-xs text-outline leading-relaxed">
                  Join a curated community of independent women makers earning directly from their
                  kitchens, looms, and craft tables.
                </p>
              </div>
            </div>

            <div className="bg-surface rounded-xl border border-outline-variant p-6 space-y-4">
              <h3 className="font-display text-xl font-semibold text-on-surface">Seller Benefits</h3>
              <ul className="space-y-3 text-xs text-on-surface-variant leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-on-surface">Zero Shop Rent:</strong> Sell directly from home
                    with zero commercial overhead.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-on-surface">Custom Order Requests:</strong> Accept bespoke
                    cakes, sarees, and gift hampers on your schedule.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-on-surface">Full Availability Control:</strong> Pause orders
                    anytime during family events or peak batches.
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
