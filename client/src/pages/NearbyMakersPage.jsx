import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import api from '../services/api';
import ImageWithFallback from '../components/common/ImageWithFallback';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/common/StateViews';
import { formatINR } from '../utils/format';

export default function NearbyMakersPage() {
  const [searchParams] = useSearchParams();
  const [sellers, setSellers] = useState([]);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [sellerDetail, setSellerDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [city, setCity] = useState('all');
  const [query, setQuery] = useState('');

  const loadSellers = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (city !== 'all') qs.set('city', city);
      if (query.trim()) qs.set('q', query.trim());
      const res = await api.get(`/sellers?${qs.toString()}`);
      const list = res.sellers || [];
      setSellers(list);

      const paramSlug = searchParams.get('seller');
      const initial = list.find((s) => s.slug === paramSlug) || list[0] || null;
      if (initial) {
        setSelectedSeller(initial);
      } else {
        setSelectedSeller(null);
        setSellerDetail(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSellers();
  }, [city]);

  useEffect(() => {
    if (!selectedSeller?.slug) return;
    api
      .get(`/sellers/${selectedSeller.slug}`)
      .then((res) => setSellerDetail(res.seller))
      .catch(() => setSellerDetail(null));
  }, [selectedSeller?.slug]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadSellers();
  };

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const lat = selectedSeller?.latitude || 16.5062;
  const lng = selectedSeller?.longitude || 80.648;

  const mapEmbedUrl = mapsApiKey
    ? `https://www.google.com/maps/embed/v1/view?key=${mapsApiKey}&center=${lat},${lng}&zoom=13`
    : `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.08},${lat - 0.06},${
        lng + 0.08
      },${lat + 0.06}&layer=mapnik&marker=${lat},${lng}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-variant pb-6">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            Local Discovery
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Nearby Home Makers
          </h1>
          <p className="text-sm text-on-surface-variant">
            Support verified women entrepreneurs in your neighbourhood. Only approximate service areas
            are shown.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter by city"
            className="px-3 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
          >
            <option value="all">All Cities</option>
            <option value="Vijayawada">Vijayawada</option>
            <option value="Mummidivaram">Mummidivaram</option>
            <option value="Rajahmundry">Rajahmundry</option>
            <option value="Kakinada">Kakinada</option>
            <option value="Visakhapatnam">Visakhapatnam</option>
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search maker or area..."
              className="pl-9 pr-3 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary w-52"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium"
          >
            Find
          </button>
        </form>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadSellers} />}

      {loading ? (
        <LoadingSpinner label="Finding nearby Home Makers..." />
      ) : sellers.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No Home Makers found in this area"
          description="Try switching to All Cities or broadening your search term."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Maker Directory */}
          <div className="lg:col-span-5 space-y-4">
            {sellers.map((s) => {
              const active = selectedSeller?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSeller(s)}
                  className={`w-full text-left p-4 rounded-lg border transition-all flex items-start gap-4 ${
                    active
                      ? 'bg-primary-container/50 border-primary shadow-ambient'
                      : 'bg-surface border-outline-variant hover:border-primary/50'
                  }`}
                >
                  <ImageWithFallback
                    src={s.profileImageUrl}
                    alt={s.businessName}
                    fallback="/assets/images/woman-entrepreneur-hero.png"
                    className="w-16 h-16 rounded-full border border-secondary shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-body text-sm font-semibold text-on-surface truncate">
                        {s.businessName}
                      </h2>
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                    </div>
                    <p className="text-xs font-medium text-primary">{s.businessCategory}</p>
                    <p className="text-xs text-on-surface-variant flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {s.publicArea}, {s.city} ({s.deliveryRadius})
                      </span>
                    </p>
                    <div className="flex items-center gap-3 pt-1 text-[11px] text-on-surface-variant">
                      <span className="inline-flex items-center gap-1 text-on-surface font-medium tabular-nums">
                        <Star className="w-3 h-3 text-primary fill-primary" />
                        {Number(s.ratingAvg || 4.8).toFixed(1)}
                      </span>
                      <span className="tabular-nums">{s._count?.products || 0} products</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Map & Selected Maker Showcase */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-surface rounded-lg border border-outline-variant overflow-hidden shadow-ambient">
              <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between gap-2 bg-soft-ivory">
                <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  Approximate Service Area: {selectedSeller?.publicArea}, {selectedSeller?.city}
                </span>
                <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-success" />
                  Privacy Protected
                </span>
              </div>
              <div className="w-full h-72 bg-surface-variant">
                <iframe
                  title="Nearby Home Maker Service Area Map"
                  src={mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            </div>

            {sellerDetail && (
              <div className="bg-surface rounded-lg border border-outline-variant p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-on-surface">
                      {sellerDetail.businessName}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      Founded by {sellerDetail.user?.fullName} · {sellerDetail.city},{' '}
                      {sellerDetail.state}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium self-start ${
                      sellerDetail.isAcceptingOrders
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-accent-container text-on-accent-container'
                    }`}
                  >
                    {sellerDetail.isAcceptingOrders ? 'Accepting Orders' : 'Orders Paused'}
                  </span>
                </div>

                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {sellerDetail.description}
                </p>

                {sellerDetail.products?.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-outline-variant">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Creations by this Home Maker
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {sellerDetail.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/products/${p.slug}`}
                          className="flex items-center gap-3 p-2.5 rounded-md border border-outline-variant hover:border-primary transition-colors"
                        >
                          <ImageWithFallback
                            src={p.images?.[0]?.imageUrl}
                            alt={p.name}
                            className="w-14 h-14 rounded shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate">
                              {p.name}
                            </p>
                            <p className="text-xs font-medium text-primary tabular-nums">
                              {formatINR(p.price)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
