import type { BranchServicePrice, Service } from '@/types/cutbox';

const JAKARTA_TZ = 'Asia/Jakarta';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTimeWib(isoString: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString));
}

export function formatDateId(isoString: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoString));
}

export function formatDateTimeId(isoString: string): string {
  return `${formatDateId(isoString)} ${formatTimeWib(isoString)}`;
}

export function getTodayDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getEffectiveServicePrice(
  service: Service,
  branchId: string,
  branchPrices: BranchServicePrice[],
): number {
  const override = branchPrices.find(
    (entry) => entry.branchId === branchId && entry.serviceId === service.id,
  );
  return override ? override.price : service.defaultPrice;
}
