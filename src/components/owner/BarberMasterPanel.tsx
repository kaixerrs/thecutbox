'use client';

import { useState } from 'react';
import type { Barber, Branch } from '@/types/cutbox';
import { createBarberSchema, updateBarberSchema } from '@/types/schemas';
import { BarberListItem } from '@/components/owner/BarberListItem';

interface BarberMasterPanelProps {
  branches: Branch[];
  barbers: Barber[];
  onCreateBarber: (input: { branchId: string; name: string; pinCode: string }) => Promise<void>;
  onUpdateBarber: (input: { id: string; branchId: string; name: string; pinCode: string }) => Promise<void>;
  onToggleBarber: (barberId: string, isActive: boolean) => Promise<void>;
  onDeleteBarber: (barberId: string) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export function BarberMasterPanel({
  branches,
  barbers,
  onCreateBarber,
  onUpdateBarber,
  onToggleBarber,
  onDeleteBarber,
  onFeedback,
}: BarberMasterPanelProps) {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [name, setName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeBranchId = branches.some((b) => b.id === branchId)
    ? branchId
    : (branches[0]?.id ?? '');

  const handleToggle = async (barberId: string, nextActive: boolean) => {
    setBusyId(barberId);
    try {
      await onToggleBarber(barberId, nextActive);
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal update status kapster.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (barber: Barber) => {
    setBusyId(barber.id);
    try {
      await onDeleteBarber(barber.id);
      setConfirmDeleteId(null);
      onFeedback('ok', `Kapster ${barber.name} udah dihapus.`);
    } catch (err) {
      setConfirmDeleteId(null);
      onFeedback('err', err instanceof Error ? err.message : 'Gagal hapus kapster.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (input: {
    id: string;
    branchId: string;
    name: string;
    pinCode: string;
  }): Promise<boolean> => {
    const parsed = updateBarberSchema.safeParse(input);
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Cek lagi data kapsternya.');
      return false;
    }
    const duplicate = barbers.some(
      (b) =>
        b.id !== parsed.data.id &&
        b.branchId === parsed.data.branchId &&
        b.pinCode === parsed.data.pinCode,
    );
    if (duplicate) {
      onFeedback('err', 'PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
      return false;
    }
    setBusyId(input.id);
    try {
      await onUpdateBarber(parsed.data);
      onFeedback('ok', `Data kapster ${parsed.data.name} udah diupdate.`);
      return true;
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal update data kapster.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createBarberSchema.safeParse({ branchId: activeBranchId, name, pinCode });
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Cek lagi data kapsternya.');
      return;
    }
    const duplicate = barbers.some(
      (b) => b.branchId === parsed.data.branchId && b.pinCode === parsed.data.pinCode,
    );
    if (duplicate) {
      onFeedback('err', 'PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
      return;
    }
    try {
      await onCreateBarber(parsed.data);
      setName('');
      setPinCode('');
      onFeedback('ok', 'Kapster baru udah masuk.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal nambah kapster.');
    }
  };

  return (
    <section>
      <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
        Tim Kapster &amp; PIN
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="new-barber-branch"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Cabang
          </label>
          <select
            id="new-barber-branch"
            value={activeBranchId}
            onChange={(e) => setBranchId(e.target.value)}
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
            htmlFor="new-barber-name"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Nama Kapster
          </label>
          <input
            id="new-barber-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama kapster"
            className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem]"
          />
        </div>
        <div>
          <label
            htmlFor="new-barber-pin"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            PIN (4 Digit)
          </label>
          <input
            id="new-barber-pin"
            type="text"
            inputMode="numeric"
            maxLength={4}
            required
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="7777"
            className="mt-1 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem] tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            className="h-11 rounded bg-[var(--accent-crimson)] px-4 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
          >
            Tambah Kapster
          </button>
        </div>
      </form>

      <ul className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
        {barbers.length === 0 ? (
          <li className="py-4 text-[0.875rem] text-[var(--text-muted)]">
            Belum ada kapster. Tambah dulu dari form di atas.
          </li>
        ) : (
          barbers.map((barber) => (
            <BarberListItem
              key={barber.id}
              barber={barber}
              branches={branches}
              isConfirmingDelete={confirmDeleteId === barber.id}
              isBusy={busyId === barber.id}
              onToggle={() => void handleToggle(barber.id, !barber.isActive)}
              onStartDelete={() => setConfirmDeleteId(barber.id)}
              onCancelDelete={() => setConfirmDeleteId(null)}
              onConfirmDelete={() => void handleConfirmDelete(barber)}
              onSaveEdit={handleSaveEdit}
            />
          ))
        )}
      </ul>
    </section>
  );
}
