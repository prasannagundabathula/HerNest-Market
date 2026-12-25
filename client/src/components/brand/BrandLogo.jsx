export default function BrandLogo({
  subtitle = 'Her Home. Her Talent. Her Business.',
  inverted = false,
  compact = false,
  className = '',
}) {
  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      <span
        className={`inline-flex items-center justify-center shrink-0 rounded-md shadow-sm ${
          compact ? 'w-9 h-9' : 'w-10 h-10'
        } ${inverted ? 'bg-soft-ivory text-primary' : 'bg-primary text-on-primary'}`}
      >
        <svg
          className={compact ? 'w-6 h-6' : 'w-7 h-7'}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 22.5L24 10.5L38 22.5"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 21V36.5C15 37.88 16.12 39 17.5 39H30.5C31.88 39 33 37.88 33 36.5V21"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 34C20.6 31.3 18.6 29 18.6 26.3C18.6 24.3 20.1 22.9 21.8 22.9C22.9 22.9 23.6 23.5 24 24.2C24.4 23.5 25.1 22.9 26.2 22.9C27.9 22.9 29.4 24.3 29.4 26.3C29.4 29 27.4 31.3 24 34Z"
            fill={inverted ? '#783B59' : '#F4C7AE'}
          />
          <path
            d="M19.8 18.8C22.4 17.5 25.6 17.5 28.2 18.8"
            stroke={inverted ? '#DFA9B8' : '#DFA9B8'}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="24" cy="14.5" r="1.7" fill={inverted ? '#783B59' : '#F4C7AE'} />
        </svg>
      </span>
      <div className="flex flex-col min-w-0">
        <span
          className={`font-display font-bold leading-none whitespace-nowrap ${
            compact ? 'text-lg' : 'text-xl'
          } ${inverted ? 'text-surface' : 'text-primary'}`}
        >
          HerNest Market
        </span>
        {subtitle && (
          <span
            className={`hidden sm:block text-[11px] font-medium mt-1 whitespace-nowrap truncate ${
              inverted ? 'text-secondary-container/90' : 'text-on-surface-variant'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
