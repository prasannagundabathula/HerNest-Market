import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import Hero3DCanvas from '../components/home/Hero3DCanvas';
import TiltCard from '../components/home/TiltCard';
import ProductCard from '../components/products/ProductCard';
import ImageWithFallback from '../components/common/ImageWithFallback';
import { ErrorBanner, LoadingCardGrid } from '../components/common/StateViews';

export default function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const heroStageRef = useRef(null);

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, catRes, sellerRes] = await Promise.all([
        api.get('/products?featured=true&limit=8'),
        api.get('/categories'),
        api.get('/sellers'),
      ]);
      setFeaturedProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setSellers((sellerRes.sellers || []).slice(0, 6));
    } catch (err) {
      setError(err.message || 'Unable to load marketplace data. Check that the API server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStageMove = (e) => {
    if (
      !heroStageRef.current ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const rect = heroStageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    heroStageRef.current.style.transform = `rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`;
  };

  const handleStageLeave = () => {
    if (heroStageRef.current) {
      heroStageRef.current.style.transform = 'rotateY(0deg) rotateX(0deg)';
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <div className="flex flex-col">
      {/* 1. 3D INTERACTIVE HERO SECTION */}
      <section
        id="hero-3d"
        className="relative bg-background py-10 sm:py-16 lg:py-20 border-b border-outline-variant overflow-hidden"
      >
        <Hero3DCanvas />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy & Controls */}
            <div className="lg:col-span-6 flex flex-col gap-6 z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface/85 backdrop-blur-md border border-outline-variant shadow-sm self-start">
                <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                <span className="text-xs font-medium text-primary">{t('hero_badge')}</span>
              </div>

              <h1 className="font-display text-[34px] leading-[1.16] sm:text-5xl font-bold text-on-background tracking-tight">
                {t('hero_headline')}
              </h1>

              <p className="text-base text-on-surface-variant max-w-prose leading-relaxed">
                {t('hero_sub')}
              </p>

              {/* Inline Search */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2.5 bg-surface/95 backdrop-blur-md p-2 rounded-lg border border-outline-variant shadow-ambient max-w-xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search pickles, eggless cakes, sarees, jhumkas..."
                    aria-label="Search marketplace products"
                    className="w-full pl-9 pr-3 py-2.5 rounded-md bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/75"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 transition-colors shrink-0"
                >
                  Search
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 transition-colors shadow-md"
                >
                  <span>{t('cta_explore')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/seller-registration"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-surface/90 backdrop-blur-md text-primary border border-primary text-sm font-medium hover:bg-primary-container transition-colors shadow-sm"
                >
                  <span>{t('cta_become_seller')}</span>
                </Link>
              </div>

              {/* Glassmorphism Quick Discovery Strip */}
              <div className="bg-surface/85 backdrop-blur-md rounded-lg border border-outline-variant p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-accent-container text-primary">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-on-surface">
                      Mummidivaram, Vijayawada &amp; Andhra Pradesh
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      Move cursor over the 3D showcase to explore
                    </span>
                  </div>
                </div>
                <Link
                  to="/nearby"
                  className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                >
                  Find Nearby
                </Link>
              </div>
            </div>

            {/* Right: Interactive 3D Floating Product Composition */}
            <div className="lg:col-span-6 stage-3d">
              <div
                ref={heroStageRef}
                onPointerMove={handleStageMove}
                onPointerLeave={handleStageLeave}
                className="relative min-h-[400px] sm:min-h-[480px] rounded-xl bg-surface/55 backdrop-blur-md border border-outline-variant p-6 shadow-ambient-lg preserve-3d transition-transform duration-150 ease-out flex items-center justify-center"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-6 rounded-xl bg-primary-container/50 border border-secondary/40 pointer-events-none"
                />

                {/* Centerpiece */}
                <Link
                  to="/products/rose-pistachio-tea-cake"
                  className="relative z-20 w-52 sm:w-64 rounded-lg bg-surface p-2.5 border border-outline-variant shadow-ambient-lg animate-float-slow preserve-3d block hover:border-primary transition-colors"
                >
                  <ImageWithFallback
                    src="/assets/images/rose-pistachio-cake.png"
                    alt="Decorated homemade rose pistachio cake"
                    className="w-full aspect-square rounded-md"
                    loading="eager"
                  />
                  <div className="pt-2.5 pb-1 px-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-on-surface">Homemade Cakes</span>
                    <span className="text-xs font-semibold text-primary tabular-nums">₹480</span>
                  </div>
                </Link>

                {/* Top-Left Floating */}
                <Link
                  to="/products/konaseema-avakaya-pickle"
                  className="hidden sm:block absolute top-4 left-4 z-30 w-36 rounded-lg bg-surface/95 backdrop-blur-md p-2 border border-outline-variant shadow-ambient animate-float-alt preserve-3d hover:border-primary"
                >
                  <ImageWithFallback
                    src="/assets/images/avakaya-pickle.png"
                    alt="Homemade Konaseema avakaya mango pickle jar"
                    className="w-full aspect-square rounded-md"
                    loading="eager"
                  />
                  <p className="pt-1.5 text-center text-[11px] font-medium text-on-surface">
                    Avakaya Pickles
                  </p>
                </Link>

                {/* Top-Right Floating */}
                <Link
                  to="/products/mangalagiri-cotton-saree"
                  className="hidden sm:block absolute top-6 right-4 z-20 w-36 rounded-lg bg-surface/95 backdrop-blur-md p-2 border border-outline-variant shadow-ambient animate-float-slow preserve-3d hover:border-primary"
                >
                  <ImageWithFallback
                    src="/assets/images/mangalagiri-saree.png"
                    alt="Folded colourful handloom Mangalagiri sarees"
                    className="w-full aspect-square rounded-md"
                    loading="eager"
                  />
                  <p className="pt-1.5 text-center text-[11px] font-medium text-on-surface">
                    Handloom Sarees
                  </p>
                </Link>

                {/* Bottom-Left Floating */}
                <Link
                  to="/products/silk-thread-jhumka-set"
                  className="hidden sm:block absolute bottom-4 left-6 z-30 w-32 rounded-lg bg-surface/95 backdrop-blur-md p-2 border border-outline-variant shadow-ambient animate-float-slow preserve-3d hover:border-primary"
                >
                  <ImageWithFallback
                    src="/assets/images/silk-thread-jhumkas.png"
                    alt="Handmade silk-thread jhumka earrings"
                    className="w-full aspect-square rounded-md"
                    loading="eager"
                  />
                  <p className="pt-1.5 text-center text-[11px] font-medium text-on-surface">
                    Silk Jhumkas
                  </p>
                </Link>

                {/* Bottom-Right Floating */}
                <Link
                  to="/products?category=home-decor-gifts"
                  className="hidden sm:block absolute bottom-4 right-6 z-30 w-36 rounded-lg bg-surface/95 backdrop-blur-md p-2 border border-outline-variant shadow-ambient animate-float-alt preserve-3d hover:border-primary"
                >
                  <ImageWithFallback
                    src="/assets/images/cat-home-decor.png"
                    alt="Handcrafted decorative home gifts"
                    className="w-full aspect-[4/3] rounded-md"
                    loading="eager"
                  />
                  <p className="pt-1.5 text-center text-[11px] font-medium text-on-surface">
                    Artisan Decor
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE 3D PRODUCT SHOWCASE */}
      <section id="products-3d" className="py-12 lg:py-16 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {t('showcase_kicker')}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
                {t('showcase_title')}
              </h2>
              <p className="text-sm text-on-surface-variant max-w-prose">{t('showcase_sub')}</p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline shrink-0"
            >
              <span>View All Products</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {error && <ErrorBanner message={error} onRetry={loadData} />}

          {loading ? (
            <LoadingCardGrid count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {featuredProducts.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} enable3D />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. DIMENSIONAL CATEGORY WORLDS */}
      <section id="categories-3d" className="py-12 lg:py-16 bg-background border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t('categories_kicker')}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-on-background">
              {t('categories_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {categories.map((cat) => (
              <TiltCard key={cat.id} maxTilt={5}>
                <Link
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="group bg-surface rounded-lg border border-outline-variant p-4 shadow-ambient hover:shadow-ambient-lg hover:border-primary/40 transition-all flex items-center gap-4 h-full"
                >
                  <ImageWithFallback
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-24 h-24 rounded-md shadow-sm shrink-0 group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-body text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{cat.description}</p>
                    <span className="text-[11px] font-medium text-primary mt-1 tabular-nums">
                      {cat._count?.products || 0} creations
                    </span>
                  </div>
                </Link>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED VERIFIED HOME MAKERS */}
      {sellers.length > 0 && (
        <section className="py-12 lg:py-16 bg-surface border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Verified Women Entrepreneurs
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
                  Featured Home Makers
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Discover independent kitchens, looms, and craft studios near you.
                </p>
              </div>
              <Link
                to="/nearby"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline shrink-0"
              >
                <span>Explore Nearby Map</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sellers.map((s) => (
                <Link
                  key={s.id}
                  to={`/nearby?seller=${encodeURIComponent(s.slug)}`}
                  className="group bg-background rounded-lg border border-outline-variant p-5 hover:border-primary/50 hover:shadow-ambient transition-all flex flex-col gap-4"
                >
                  <div className="flex items-center gap-4">
                    <ImageWithFallback
                      src={s.profileImageUrl}
                      alt={s.businessName}
                      fallback="/assets/images/woman-entrepreneur-hero.png"
                      className="w-16 h-16 rounded-full border-2 border-secondary shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-body text-base font-semibold text-on-surface group-hover:text-primary truncate">
                          {s.businessName}
                        </h3>
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-label="Verified" />
                      </div>
                      <p className="text-xs text-primary font-medium">{s.businessCategory}</p>
                      <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {s.publicArea}, {s.city}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                    {s.description}
                  </p>
                  <div className="flex items-center justify-between pt-3 border-t border-outline-variant text-xs">
                    <span className="inline-flex items-center gap-1 text-on-surface font-medium tabular-nums">
                      <Star className="w-3.5 h-3.5 text-primary fill-primary" />
                      {Number(s.ratingAvg || 4.8).toFixed(1)}
                    </span>
                    <span className="text-on-surface-variant tabular-nums">
                      {s._count?.products || 0} products listed
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. SELLER EMPOWERMENT SECTION */}
      <section id="empowerment-3d" className="py-14 lg:py-20 bg-primary text-on-primary overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-on-primary/15 text-on-primary text-xs font-medium self-start">
              <Award className="w-3.5 h-3.5" />
              <span>{t('empower_kicker')}</span>
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-on-primary leading-tight">
              {t('empower_title')}
            </h2>
            <p className="text-base text-on-primary/90 max-w-prose leading-relaxed">
              {t('empower_sub')}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/seller-registration"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-surface text-primary text-sm font-medium hover:bg-primary-container transition-colors shadow-lg"
              >
                <span>{t('cta_become_seller')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl bg-surface/10 backdrop-blur-md border border-on-primary/20 p-4 shadow-ambient-lg">
              <ImageWithFallback
                src="/assets/images/woman-entrepreneur-hero.png"
                alt="Woman entrepreneur working from home surrounded by her handmade products"
                className="w-full aspect-[4/3] rounded-lg shadow-md"
              />
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-md bg-surface text-on-surface p-3 shadow-sm">
                  <span className="text-xs font-semibold text-primary block">Zero Shop Rent</span>
                  <span className="text-xs text-on-surface-variant">Sell directly from home</span>
                </div>
                <div className="rounded-md bg-surface text-on-surface p-3 shadow-sm">
                  <span className="text-xs font-semibold text-primary block">Your Schedule</span>
                  <span className="text-xs text-on-surface-variant">Toggle availability anytime</span>
                </div>
                <div className="rounded-md bg-surface text-on-surface p-3 shadow-sm">
                  <span className="text-xs font-semibold text-primary block">Local Trust</span>
                  <span className="text-xs text-on-surface-variant">Verified maker badges</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
