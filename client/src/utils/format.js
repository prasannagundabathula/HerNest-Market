export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META = {
  PENDING: { label: 'Pending Review', className: 'bg-accent-container text-on-accent-container' },
  ACCEPTED: { label: 'Accepted', className: 'bg-secondary-container text-on-secondary-container' },
  PROCESSING: { label: 'Preparing', className: 'bg-primary-container text-on-primary-container' },
  READY: { label: 'Ready for Dispatch', className: 'bg-secondary-container text-primary' },
  SHIPPED: { label: 'Shipped', className: 'bg-primary-container text-primary' },
  DELIVERED: { label: 'Delivered', className: 'bg-success-container text-on-success-container' },
  CANCELLED: { label: 'Cancelled', className: 'bg-error-container text-on-error-container' },
  REJECTED: { label: 'Declined', className: 'bg-error-container text-on-error-container' },
};

export const APPROVAL_STATUS_META = {
  PENDING: { label: 'Pending Review', className: 'bg-accent-container text-on-accent-container' },
  APPROVED: { label: 'Approved', className: 'bg-success-container text-on-success-container' },
  REJECTED: { label: 'Rejected', className: 'bg-error-container text-on-error-container' },
};

export function resolveImageUrl(url) {
  if (!url) return '/assets/images/cat-homemade-food.png';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return url;
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function validatePinCode(pin) {
  return /^\d{6}$/.test(String(pin || '').trim());
}
