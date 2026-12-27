import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function buildDonationUpiUri(params: {
  payeeUpiId: string;
  payeeName: string;
  currency: string;
  note: string;
}): string {
  const query = new URLSearchParams({
    pa: params.payeeUpiId.trim(),
    pn: params.payeeName.trim(),
    cu: params.currency,
    tn: params.note.trim(),
  });
  return `upi://pay?${query.toString().replace(/\+/g, '%20')}`;
}

export function buildHackathonUpiUri(params: {
  payeeUpiId: string;
  payeeName: string;
  amount: number;
  currency: string;
  paymentRef: string;
}): string {
  const query = new URLSearchParams({
    pa: params.payeeUpiId.trim(),
    pn: params.payeeName.trim(),
    am: String(Number(params.amount).toFixed(2)).replace(/\.00$/, ''),
    cu: params.currency,
    tn: params.paymentRef.trim(),
  });
  return `upi://pay?${query.toString().replace(/\+/g, '%20')}`;
}

export function generatePaymentRef(tier: string): string {
  const cleanTier = tier.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `HACK-${cleanTier}-LC${suffix}`;
}

export function generateVerificationId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `LC-${new Date().getFullYear()}-${code}`;
}

export function sanitizeId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isUnder18FromDob(dob: string): boolean {
  if (!dob) return false;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age < 18;
}
