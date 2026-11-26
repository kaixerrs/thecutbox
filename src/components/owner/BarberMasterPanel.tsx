'use client';

import { useState } from 'react';
import type { Barber, Branch } from '@/types/cutbox';
import { createBarberSchema } from '@/types/schemas';

interface BarberMasterPanelProps {
  branches: Branch[];
  barbers: Barber[];
  onCreateBarber: (input: { branchId: string; name: string; pinCode: string }) => Promise<void>;
  onToggleBarber: (barberId: string, isActive: boolean) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export function BarberMasterPanel({
  branches,
  barbers,
  onCreateBarber,
  onToggleBarber,
  onFeedback,
}: BarberMasterPanelProps) {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [name, setName] = useState('');
  const [pinCode, setPinCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createBarberSchema.safeParse({ branchId, name, pinCode });
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Periksa data kapster.');
      return;
    }
    try {
      await onCreateBarber(parsed.data);
      setName('');
      setPinCode('');
      onFeedback('ok', 'Kapster baru ditambahkan.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal menambah kapster.');
    }
  };

  return (
    <section>
      <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
        Kelola Kapster &amp; PIN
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
            value={branchId}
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
        {barbers.map((barber) => {
          const branch = branches.find((b) => b.id === barber.branchId);
          return (
            <li key={barber.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <div className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                  {barber.name}
                </div>
                <div className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
                  {branch?.name ?? '-'} | PIN {barber.pinCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onToggleBarber(barber.id, !barber.isActive)}
                className={`h-11 rounded border px-3.5 text-[0.8125rem] font-semibold transition-colors ${
                  barber.isActive
                    ? 'border-[var(--status-success)]/50 text-[var(--status-success)]'
                    : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                }`}
              >
                {barber.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
