'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LockIcon } from '@/components/ui/Icons';

export function OwnerLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitLogin = async (candidate: string) => {
    if (!candidate.trim()) {
      setError('Masukkan password atau PIN Owner.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/owner-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: candidate }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'Password atau PIN Owner salah.');
        setPassword('');
        return;
      }
      router.push('/owner');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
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
          Masukkan password atau PIN Owner untuk memantau omzet, antrian 3 cabang, dan laporan tutup shift.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitLogin(password);
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="owner-password-input"
                className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
              >
                Password / PIN Owner
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-[0.8125rem] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
            <input
              id="owner-password-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              maxLength={64}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Masukkan password atau PIN"
              className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {error ? (
            <p role="alert" className="text-[0.8125rem] font-medium text-[var(--status-danger)]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded bg-[var(--accent-crimson)] px-4 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Memeriksa...' : 'Masuk Monitor Owner'}
          </button>
        </form>
      </div>
    </div>
  );
}
