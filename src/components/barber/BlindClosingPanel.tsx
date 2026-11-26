'use client';

import { useState } from 'react';
import { blindClosingSchema } from '@/types/schemas';
import { CheckIcon } from '@/components/ui/Icons';

interface BlindClosingPanelProps {
  branchId: string;
  branchName: string;
  barberId: string;
  barberName: string;
  onSubmitClosing: (payload: {
    branchId: string;
    barberId: string;
    actualCash: number;
    reportedQris: number;
    notes: string;
  }) => Promise<void>;
}

export function BlindClosingPanel({
  branchId,
  branchName,
  barberId,
  barberName,
  onSubmitClosing,
}: BlindClosingPanelProps) {
  const [actualCashText, setActualCashText] = useState('');
  const [reportedQrisText, setReportedQrisText] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = blindClosingSchema.safeParse({
      branchId,
      barberId,
      actualCash: Number(actualCashText || '0'),
      reportedQris: Number(reportedQrisText || '0'),
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa angka tutup shift.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitClosing(parsed.data);
      setSubmittedAt(
        new Intl.DateTimeFormat('id-ID', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date()),
      );
      setActualCashText('');
      setReportedQrisText('0');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim laporan tutup shift.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-xl rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
        Tutup Shift Buta ({branchName})
      </h2>
      <p className="mt-1.5 text-[0.9375rem] text-[var(--text-muted)]">
        Hitung uang tunai fisik di laci lalu masukkan angkanya di bawah. Sistem tidak menampilkan
        ekspektasi kas di layar ini; Owner langsung menerima perbandingan selisihnya.
      </p>

      {submittedAt ? (
        <div className="mt-4 flex items-start gap-3 rounded border border-[var(--status-success)]/50 bg-[var(--bg-elevated)] p-4 text-[var(--status-success)]">
          <CheckIcon className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-[0.9375rem] text-[var(--text-primary)]">
            Laporan tutup shift atas nama <strong>{barberName}</strong> terkirim pada pukul{' '}
            {submittedAt} WIB dan sudah masuk ke Dashboard Owner.
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="closing-cash-input"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Total Uang Tunai (Cash) Fisik di Laci (Rp)
          </label>
          <input
            id="closing-cash-input"
            type="number"
            min={0}
            step={1000}
            required
            value={actualCashText}
            onChange={(e) => setActualCashText(e.target.value)}
            placeholder="Contoh: 250000"
            className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-semibold text-[var(--text-primary)] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="closing-qris-input"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Total QRIS Menurut Catatan / Mutasi Shift (Rp)
          </label>
          <input
            id="closing-qris-input"
            type="number"
            min={0}
            step={1000}
            value={reportedQrisText}
            onChange={(e) => setReportedQrisText(e.target.value)}
            placeholder="0"
            className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-semibold text-[var(--text-primary)] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="closing-notes-input"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Catatan Shift (Opsional)
          </label>
          <textarea
            id="closing-notes-input"
            rows={3}
            maxLength={240}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Uang pas, tidak ada kembalian kurang."
            className="mt-1.5 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[0.9375rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
          className="inline-flex h-12 w-full items-center justify-center rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Mengirim Laporan...' : 'Kirim Laporan Tutup Shift'}
        </button>
      </form>
    </section>
  );
}
