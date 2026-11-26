'use client';

import { useState } from 'react';
import type { QueueTicket } from '@/types/cutbox';
import { cancelTicketSchema } from '@/types/schemas';
import { Modal } from '@/components/ui/Modal';

const CANCEL_REASONS = [
  'Pelanggan pergi karena antri lama',
  'Pelanggan tidak merespons saat dipanggil',
  'Salah tekan di Kiosk',
  'Lainnya',
];

interface CancelTicketModalProps {
  ticket: QueueTicket | null;
  barberId: string;
  onClose: () => void;
  onConfirm: (ticketId: string, reason: string) => Promise<void>;
}

function CancelTicketForm({
  ticket,
  barberId,
  onClose,
  onConfirm,
}: {
  ticket: QueueTicket;
  barberId: string;
  onClose: () => void;
  onConfirm: (ticketId: string, reason: string) => Promise<void>;
}) {
  const [reasonCategory, setReasonCategory] = useState(CANCEL_REASONS[0]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = cancelTicketSchema.safeParse({
      ticketId: ticket.id,
      barberId,
      reasonCategory,
      note,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Alasan pembatalan wajib diisi.');
      return;
    }

    const combinedReason = note.trim() ? `${reasonCategory}: ${note.trim()}` : reasonCategory;

    setSubmitting(true);
    try {
      await onConfirm(ticket.id, combinedReason);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan tiket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-[0.875rem] text-[var(--text-muted)]">
        Tiket yang dibatalkan tidak dihapus dari sistem dan akan tercatat di log audit Owner.
      </p>

      <div>
        <label
          htmlFor="cancel-reason-select"
          className="block text-[0.875rem] font-semibold text-[var(--text-primary)]"
        >
          Alasan Pembatalan
        </label>
        <select
          id="cancel-reason-select"
          value={reasonCategory}
          onChange={(e) => setReasonCategory(e.target.value)}
          className="mt-1.5 w-full min-h-[46px] rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
        >
          {CANCEL_REASONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="cancel-note-input"
          className="block text-[0.875rem] font-semibold text-[var(--text-primary)]"
        >
          Keterangan Tambahan (Opsional)
        </label>
        <input
          id="cancel-note-input"
          type="text"
          maxLength={160}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan singkat bila perlu"
          className="mt-1.5 w-full min-h-[46px] rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </div>

      {error ? (
        <p role="alert" className="text-[0.875rem] font-medium text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 font-semibold text-[var(--text-primary)]"
        >
          Kembali
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[46px] flex-1 rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Memproses...' : 'Konfirmasi Batal'}
        </button>
      </div>
    </form>
  );
}

export function CancelTicketModal({
  ticket,
  barberId,
  onClose,
  onConfirm,
}: CancelTicketModalProps) {
  return (
    <Modal
      open={Boolean(ticket)}
      title={ticket ? `Batalkan Tiket ${ticket.ticketCode}` : 'Batalkan Tiket'}
      onClose={onClose}
    >
      {ticket ? (
        <CancelTicketForm
          key={ticket.id}
          ticket={ticket}
          barberId={barberId}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}
