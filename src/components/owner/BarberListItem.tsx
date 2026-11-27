'use client';

import { useState } from 'react';
import type { Barber, Branch } from '@/types/cutbox';

interface BarberListItemProps {
  barber: Barber;
  branches: Branch[];
  isConfirmingDelete: boolean;
  isBusy: boolean;
  onToggle: () => void;
  onStartDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onSaveEdit: (input: { id: string; branchId: string; name: string; pinCode: string }) => Promise<boolean>;
}

export function BarberListItem({
  barber,
  branches,
  isConfirmingDelete,
  isBusy,
  onToggle,
  onStartDelete,
  onCancelDelete,
  onConfirmDelete,
  onSaveEdit,
}: BarberListItemProps) {
  const [editing, setEditing] = useState(false);
  const [editBranchId, setEditBranchId] = useState(barber.branchId);
  const [editName, setEditName] = useState(barber.name);
  const [editPin, setEditPin] = useState(barber.pinCode);

  const branch = branches.find((b) => b.id === barber.branchId);

  const openEdit = () => {
    setEditBranchId(barber.branchId);
    setEditName(barber.name);
    setEditPin(barber.pinCode);
    onCancelDelete();
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSaveEdit({
      id: barber.id,
      branchId: editBranchId,
      name: editName,
      pinCode: editPin,
    });
    if (ok) {
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={handleSave} className="grid gap-2.5 sm:grid-cols-3">
          <select
            aria-label="Cabang kapster"
            value={editBranchId}
            onChange={(e) => setEditBranchId(e.target.value)}
            className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            aria-label="Nama kapster"
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem]"
          />
          <input
            aria-label="PIN 4 digit"
            type="text"
            inputMode="numeric"
            maxLength={4}
            required
            value={editPin}
            onChange={(e) => setEditPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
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
          {barber.name}
        </div>
        <div className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
          {branch?.name ?? '-'} | PIN {barber.pinCode}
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
                barber.isActive
                  ? 'border-[var(--status-success)]/50 text-[var(--status-success)]'
                  : 'border-[var(--border-strong)] text-[var(--text-muted)]'
              }`}
            >
              {barber.isActive ? 'Aktif' : 'Nonaktif'}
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
