'use client';

import { useState } from 'react';
import type { Branch, BranchServicePrice, Service } from '@/types/cutbox';
import { formatRupiah } from '@/lib/utils/format';

interface BranchPriceOverridePanelProps {
  branches: Branch[];
  services: Service[];
  branchPrices: BranchServicePrice[];
  onSetOverride: (branchId: string, serviceId: string, price: number | null) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export function BranchPriceOverridePanel({
  branches,
  services,
  branchPrices,
  onSetOverride,
  onFeedback,
}: BranchPriceOverridePanelProps) {
  const [overrideBranchId, setOverrideBranchId] = useState(branches[0]?.id ?? '');
  const [overrideServiceId, setOverrideServiceId] = useState(services[0]?.id ?? '');
  const [overridePriceText, setOverridePriceText] = useState('');

  const activeBranchId = branches.some((b) => b.id === overrideBranchId)
    ? overrideBranchId
    : (branches[0]?.id ?? '');
  const activeServiceId = services.some((s) => s.id === overrideServiceId)
    ? overrideServiceId
    : (services[0]?.id ?? '');

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeServiceId) {
      onFeedback('err', 'Tambah layanan dulu sebelum atur harga khusus cabang.');
      return;
    }
    const price = overridePriceText.trim() === '' ? null : Number(overridePriceText);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      onFeedback('err', 'Isi angka yang bener ya, atau kosongin buat ikut harga standar.');
      return;
    }
    try {
      await onSetOverride(activeBranchId, activeServiceId, price);
      setOverridePriceText('');
      onFeedback(
        'ok',
        price === null
          ? 'Sip, harga cabang balik ke harga standar.'
          : 'Sip, harga khusus cabang udah kesimpen.',
      );
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal nyimpen harga khusus.');
    }
  };

  return (
    <div className="border-t border-[var(--border-subtle)] pt-5">
      <h3 className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
        Harga Beda per Cabang (Opsional)
      </h3>
      <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
        Kosongin aja kalau cabang ikut harga standar di atas.
      </p>
      <form onSubmit={handleSaveOverride} className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="ovr-branch"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Cabang
          </label>
          <select
            id="ovr-branch"
            value={activeBranchId}
            onChange={(e) => setOverrideBranchId(e.target.value)}
            className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="ovr-service"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Layanan
          </label>
          <select
            id="ovr-service"
            value={activeServiceId}
            onChange={(e) => setOverrideServiceId(e.target.value)}
            className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem]"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="ovr-price"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Harga Khusus (Rp)
          </label>
          <input
            id="ovr-price"
            type="number"
            min={0}
            step={1000}
            value={overridePriceText}
            onChange={(e) => setOverridePriceText(e.target.value)}
            placeholder="Kosong = standar"
            className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem] tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            className="h-11 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
          >
            Simpan Harga Khusus Cabang
          </button>
        </div>
      </form>

      {branchPrices.length > 0 ? (
        <ul className="mt-3 space-y-1 text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
          {branchPrices.map((bp) => {
            const branch = branches.find((b) => b.id === bp.branchId);
            const srv = services.find((s) => s.id === bp.serviceId);
            return (
              <li key={bp.id}>
                {branch?.name} - {srv?.name}:{' '}
                <strong className="text-[var(--text-primary)]">{formatRupiah(bp.price)}</strong>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
