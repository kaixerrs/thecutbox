import type { QueueTicket } from '@/types/cutbox';
import { formatTimeWib } from '@/lib/utils/format';
import { EmptyView } from '@/components/ui/StateViews';
import { ScissorsIcon } from '@/components/ui/Icons';

interface BarberQueueListProps {
  branchName: string;
  activeQueue: QueueTicket[];
  barberMap: Map<string, string>;
  busyTicketId: string | null;
  onWalkIn: () => void;
  onStartTicket: (ticketId: string) => void;
  onCheckoutTicket: (ticket: QueueTicket) => void;
  onCancelTicket: (ticket: QueueTicket) => void;
}

export function BarberQueueList({
  branchName,
  activeQueue,
  barberMap,
  busyTicketId,
  onWalkIn,
  onStartTicket,
  onCheckoutTicket,
  onCancelTicket,
}: BarberQueueListProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Antrian Aktif {branchName}
        </h1>
        <button
          type="button"
          disabled={busyTicketId === 'walkin'}
          onClick={onWalkIn}
          className="inline-flex h-11 items-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[0.9375rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
        >
          <ScissorsIcon className="h-4 w-4" />
          {busyTicketId === 'walkin' ? 'Menyiapkan...' : 'Catat Pelanggan Walk-in'}
        </button>
      </div>

      {activeQueue.length === 0 ? (
        <EmptyView
          title="Belum ada antrian aktif"
          description="Pelanggan baru akan muncul di sini setelah mengambil tiket di Tablet Kiosk, atau gunakan tombol Catat Pelanggan Walk-in."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {activeQueue.map((ticket) => {
            const isWorking = ticket.status === 'in_progress';
            const assignedName = ticket.assignedBarberId
              ? barberMap.get(ticket.assignedBarberId) ?? 'Kapster'
              : ticket.requestedBarberId
                ? `Request: ${barberMap.get(ticket.requestedBarberId) ?? 'Kapster'}`
                : 'Siapa saja';

            return (
              <li
                key={ticket.id}
                className={`min-w-0 flex flex-col justify-between gap-4 rounded-md border bg-[var(--bg-surface)] p-4 ${
                  isWorking
                    ? 'border-[var(--border-subtle)] border-l-2 border-l-[var(--status-success)]'
                    : 'border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="font-display shrink-0 text-[2rem] font-extrabold leading-none text-[var(--text-primary)] tabular-nums">
                      {ticket.ticketCode}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                        {ticket.customerName || 'Pelanggan'}
                      </div>
                      <div className="truncate text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
                        {assignedName} | {formatTimeWib(ticket.createdAt)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[0.8125rem] font-semibold ${
                      isWorking ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                    }`}
                  >
                    {isWorking ? 'Dicukur' : 'Menunggu'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  {!isWorking ? (
                    <button
                      type="button"
                      disabled={busyTicketId === ticket.id}
                      onClick={() => onStartTicket(ticket.id)}
                      className="h-11 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.8125rem] sm:text-[0.9375rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors whitespace-nowrap"
                    >
                      Mulai Cukur
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onCheckoutTicket(ticket)}
                    className="h-11 flex-1 rounded bg-[var(--accent-crimson)] px-3 text-[0.8125rem] sm:text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors whitespace-nowrap"
                  >
                    Selesai &amp; Bayar
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelTicket(ticket)}
                    className="h-11 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[0.8125rem] font-semibold text-[var(--status-danger)] hover:border-[var(--status-danger)] transition-colors"
                  >
                    Batalkan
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
