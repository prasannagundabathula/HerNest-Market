import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';
import TiltCard from '../home/TiltCard';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../../utils/format';

export default function ProductCard({ product, enable3D = true }) {
  const { wishlistIds, toggleWishlist, addToCart } = useCart();
  const isSaved = wishlistIds.has(product.id);
  const primaryImg = product.images?.[0]?.imageUrl || '/assets/images/cat-homemade-food.png';

  const cardBody = (
    <article className="group h-full bg-surface rounded-lg border border-outline-variant shadow-ambient hover:shadow-ambient-lg transition-shadow duration-200 flex flex-col justify-between overflow-hidden">
      <div className="p-3 flex-1 flex flex-col">
        <div className="relative overflow-hidden rounded-md">
          <Link to={`/products/${product.slug || product.id}`} className="block">
            <ImageWithFallback
              src={primaryImg}
              alt={product.name}
              className="w-full aspect-square rounded-md group-hover:scale-105 transition-transform duration-300"
            />
          </Link>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={
              isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
            }
            className={`absolute top-2.5 right-2.5 inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface/95 backdrop-blur-sm border border-outline-variant shadow-sm transition-colors ${
              isSaved ? 'text-primary' : 'text-on-surface hover:text-primary'
            }`}
          >
            <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="pt-3.5 px-1 flex flex-col gap-1.5 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary truncate">
              {product.category?.name || 'Handmade'}
            </span>
            {product.isMadeToOrder ? (
              <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container text-[11px] font-medium shrink-0">
                Made to Order
              </span>
            ) : product.isAvailable && product.stockQuantity > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-medium shrink-0">
                In Stock
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant text-[11px] font-medium shrink-0">
                Out of Stock
              </span>
            )}
          </div>

          <Link to={`/products/${product.slug || product.id}`}>
            <h3 className="font-body text-[15px] font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-on-surface-variant line-clamp-1">
            By {product.seller?.businessName || 'Verified Home Maker'}
          </p>

          {product.ratingCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-on-surface-variant mt-auto pt-1">
              <Star className="w-3.5 h-3.5 text-primary fill-primary" />
              <span className="font-medium text-on-surface tabular-nums">
                {Number(product.ratingAvg).toFixed(1)}
              </span>
              <span className="tabular-nums">({product.ratingCount})</span>
            </div>
          )}
        </div>
      </div>

      <footer className="px-4 pb-4 pt-3 border-t border-outline-variant flex items-center justify-between gap-2 bg-soft-ivory/40">
        <div>
          <span className="text-base font-semibold text-primary tabular-nums block leading-tight">
            {formatINR(product.price)}
          </span>
          {product.unitLabel && (
            <span className="text-[11px] text-on-surface-variant">{product.unitLabel}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => addToCart(product.id, 1)}
          disabled={!product.isAvailable || (!product.isMadeToOrder && product.stockQuantity <= 0)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </footer>
    </article>
  );

  return enable3D ? <TiltCard>{cardBody}</TiltCard> : cardBody;
}
