'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LockIcon } from '@/components/ui/Icons';

export function OwnerLoginForm() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [usingDefaultPin, setUsingDefaultPin] = useState(false);

  useEffect(() => {
    fetch('/api/owner-auth')
      .then((res) => res.json())
      .then((data: { usingDefaultPin?: boolean }) => {
        if (data.usingDefaultPin) setUsingDefaultPin(true);
      })
      .catch(() => {});
  }, []);

  const submitPin = async (candidatePin: string) => {
    if (!candidatePin.trim()) {
      setError('Masukkan PIN Owner.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/owner-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: candidatePin }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'PIN Owner salah.');
        setPin('');
        return;
      }
      router.push('/owner');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (submitting || pin.length >= 6) return;
    const next = `${pin}${digit}`;
    setPin(next);
    setError('');
    if (next.length === 6) {
      void submitPin(next);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-center bg-[var(--bg-canvas)] px-4 py-8">
      <div className="mx-auto w-full max-w-[380px] rounded-md border border-[var(--border-subtle)] border-t-2 border-t-[var(--accent-crimson)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2.5">
          <LockIcon className="h-5 w-5 text-[var(--accent-crimson-text)]" />
          <h1 className="font-display text-[1.75rem] font-extrabold leading-none text-[var(--text-primary)]">
            PORTAL OWNER THE CUTBOX
          </h1>
        </div>
        <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
          Masukkan PIN Owner untuk memantau omzet, antrian 3 cabang, dan laporan tutup shift.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPin(pin);
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label
              htmlFor="owner-pin-input"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              PIN Owner
            </label>
            <input
              id="owner-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={24}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder="••••••"
              className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-center text-[1.5rem] font-bold tracking-[0.4em] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          {error ? (
            <p role="alert" className="text-[0.8125rem] font-medium text-[var(--status-danger)]">
              {error}
            </p>
          ) : null}

          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={submitting}
                onClick={() => handleDigit(digit)}
                className="h-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[1.125rem] font-bold text-[var(--text-primary)] tabular-nums hover:border-[var(--border-strong)] transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              disabled={submitting}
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
              disabled={submitting}
              onClick={() => handleDigit('0')}
              className="h-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[1.125rem] font-bold text-[var(--text-primary)] tabular-nums hover:border-[var(--border-strong)] transition-colors"
            >
              0
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-14 rounded bg-[var(--accent-crimson)] text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
            >
              {submitting ? '...' : 'Masuk'}
            </button>
          </div>
        </form>

        {usingDefaultPin ? (
          <p className="mt-5 border-t border-[var(--border-subtle)] pt-3 text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
            PIN default lokal: <strong className="text-[var(--text-primary)]">000000</strong>. Ganti lewat{' '}
            <code>OWNER_PIN</code> di <code>.env.local</code> sebelum live.
          </p>
        ) : null}
      </div>
    </div>
  );
}
