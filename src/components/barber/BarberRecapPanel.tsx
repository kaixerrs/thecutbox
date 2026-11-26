import type { QueueTicket, Transaction } from '@/types/cutbox';
import { formatRupiah, formatTimeWib } from '@/lib/utils/format';
import { EmptyView } from '@/components/ui/StateViews';
import { PrinterIcon } from '@/components/ui/Icons';

interface BarberRecapPanelProps {
  transactions: Transaction[];
  tickets: QueueTicket[];
  cashTotal: number;
  qrisTotal: number;
  onPrintReceipt: (tx: Transaction, ticketCode: string | null) => void;
}

export function BarberRecapPanel({
  transactions,
  tickets,
  cashTotal,
  qrisTotal,
  onPrintReceipt,
}: BarberRecapPanelProps) {
  return (
    <section className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 tabular-nums">
        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Kepala Selesai</div>
          <div className="mt-1 text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--text-primary)]">
            {transactions.length} orang
          </div>
        </div>
        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Cash (Tunai)</div>
          <div className="mt-1 truncate text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--text-primary)]">
            {formatRupiah(cashTotal)}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">QRIS</div>
          <div className="mt-1 truncate text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--status-success)]">
            {formatRupiah(qrisTotal)}
          </div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <EmptyView
          title="Belum ada transaksi selesai hari ini"
          description="Selesaikan layanan dari tab Antrian Cabang untuk mencatat pemasukan Cash atau QRIS."
        />
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {transactions.map((tx) => {
            const ticket = tickets.find((t) => t.id === tx.ticketId);
            return (
              <li
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 tabular-nums"
              >
                <div className="min-w-0">
                  <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                    {tx.items.map((i) => i.serviceName).join(', ')}
                  </div>
                  <div className="text-[0.8125rem] text-[var(--text-muted)]">
                    {formatTimeWib(tx.createdAt)} | {tx.paymentMethod.toUpperCase()}
                    {ticket ? ` | Tiket ${ticket.ticketCode}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
                    {formatRupiah(tx.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPrintReceipt(tx, ticket?.ticketCode ?? null)}
                    className="inline-flex h-11 items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <PrinterIcon className="h-4 w-4" />
                    Struk
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
