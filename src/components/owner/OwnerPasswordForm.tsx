'use client';

import { useState } from 'react';
import { CheckIcon } from '@/components/ui/Icons';

export function OwnerPasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.trim().length < 4) {
      setError('Password baru minimal 4 karakter ya.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Password barunya nggak sama, coba cek lagi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/owner-auth', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal ganti password.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Sip, password udah keganti. Login berikutnya pake yang baru ya.');
    } catch {
      setError('Server lagi susah dihubungin, coba lagi ya.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 max-w-md space-y-4">
      <div>
        <label
          htmlFor="current-owner-password"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Password Sekarang
        </label>
        <input
          id="current-owner-password"
          type="password"
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.9375rem] text-[var(--text-primary)]"
        />
      </div>

      <div>
        <label
          htmlFor="new-owner-password"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Password Baru (Min. 4 Karakter)
        </label>
        <input
          id="new-owner-password"
          type="password"
          required
          minLength={4}
          maxLength={64}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.9375rem] text-[var(--text-primary)]"
        />
      </div>

      <div>
        <label
          htmlFor="confirm-owner-password"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Ulangi Password / PIN Baru
        </label>
        <input
          id="confirm-owner-password"
          type="password"
          required
          minLength={4}
          maxLength={64}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.9375rem] text-[var(--text-primary)]"
        />
      </div>

      {error ? (
        <p role="alert" className="text-[0.8125rem] font-medium text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-start gap-2 border-l-2 border-[var(--status-success)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[0.8125rem] text-[var(--status-success)]"
        >
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="h-11 rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
      >
        {submitting ? 'Lagi nyimpen...' : 'Simpan Password'}
      </button>
    </form>
  );
}
