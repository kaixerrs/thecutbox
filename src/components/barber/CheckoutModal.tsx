'use client';

import { useState } from 'react';
import type {
  BranchServicePrice,
  PaymentMethod,
  QueueTicket,
  Service,
} from '@/types/cutbox';
import { completeCheckoutSchema } from '@/types/schemas';
import { formatRupiah, getEffectiveServicePrice } from '@/lib/utils/format';
import { Modal } from '@/components/ui/Modal';
import { CashIcon, CheckIcon, QrisIcon } from '@/components/ui/Icons';

interface CheckoutModalProps {
  ticket: QueueTicket | null;
  branchId: string;
  barberId: string;
  services: Service[];
  branchPrices: BranchServicePrice[];
  onClose: () => void;
  onConfirm: (payload: {
    ticketId: string;
    branchId: string;
    barberId: string;
    paymentMethod: PaymentMethod;
    qrisReference: string;
    serviceIds: string[];
  }) => Promise<void>;
}

function CheckoutForm({
  ticket,
  branchId,
  barberId,
  activeServices,
  branchPrices,
  onClose,
  onConfirm,
}: {
  ticket: QueueTicket;
  branchId: string;
  barberId: string;
  activeServices: Service[];
  branchPrices: BranchServicePrice[];
  onClose: () => void;
  onConfirm: CheckoutModalProps['onConfirm'];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    activeServices[0] ? [activeServices[0].id] : [],
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [qrisReference, setQrisReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleService = (serviceId: string) => {
    setSelectedIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId],
    );
  };

  const totalAmount = selectedIds.reduce((sum, id) => {
    const srv = activeServices.find((s) => s.id === id);
    if (!srv) return sum;
    return sum + getEffectiveServicePrice(srv, branchId, branchPrices);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = completeCheckoutSchema.safeParse({
      ticketId: ticket.id,
      branchId,
      barberId,
      paymentMethod,
      qrisReference,
      serviceIds: selectedIds,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa isian pembayaran.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(parsed.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <div className="mb-2 text-[0.9375rem] font-semibold text-[var(--text-primary)]">
          Pilih Layanan
        </div>
        {activeServices.length === 0 ? (
          <div className="rounded border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 px-4 py-3 text-[0.875rem] text-[var(--status-warning)]">
            Belum ada layanan aktif. Minta Owner tambah layanan dulu di halaman Pengaturan.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {activeServices.map((srv) => {
              const checked = selectedIds.includes(srv.id);
              const price = getEffectiveServicePrice(srv, branchId, branchPrices);
              return (
                <label
                  key={srv.id}
                  className={`min-w-0 flex min-h-[64px] flex-col justify-between gap-1.5 rounded border p-3 transition-colors ${
                    checked
                      ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/15'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(srv.id)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent-crimson)]"
                    />
                    <span className="text-[0.8125rem] sm:text-[0.9375rem] font-medium leading-snug text-[var(--text-primary)]">
                      {srv.name}
                    </span>
                  </div>
                  <span className="pl-7 text-[0.8125rem] font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatRupiah(price)}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 text-[0.9375rem] font-semibold text-[var(--text-primary)]">
          Bayar Pake Apa?
        </div>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Metode pembayaran">
          <button
            type="button"
            role="radio"
            aria-checked={paymentMethod === 'cash'}
            onClick={() => setPaymentMethod('cash')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded border px-4 py-2.5 font-semibold transition-colors ${
              paymentMethod === 'cash'
                ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/15 text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            }`}
          >
            <CashIcon className="h-5 w-5" />
            Cash (Tunai)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={paymentMethod === 'qris'}
            onClick={() => setPaymentMethod('qris')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded border px-4 py-2.5 font-semibold transition-colors ${
              paymentMethod === 'qris'
                ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/15 text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            }`}
          >
            <QrisIcon className="h-5 w-5" />
            QRIS
          </button>
        </div>
      </div>

      {paymentMethod === 'qris' ? (
        <div>
          <label
            htmlFor="qris-ref-input"
            className="block text-[0.875rem] font-semibold text-[var(--text-primary)]"
          >
            Catatan / 4 Digit Ref QRIS (Opsional)
          </label>
          <input
            id="qris-ref-input"
            type="text"
            maxLength={80}
            value={qrisReference}
            onChange={(e) => setQrisReference(e.target.value)}
            placeholder="Contoh: Ref 4821 BCA"
            className="mt-1.5 w-full min-h-[46px] rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
      ) : null}

      <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 tabular-nums">
        <span className="text-[0.9375rem] font-semibold text-[var(--text-muted)]">
          Total Bayar
        </span>
        <span className="font-display text-[1.75rem] font-extrabold text-[var(--text-primary)]">
          {formatRupiah(totalAmount)}
        </span>
      </div>

      {error ? (
        <p role="alert" className="text-[0.875rem] font-medium text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 font-semibold text-[var(--text-primary)]"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting || activeServices.length === 0}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent-crimson)] px-4 py-2.5 font-bold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
        >
          <CheckIcon className="h-5 w-5" />
          {submitting ? 'Nyimpen...' : 'Simpan & Cetak'}
        </button>
      </div>
    </form>
  );
}

export function CheckoutModal({
  ticket,
  branchId,
  barberId,
  services,
  branchPrices,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const activeServices = services.filter((s) => s.isActive);

  return (
    <Modal
      open={Boolean(ticket)}
      title={ticket ? `Selesai & Bayar: ${ticket.ticketCode}` : 'Pembayaran'}
      onClose={onClose}
    >
      {ticket ? (
        <CheckoutForm
          key={ticket.id}
          ticket={ticket}
          branchId={branchId}
          barberId={barberId}
          activeServices={activeServices}
          branchPrices={branchPrices}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}
