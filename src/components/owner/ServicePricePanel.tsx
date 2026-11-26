'use client';

import { useState } from 'react';
import type { Branch, BranchServicePrice, Service } from '@/types/cutbox';
import { upsertServiceSchema } from '@/types/schemas';
import { formatRupiah } from '@/lib/utils/format';

interface ServicePricePanelProps {
  branches: Branch[];
  services: Service[];
  branchPrices: BranchServicePrice[];
  onAddService: (input: { name: string; defaultPrice: number; durationMinutes: number }) => Promise<void>;
  onToggleService: (serviceId: string, isActive: boolean) => Promise<void>;
  onSetOverride: (branchId: string, serviceId: string, price: number | null) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export function ServicePricePanel({
  branches,
  services,
  branchPrices,
  onAddService,
  onToggleService,
  onSetOverride,
  onFeedback,
}: ServicePricePanelProps) {
  const [serviceName, setServiceName] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [serviceDuration, setServiceDuration] = useState('30');

  const [overrideBranchId, setOverrideBranchId] = useState(branches[0]?.id ?? '');
  const [overrideServiceId, setOverrideServiceId] = useState(services[0]?.id ?? '');
  const [overridePriceText, setOverridePriceText] = useState('');

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = upsertServiceSchema.safeParse({
      name: serviceName,
      defaultPrice: Number(servicePrice || '0'),
      durationMinutes: Number(serviceDuration || '30'),
    });
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Periksa data layanan.');
      return;
    }
    try {
      await onAddService(parsed.data);
      setServiceName('');
      setServicePrice('');
      onFeedback('ok', 'Layanan cukur baru ditambahkan.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal menambah layanan.');
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = overridePriceText.trim() === '' ? null : Number(overridePriceText);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      onFeedback('err', 'Harga khusus harus angka positif atau kosongkan untuk ikut harga standar.');
      return;
    }
    try {
      await onSetOverride(overrideBranchId, overrideServiceId, price);
      setOverridePriceText('');
      onFeedback(
        'ok',
        price === null
          ? 'Harga cabang dikembalikan ke harga standar.'
          : 'Harga khusus cabang disimpan.',
      );
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal menyimpan harga khusus.');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Layanan Cukur &amp; Harga Standar
        </h2>
        <form onSubmit={handleAddService} className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="new-srv-name"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Nama Layanan
            </label>
            <input
              id="new-srv-name"
              type="text"
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="Cukur + Vitamin"
              className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem]"
            />
          </div>
          <div>
            <label
              htmlFor="new-srv-price"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Harga (Rp)
            </label>
            <input
              id="new-srv-price"
              type="number"
              min={0}
              step={1000}
              required
              value={servicePrice}
              onChange={(e) => setServicePrice(e.target.value)}
              placeholder="60000"
              className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="new-srv-dur"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Durasi (Menit)
            </label>
            <input
              id="new-srv-dur"
              type="number"
              min={5}
              max={240}
              required
              value={serviceDuration}
              onChange={(e) => setServiceDuration(e.target.value)}
              className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem] tabular-nums"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="h-11 rounded bg-[var(--accent-crimson)] px-4 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
            >
              Tambah Layanan
            </button>
          </div>
        </form>

        <ul className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
          {services.map((srv) => (
            <li key={srv.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <div className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                  {srv.name}
                </div>
                <div className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
                  {formatRupiah(srv.defaultPrice)} | {srv.durationMinutes} menit
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onToggleService(srv.id, !srv.isActive)}
                className={`h-11 rounded border px-3.5 text-[0.8125rem] font-semibold transition-colors ${
                  srv.isActive
                    ? 'border-[var(--status-success)]/50 text-[var(--status-success)]'
                    : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                }`}
              >
                {srv.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
          Harga Khusus per Cabang (Opsional)
        </h3>
        <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
          Kosongkan harga jika cabang mengikuti harga standar di atas.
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
              value={overrideBranchId}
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
              value={overrideServiceId}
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
    </section>
  );
}
