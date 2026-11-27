'use client';

import { useState } from 'react';
import type { Service } from '@/types/cutbox';
import { formatRupiah } from '@/lib/utils/format';

interface ServiceListItemProps {
  service: Service;
  isConfirmingDelete: boolean;
  isBusy: boolean;
  onToggle: () => void;
  onStartDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onSaveEdit: (input: {
    id: string;
    name: string;
    defaultPrice: number;
    durationMinutes: number;
  }) => Promise<boolean>;
}

export function ServiceListItem({
  service,
  isConfirmingDelete,
  isBusy,
  onToggle,
  onStartDelete,
  onCancelDelete,
  onConfirmDelete,
  onSaveEdit,
}: ServiceListItemProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(service.name);
  const [editPrice, setEditPrice] = useState(String(service.defaultPrice));
  const [editDuration, setEditDuration] = useState(String(service.durationMinutes));

  const openEdit = () => {
    setEditName(service.name);
    setEditPrice(String(service.defaultPrice));
    setEditDuration(String(service.durationMinutes));
    onCancelDelete();
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSaveEdit({
      id: service.id,
      name: editName,
      defaultPrice: Number(editPrice || '0'),
      durationMinutes: Number(editDuration || '30'),
    });
    if (ok) {
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={handleSave} className="grid gap-2.5 sm:grid-cols-3">
          <input
            aria-label="Nama layanan"
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem]"
          />
          <input
            aria-label="Harga standar"
            type="number"
            min={0}
            step={1000}
            required
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem] tabular-nums"
          />
          <input
            aria-label="Durasi menit"
            type="number"
            min={5}
            max={240}
            required
            value={editDuration}
            onChange={(e) => setEditDuration(e.target.value)}
            className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem] tabular-nums"
          />
          <div className="sm:col-span-3 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isBusy}
              className="h-11 rounded bg-[var(--accent-crimson)] px-4 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors disabled:opacity-50"
            >
              Simpan
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setEditing(false)}
              className="h-11 rounded border border-[var(--border-strong)] px-4 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Batal
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
          {service.name}
        </div>
        <div className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
          {formatRupiah(service.defaultPrice)} | {service.durationMinutes} menit
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isConfirmingDelete ? (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={onConfirmDelete}
              className="h-11 rounded bg-[var(--accent-crimson)] px-3.5 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors disabled:opacity-50"
            >
              Yakin
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onCancelDelete}
              className="h-11 rounded border border-[var(--border-strong)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              Batal
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={openEdit}
              className="h-11 rounded border border-[var(--border-strong)] px-3 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onToggle}
              className={`h-11 rounded border px-3.5 text-[0.8125rem] font-semibold transition-colors ${
                service.isActive
                  ? 'border-[var(--status-success)]/50 text-[var(--status-success)]'
                  : 'border-[var(--border-strong)] text-[var(--text-muted)]'
              }`}
            >
              {service.isActive ? 'Aktif' : 'Nonaktif'}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onStartDelete}
              className="h-11 rounded border border-[var(--border-strong)] px-3 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)] transition-colors"
            >
              Hapus
            </button>
          </>
        )}
      </div>
    </li>
  );
}
