import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  MessageSquarePlus,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Modal from '../components/common/Modal';
import { ErrorBanner, LoadingSpinner } from '../components/common/StateViews';
import { formatDate, formatINR } from '../utils/format';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const { user, openAuthModal } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [qty, setQty] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  // Custom inquiry modal
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({
    title: '',
    description: '',
    neededByDate: '',
    budgetEstimate: '',
  });
  const [inquirySending, setInquirySending] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/products/${idOrSlug}`);
      setProduct(res.product);
      setSelectedImage(res.product.images?.[0]?.imageUrl || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [idOrSlug]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setReviewSaving(true);
    try {
      await api.post('/reviews', { productId: product.id, rating, comment });
      showToast('Thank you! Your review has been published.', 'success');
      setComment('');
      loadProduct();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReviewSaving(false);
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setInquirySending(true);
    try {
      await api.post('/custom-requests', {
        sellerId: product.seller.id,
        title: inquiryForm.title,
        description: inquiryForm.description,
        neededByDate: inquiryForm.neededByDate || undefined,
        budgetEstimate: inquiryForm.budgetEstimate || undefined,
      });
      showToast('Custom request sent to the Home Maker.', 'success');
      setInquiryOpen(false);
      setInquiryForm({ title: '', description: '', neededByDate: '', budgetEstimate: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setInquirySending(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading creation details..." />;
  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <ErrorBanner message={error || 'Product not found.'} onRetry={loadProduct} />
        <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isSaved = wishlistIds.has(product.id);
  const canBuy = product.isAvailable && (product.isMadeToOrder || product.stockQuantity > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-12">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Images */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl overflow-hidden border border-outline-variant bg-surface p-2 shadow-ambient">
            <ImageWithFallback
              src={selectedImage || product.images?.[0]?.imageUrl}
              alt={product.name}
              className="w-full aspect-square rounded-lg"
              loading="eager"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.imageUrl)}
                  className={`w-20 h-20 rounded-md overflow-hidden border-2 shrink-0 ${
                    selectedImage === img.imageUrl ? 'border-primary' : 'border-outline-variant'
                  }`}
                >
                  <ImageWithFallback src={img.imageUrl} alt={img.altText} className="w-full h-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-medium">
                {product.category?.name}
              </span>
              {product.isMadeToOrder ? (
                <span className="px-2.5 py-1 rounded-full bg-accent-container text-on-accent-container text-xs font-medium">
                  Freshly Made to Order
                </span>
              ) : canBuy ? (
                <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-medium">
                  In Stock ({product.stockQuantity} left)
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-surface-variant text-on-surface-variant text-xs font-medium">
                  Currently Out of Stock
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 text-sm text-on-surface-variant">
              {product.ratingCount > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-on-surface tabular-nums">
                  <Star className="w-4 h-4 text-primary fill-primary" />
                  {Number(product.ratingAvg).toFixed(1)} ({product.ratingCount} reviews)
                </span>
              )}
              <span>Unit: {product.unitLabel}</span>
            </div>
          </div>

          <div className="text-3xl font-semibold text-primary tabular-nums">
            {formatINR(product.price)}
          </div>

          <p className="text-sm text-on-surface-variant leading-relaxed">{product.description}</p>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label htmlFor="custom-note" className="block text-xs font-medium text-on-surface">
              Special Note / Customization (Optional)
            </label>
            <input
              id="custom-note"
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g., Less spicy, eggless message, blouse fall & pico..."
              className="w-full px-3.5 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-outline rounded-md bg-surface">
              <button
                type="button"
                onClick={() => setQty((v) => Math.max(1, v - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 hover:bg-surface-variant text-on-surface"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((v) =>
                    product.isMadeToOrder ? Math.min(25, v + 1) : Math.min(product.stockQuantity, v + 1)
                  )
                }
                aria-label="Increase quantity"
                className="p-2.5 hover:bg-surface-variant text-on-surface"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!canBuy}
              onClick={() => addToCart(product.id, qty, customNote)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`p-3 rounded-md border transition-colors ${
                isSaved
                  ? 'border-primary bg-primary-container text-primary'
                  : 'border-outline bg-surface text-on-surface hover:border-primary'
              }`}
            >
              <Heart className="w-5 h-5" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Maker Trust Card */}
          <div className="bg-surface rounded-lg border border-outline-variant p-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <ImageWithFallback
                  src={product.seller?.profileImageUrl}
                  alt={product.seller?.businessName}
                  fallback="/assets/images/woman-entrepreneur-hero.png"
                  className="w-12 h-12 rounded-full border border-secondary shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-body text-sm font-semibold text-on-surface truncate">
                      {product.seller?.businessName}
                    </h2>
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                  </div>
                  <p className="text-xs text-on-surface-variant flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {product.seller?.publicArea}, {product.seller?.city}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInquiryOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-primary text-primary text-xs font-medium hover:bg-primary-container shrink-0"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Custom Request
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Delivery Area: {product.seller?.deliveryRadius}. Private residential street address is
              kept confidential for Home Maker safety.
            </p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-outline-variant">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Customer Reviews ({product.reviews?.length || 0})
          </h2>
          {product.reviews?.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              No reviews yet. Be the first to share your experience with this creation.
            </p>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-surface rounded-lg border border-outline-variant p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-on-surface">
                        {rev.user?.fullName}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[10px] font-medium">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-on-surface-variant">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'text-primary fill-primary' : 'text-outline-variant'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-on-surface-variant">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-surface rounded-lg border border-outline-variant p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-semibold text-on-surface">Write a Review</h3>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-on-surface">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRating(starVal)}
                    aria-label={`Rate ${starVal} stars`}
                    className="p-1"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        starVal <= rating ? 'text-primary fill-primary' : 'text-outline'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rev-comment" className="block text-xs font-medium text-on-surface">
                Your Review
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                required
                minLength={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you liked about the quality, taste, or craftsmanship..."
                className="w-full px-3.5 py-2.5 rounded-md border border-outline text-sm focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={reviewSaving}
              className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {reviewSaving ? 'Publishing...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      <Modal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title={`Custom Order for ${product.seller?.businessName}`}
        subtitle="Request bespoke flavours, sizes, bridal colour matching, or bulk gift hampers."
      >
        <form onSubmit={handleInquirySubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium">Request Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={inquiryForm.title}
              onChange={(e) => setInquiryForm({ ...inquiryForm, title: e.target.value })}
              placeholder="e.g., Festive Return Gift Hamper (15 Boxes)"
              className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium">Details *</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={inquiryForm.description}
              onChange={(e) => setInquiryForm({ ...inquiryForm, description: e.target.value })}
              placeholder="Describe preferences, colours, flavours, quantities..."
              className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium">Needed By</label>
              <input
                type="date"
                value={inquiryForm.neededByDate}
                onChange={(e) => setInquiryForm({ ...inquiryForm, neededByDate: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium">Budget Estimate (₹)</label>
              <input
                type="number"
                min="100"
                value={inquiryForm.budgetEstimate}
                onChange={(e) => setInquiryForm({ ...inquiryForm, budgetEstimate: e.target.value })}
                placeholder="3500"
                className="w-full px-3 py-2 rounded-md border border-outline text-sm focus:border-primary"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={inquirySending}
            className="w-full py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
          >
            {inquirySending ? 'Sending Request...' : 'Send Custom Inquiry'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
