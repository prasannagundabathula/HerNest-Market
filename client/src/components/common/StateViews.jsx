import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-on-surface-variant">
      <Loader2 className="w-7 h-7 animate-spin text-primary" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function LoadingCardGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface rounded-lg border border-outline-variant p-3 space-y-3 animate-pulse"
        >
          <div className="w-full aspect-square rounded-md bg-surface-variant" />
          <div className="h-3 w-20 rounded bg-surface-variant" />
          <div className="h-4 w-3/4 rounded bg-surface-variant" />
          <div className="h-3 w-1/2 rounded bg-surface-variant" />
          <div className="flex justify-between items-center pt-2 border-t border-outline-variant">
            <div className="h-5 w-16 rounded bg-surface-variant" />
            <div className="h-8 w-20 rounded bg-surface-variant" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-surface rounded-lg border border-outline-variant">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="font-display text-xl text-on-surface">{title}</h3>
      {description && (
        <p className="text-sm text-on-surface-variant mt-1.5 max-w-md">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-md bg-error-container text-on-error-container border border-error/20"
    >
      <div className="flex items-center gap-2.5 text-sm">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1 rounded bg-error text-on-error text-xs font-medium hover:opacity-90"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
