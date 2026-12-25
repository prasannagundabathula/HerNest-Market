import { Link } from 'react-router-dom';
import BrandLogo from '../brand/BrandLogo';

export default function Footer() {
  return (
    <footer className="bg-deep-charcoal text-surface border-t border-outline-variant/20 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-4">
          <BrandLogo inverted subtitle="Every Woman Has a Talent. Every Talent Deserves a Marketplace." />
          <p className="text-sm text-outline max-w-md leading-relaxed">
            A trusted local multi-vendor marketplace connecting talented women home entrepreneurs
            with customers seeking authentic homemade food, handloom textiles, jewellery, and
            handcrafted gifts.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-display text-base font-semibold text-surface">Categories</h4>
          <ul className="space-y-2 text-sm text-outline">
            <li>
              <Link to="/products?category=homemade-food" className="hover:text-accent transition-colors">
                Homemade Food
              </Link>
            </li>
            <li>
              <Link to="/products?category=bakery-desserts" className="hover:text-accent transition-colors">
                Bakery &amp; Desserts
              </Link>
            </li>
            <li>
              <Link to="/products?category=sarees-clothing" className="hover:text-accent transition-colors">
                Sarees &amp; Clothing
              </Link>
            </li>
            <li>
              <Link to="/products?category=handmade-jewellery" className="hover:text-accent transition-colors">
                Handmade Jewellery
              </Link>
            </li>
            <li>
              <Link to="/products?category=home-decor-gifts" className="hover:text-accent transition-colors">
                Home Decor &amp; Gifts
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-display text-base font-semibold text-surface">Marketplace</h4>
          <ul className="space-y-2 text-sm text-outline">
            <li>
              <Link to="/products" className="hover:text-accent transition-colors">
                Explore All Products
              </Link>
            </li>
            <li>
              <Link to="/nearby" className="hover:text-accent transition-colors">
                Nearby Home Makers
              </Link>
            </li>
            <li>
              <Link to="/seller-registration" className="hover:text-accent transition-colors">
                Become a Home Maker
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-accent transition-colors">
                Sign In / Register
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-surface/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-outline">
          <p>© {new Date().getFullYear()} HerNest Market. All rights reserved.</p>
          <p>Privacy-First Discovery: Private residential addresses are never publicly shown.</p>
        </div>
      </div>
    </footer>
  );
}
