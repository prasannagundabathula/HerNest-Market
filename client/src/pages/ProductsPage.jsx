import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/products/ProductCard';
import { EmptyState, ErrorBanner, LoadingCardGrid } from '../components/common/StateViews';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';

  const [localQ, setLocalQ] = useState(q);
  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);

  useEffect(() => {
    setLocalQ(q);
  }, [q]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q);
      if (category && category !== 'all') qs.set('category', category);
      if (sort) qs.set('sort', sort);
      if (minPrice) qs.set('minPrice', minPrice);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (inStock) qs.set('inStock', 'true');
      const res = await api.get(`/products?${qs.toString()}`);
      setProducts(res.products || []);
      setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [q, category, sort, minPrice, maxPrice, inStock]);

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === false || v === 'all') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam({ q: localQ.trim() });
  };

  const handlePriceApply = () => {
    updateParam({ minPrice: localMin.trim(), maxPrice: localMax.trim() });
  };

  const clearAll = () => {
    setLocalQ('');
    setLocalMin('');
    setLocalMax('');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-variant pb-6">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            Curated Marketplace
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Explore Homemade Creations
          </h1>
          <p className="text-sm text-on-surface-variant tabular-nums">
            Showing {products.length} of {pagination.total} verified listings
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localQ}
              onChange={(e) => setLocalQ(e.target.value)}
              placeholder="Search products or makers..."
              className="w-full pl-9 pr-3 py-2.5 rounded-md border border-outline bg-surface text-sm focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-md bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 shrink-0"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParam({ category: 'all' })}
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
            category === 'all'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => updateParam({ category: cat.slug })}
            className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              category === cat.slug
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filters & Sort Bar */}
      <div className="bg-surface rounded-lg border border-outline-variant p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface">
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
            Price (₹)
          </span>
          <input
            type="number"
            min="0"
            value={localMin}
            onChange={(e) => setLocalMin(e.target.value)}
            placeholder="Min"
            className="w-24 px-2.5 py-1.5 rounded border border-outline text-xs tabular-nums focus:border-primary"
          />
          <span className="text-xs text-on-surface-variant">to</span>
          <input
            type="number"
            min="0"
            value={localMax}
            onChange={(e) => setLocalMax(e.target.value)}
            placeholder="Max"
            className="w-24 px-2.5 py-1.5 rounded border border-outline text-xs tabular-nums focus:border-primary"
          />
          <button
            type="button"
            onClick={handlePriceApply}
            className="px-3 py-1.5 rounded bg-surface-variant text-primary text-xs font-medium hover:bg-primary-container"
          >
            Apply
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-on-surface cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateParam({ inStock: e.target.checked })}
              className="rounded border-outline text-primary focus:ring-primary"
            />
            In Stock Only
          </label>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateParam({ sort: e.target.value })}
            aria-label="Sort products"
            className="px-3 py-1.5 rounded border border-outline bg-surface text-xs font-medium focus:border-primary"
          >
            <option value="newest">Sort: Featured &amp; Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
            <option value="name">Alphabetical</option>
          </select>

          {(q || category !== 'all' || minPrice || maxPrice || inStock) && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 text-xs font-medium text-error hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchProducts} />}

      {loading ? (
        <LoadingCardGrid count={8} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching creations found"
          description="Try adjusting your category, search keyword, or price filter to discover more handmade products."
          action={
            <button
              type="button"
              onClick={clearAll}
              className="px-5 py-2 rounded-md bg-primary text-on-primary text-sm font-medium"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} enable3D />
          ))}
        </div>
      )}
    </div>
  );
}
