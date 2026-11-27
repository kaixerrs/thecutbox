'use client';

import { useState } from 'react';
import type { Branch, BranchServicePrice, Service } from '@/types/cutbox';
import { upsertServiceSchema } from '@/types/schemas';
import { ServiceListItem } from '@/components/owner/ServiceListItem';
import { BranchPriceOverridePanel } from '@/components/owner/BranchPriceOverridePanel';

interface ServicePricePanelProps {
  branches: Branch[];
  services: Service[];
  branchPrices: BranchServicePrice[];
  onAddService: (input: { name: string; defaultPrice: number; durationMinutes: number }) => Promise<void>;
  onUpdateService: (input: {
    id: string;
    name: string;
    defaultPrice: number;
    durationMinutes: number;
  }) => Promise<void>;
  onToggleService: (serviceId: string, isActive: boolean) => Promise<void>;
  onDeleteService: (serviceId: string) => Promise<void>;
  onSetOverride: (branchId: string, serviceId: string, price: number | null) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export function ServicePricePanel({
  branches,
  services,
  branchPrices,
  onAddService,
  onUpdateService,
  onToggleService,
  onDeleteService,
  onSetOverride,
  onFeedback,
}: ServicePricePanelProps) {
  const [serviceName, setServiceName] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [serviceDuration, setServiceDuration] = useState('30');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggle = async (serviceId: string, nextActive: boolean) => {
    setBusyId(serviceId);
    try {
      await onToggleService(serviceId, nextActive);
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal update status layanan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (service: Service) => {
    setBusyId(service.id);
    try {
      await onDeleteService(service.id);
      setConfirmDeleteId(null);
      onFeedback('ok', `Layanan ${service.name} udah dihapus.`);
    } catch (err) {
      setConfirmDeleteId(null);
      onFeedback('err', err instanceof Error ? err.message : 'Gagal hapus layanan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (input: {
    id: string;
    name: string;
    defaultPrice: number;
    durationMinutes: number;
  }): Promise<boolean> => {
    const parsed = upsertServiceSchema.safeParse(input);
    if (!parsed.success || !parsed.data.id) {
      onFeedback('err', parsed.success ? 'Layanan tidak valid.' : parsed.error.issues[0]?.message ?? 'Cek lagi data layanannya.');
      return false;
    }
    setBusyId(input.id);
    try {
      await onUpdateService({
        id: parsed.data.id,
        name: parsed.data.name,
        defaultPrice: parsed.data.defaultPrice,
        durationMinutes: parsed.data.durationMinutes,
      });
      onFeedback('ok', `Layanan ${parsed.data.name} udah diupdate.`);
      return true;
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal update layanan.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = upsertServiceSchema.safeParse({
      name: serviceName,
      defaultPrice: Number(servicePrice || '0'),
      durationMinutes: Number(serviceDuration || '30'),
    });
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Cek lagi data layanannya.');
      return;
    }
    try {
      await onAddService(parsed.data);
      setServiceName('');
      setServicePrice('');
      onFeedback('ok', 'Layanan cukur baru udah ditambah.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal nambah layanan.');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Daftar Cukur &amp; Harga Standar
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
          {services.length === 0 ? (
            <li className="py-4 text-[0.875rem] text-[var(--text-muted)]">
              Belum ada layanan. Tambah dulu dari form di atas.
            </li>
          ) : (
            services.map((srv) => (
              <ServiceListItem
                key={srv.id}
                service={srv}
                isConfirmingDelete={confirmDeleteId === srv.id}
                isBusy={busyId === srv.id}
                onToggle={() => void handleToggle(srv.id, !srv.isActive)}
                onStartDelete={() => setConfirmDeleteId(srv.id)}
                onCancelDelete={() => setConfirmDeleteId(null)}
                onConfirmDelete={() => void handleConfirmDelete(srv)}
                onSaveEdit={handleSaveEdit}
              />
            ))
          )}
        </ul>
      </div>

      <BranchPriceOverridePanel
        branches={branches}
        services={services}
        branchPrices={branchPrices}
        onSetOverride={onSetOverride}
        onFeedback={onFeedback}
      />
    </section>
  );
}
