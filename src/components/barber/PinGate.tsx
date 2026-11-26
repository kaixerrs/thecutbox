'use client';

import { useState } from 'react';
import type { Barber, Branch, DataMode } from '@/types/cutbox';
import { LockIcon } from '@/components/ui/Icons';

interface PinGateProps {
  branches: Branch[];
  barbers: Barber[];
  mode: DataMode;
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  onUnlock: (barber: Barber) => void;
}

export function PinGate({
  branches,
  barbers,
  mode,
  selectedBranchId,
  onSelectBranch,
  onUnlock,
}: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showDemoPins, setShowDemoPins] = useState(false);

  const activeBarbers = barbers.filter(
    (b) => b.branchId === selectedBranchId && b.isActive,
  );

  const attemptUnlock = (candidatePin: string) => {
    const matched = activeBarbers.find((b) => b.pinCode === candidatePin);
    if (!matched) {
      setError('PIN salah atau kapster tidak aktif di cabang ini.');
      setPin('');
      return;
    }
    setError('');
    setPin('');
    onUnlock(matched);
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = `${pin}${digit}`;
    setPin(next);
    setError('');
    if (next.length === 4) {
      attemptUnlock(next);
    }
  };

  return (
    <div className="mx-auto max-w-[380px] rounded-md border border-[var(--border-subtle)] border-t-2 border-t-[var(--accent-crimson)] bg-[var(--bg-surface)] p-6">
      <div className="flex items-center gap-2.5">
        <LockIcon className="h-5 w-5 text-[var(--accent-crimson-text)]" />
        <h1 className="font-display text-[1.75rem] font-extrabold leading-none text-[var(--text-primary)]">
          MASUK MODE KAPSTER
        </h1>
      </div>
      <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
        Pilih cabang lalu masukkan PIN 4 digit pribadi.
      </p>

      <div className="mt-5">
        <label
          htmlFor="pin-branch-select"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Cabang Bertugas
        </label>
        <select
          id="pin-branch-select"
          value={selectedBranchId}
          onChange={(e) => {
            onSelectBranch(e.target.value);
            setPin('');
            setError('');
          }}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem] font-medium text-[var(--text-primary)]"
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <label
          htmlFor="barber-pin-input"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          PIN 4 Digit
        </label>
        <input
          id="barber-pin-input"
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
            setPin(cleaned);
            setError('');
            if (cleaned.length === 4) attemptUnlock(cleaned);
          }}
          placeholder="••••"
          className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-center text-[1.5rem] font-bold tracking-[0.5em] text-[var(--text-primary)] tabular-nums"
        />
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-[0.8125rem] font-medium text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleDigit(digit)}
            className="h-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[1.125rem] font-bold text-[var(--text-primary)] tabular-nums hover:border-[var(--border-strong)] active:bg-[var(--bg-canvas)] transition-colors"
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setPin('');
            setError('');
          }}
          className="h-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          Hapus
        </button>
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="h-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[1.125rem] font-bold text-[var(--text-primary)] tabular-nums hover:border-[var(--border-strong)] transition-colors"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => attemptUnlock(pin)}
          className="h-14 rounded bg-[var(--accent-crimson)] text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
        >
          Masuk
        </button>
      </div>

      {mode === 'preview' ? (
        <div className="mt-5 border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => setShowDemoPins((prev) => !prev)}
            className="min-h-11 text-[0.8125rem] font-medium text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            {showDemoPins ? 'Sembunyikan daftar PIN Preview' : 'Lihat daftar PIN Preview cabang ini'}
          </button>
          {showDemoPins ? (
            <ul className="mt-2 space-y-1 text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
              {activeBarbers.map((b) => (
                <li key={b.id}>
                  {b.name}: PIN <strong className="text-[var(--text-primary)]">{b.pinCode}</strong>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
