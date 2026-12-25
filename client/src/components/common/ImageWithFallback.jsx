import { useState } from 'react';
import { resolveImageUrl } from '../../utils/format';

export default function ImageWithFallback({
  src,
  alt,
  fallback = '/assets/images/cat-homemade-food.png',
  className = '',
  loading = 'lazy',
}) {
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const finalSrc = errored ? fallback : resolveImageUrl(src);

  return (
    <div className={`relative overflow-hidden bg-surface-variant ${className}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-surface-variant via-primary-container/50 to-surface-variant animate-pulse"
        />
      )}
      <img
        src={finalSrc}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setErrored(true);
          setLoaded(true);
        }}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
