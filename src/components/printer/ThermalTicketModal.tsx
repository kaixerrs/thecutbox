'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import type { Branch, QueueTicket, Transaction } from '@/types/cutbox';
import { dispatchQueuePrint, dispatchReceiptPrint } from '@/lib/printer/printService';
import { formatDateTimeId, formatRupiah } from '@/lib/utils/format';
import { CloseIcon, PrinterIcon } from '@/components/ui/Icons';

export type ThermalPrintJob =
  | {
      kind: 'queue';
      branch: Branch;
      ticket: QueueTicket;
      barberLabel: string;
      aheadCount: number;
    }
  | {
      kind: 'receipt';
      branch: Branch;
      transaction: Transaction;
      barberName: string;
      ticketCode: string | null;
    };

interface ThermalTicketModalProps {
  job: ThermalPrintJob | null;
  onClose: () => void;
  closeLabel?: string;
}

export function ThermalTicketModal({
  job,
  onClose,
  closeLabel = 'Selesai',
}: ThermalTicketModalProps) {
  const [feedback, setFeedback] = useState<string>('');

  useEffect(() => {
    if (!job) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [job, onClose]);

  if (!job) return null;

  const is80mm = job.branch.printerWidth === '80mm';
  const paperWidthStyle = {
    '--thermal-width': is80mm ? '80mm' : '58mm',
  } as CSSProperties;

  const handlePrint = (forceBrowser = false) => {
    const mode = forceBrowser ? 'browser' : job.branch.printerMode;
    const res =
      job.kind === 'queue'
        ? dispatchQueuePrint(job, mode)
        : dispatchReceiptPrint(job, mode);

    if (res.status === 'sent_rawbt') {
      setFeedback('Perintah cetak ESC/POS dikirim ke aplikasi RawBT.');
    } else if (res.status === 'sent_browser') {
      setFeedback('Dialog cetak browser dibuka untuk kertas thermal.');
    } else {
      setFeedback('Cabang sedang dalam mode Preview. Klik Cetak Browser untuk mencoba print.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={job.kind === 'queue' ? 'Pratinjau Tiket Antrian' : 'Pratinjau Struk Pembayaran'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 no-print">
          <h2 className="text-[1.125rem] font-bold text-[var(--text-primary)]">
            {job.kind === 'queue' ? 'Tiket Antrian Siap Cetak' : 'Struk Pembayaran'}
          </h2>
          <button
            type="button"
            onClick={() => {
              setFeedback('');
              onClose();
            }}
            aria-label="Tutup pratinjau cetak"
            className="inline-flex h-11 w-11 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="my-4 flex justify-center">
          <div
            id="thermal-print-area"
            style={paperWidthStyle}
            className={`${
              is80mm ? 'w-[302px]' : 'w-[230px]'
            } rounded-sm bg-[#FAFAFA] p-4 text-[#111111] border border-[#D4D4D8] text-[13px] leading-snug tabular-nums`}
          >
            <div className="text-center border-b border-dashed border-[#52525B] pb-2">
              <div className="font-display text-[1.375rem] font-extrabold tracking-tight text-black">
                THE CUTBOX
              </div>
              <div className="text-[12px] font-semibold">{job.branch.name}</div>
              {job.kind === 'receipt' && job.branch.address ? (
                <div className="text-[11px] text-[#3F3F46]">{job.branch.address}</div>
              ) : null}
            </div>

            {job.kind === 'queue' ? (
              <div className="py-3 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3F3F46]">
                  Nomor Antrian
                </div>
                <div className="font-display my-1 text-[3rem] font-extrabold leading-none text-black">
                  {job.ticket.ticketCode}
                </div>
                <div className="mt-2 space-y-1 border-t border-dashed border-[#52525B] pt-2 text-left text-[12px]">
                  <div className="flex justify-between gap-2">
                    <span>Waktu</span>
                    <span className="font-semibold">{formatDateTimeId(job.ticket.createdAt)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Kapster</span>
                    <span className="font-semibold text-right">{job.barberLabel}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Antrian depan</span>
                    <span className="font-semibold">{job.aheadCount} orang</span>
                  </div>
                  {job.ticket.customerName ? (
                    <div className="flex justify-between gap-2">
                      <span>Pelanggan</span>
                      <span className="font-semibold">{job.ticket.customerName}</span>
                    </div>
                  ) : null}
                </div>
                <div className="mt-3 border-t border-dashed border-[#52525B] pt-2 text-[11px] text-[#3F3F46]">
                  Simpan tiket ini sampai giliran dipanggil oleh kapster.
                </div>
              </div>
            ) : (
              <div className="py-2 text-[12px]">
                <div className="space-y-1 border-b border-dashed border-[#52525B] pb-2">
                  <div className="flex justify-between gap-2">
                    <span>Waktu</span>
                    <span>{formatDateTimeId(job.transaction.createdAt)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Kapster</span>
                    <span className="font-semibold">{job.barberName}</span>
                  </div>
                  {job.ticketCode ? (
                    <div className="flex justify-between gap-2">
                      <span>No. Tiket</span>
                      <span className="font-semibold">{job.ticketCode}</span>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1.5 border-b border-dashed border-[#52525B] py-2">
                  {job.transaction.items.map((item, idx) => (
                    <div key={`${item.serviceId}-${idx}`} className="flex justify-between gap-2">
                      <span>{item.serviceName}</span>
                      <span className="font-semibold">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 pt-2">
                  <div className="flex justify-between gap-2 text-[14px] font-bold">
                    <span>TOTAL</span>
                    <span>{formatRupiah(job.transaction.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Metode Bayar</span>
                    <span className="font-semibold uppercase">{job.transaction.paymentMethod}</span>
                  </div>
                  {job.transaction.paymentMethod === 'qris' && job.transaction.qrisReference ? (
                    <div className="flex justify-between gap-2">
                      <span>Ref QRIS</span>
                      <span>{job.transaction.qrisReference}</span>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 border-t border-dashed border-[#52525B] pt-2 text-center text-[11px] text-[#3F3F46]">
                  {job.branch.receiptFooter}
                </div>
              </div>
            )}
          </div>
        </div>

        {feedback ? (
          <p className="mb-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[0.8125rem] text-[var(--text-muted)] no-print">
            {feedback}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {job.branch.printerMode === 'rawbt' ? (
            <button
              type="button"
              onClick={() => handlePrint(false)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent-crimson)] px-4 py-2.5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
            >
              <PrinterIcon className="h-4 w-4" />
              Cetak RawBT ({job.branch.printerWidth})
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => handlePrint(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[0.9375rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
          >
            <PrinterIcon className="h-4 w-4" />
            Cetak Browser
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedback('');
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded bg-[var(--accent-crimson)] px-5 py-2.5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
