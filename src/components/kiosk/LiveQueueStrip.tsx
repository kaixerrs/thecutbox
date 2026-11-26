import type { Barber, QueueTicket } from '@/types/cutbox';
import { formatTimeWib } from '@/lib/utils/format';

interface LiveQueueStripProps {
  tickets: QueueTicket[];
  barbers: Barber[];
}

export function LiveQueueStrip({ tickets, barbers }: LiveQueueStripProps) {
  const barberMap = new Map(barbers.map((b) => [b.id, b.name]));
  const inProgress = tickets.filter((t) => t.status === 'in_progress');
  const waiting = tickets.filter((t) => t.status === 'waiting');

  return (
    <aside className="bg-[var(--bg-recessed)] border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Antrian Berjalan
        </h2>
        <span className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
          {inProgress.length} cukur, {waiting.length} tunggu
        </span>
      </div>

      <div className="mt-6 space-y-7">
        <div>
          <h3 className="text-[0.8125rem] font-semibold text-[var(--status-success)]">
            Sedang Dicukur
          </h3>
          {inProgress.length === 0 ? (
            <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
              Belum ada kursi yang sedang mencukur.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {inProgress.map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex items-center justify-between gap-4 py-3 tabular-nums"
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span className="font-display w-16 shrink-0 text-[2rem] font-extrabold leading-none text-[var(--text-primary)]">
                      {ticket.ticketCode}
                    </span>
                    <span className="truncate text-[0.9375rem] font-medium text-[var(--text-primary)]">
                      {ticket.customerName || 'Pelanggan'}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[0.9375rem] font-medium text-[var(--text-primary)]">
                      {ticket.assignedBarberId
                        ? barberMap.get(ticket.assignedBarberId) ?? 'Kapster'
                        : 'Kapster'}
                    </div>
                    <div className="text-[0.8125rem] text-[var(--text-muted)]">
                      Mulai {ticket.startedAt ? formatTimeWib(ticket.startedAt) : '-'}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-[0.8125rem] font-semibold text-[var(--text-muted)]">
            Daftar Tunggu
          </h3>
          {waiting.length === 0 ? (
            <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
              Antrian kosong. Pelanggan baru langsung masuk giliran pertama.
            </p>
          ) : (
            <ol className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {waiting.map((ticket, index) => (
                <li
                  key={ticket.id}
                  className="flex items-center justify-between gap-4 py-3 tabular-nums"
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span className="font-display w-16 shrink-0 text-[1.5rem] font-bold leading-none text-[var(--text-primary)]">
                      {ticket.ticketCode}
                    </span>
                    <span className="truncate text-[0.9375rem] text-[var(--text-primary)]">
                      {ticket.customerName || `Urutan #${index + 1}`}
                    </span>
                  </div>
                  <div className="text-right shrink-0 text-[0.8125rem] text-[var(--text-muted)]">
                    <div>
                      {ticket.requestedBarberId
                        ? barberMap.get(ticket.requestedBarberId) ?? 'Kapster'
                        : 'Siapa saja'}
                    </div>
                    <div>{formatTimeWib(ticket.createdAt)}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </aside>
  );
}
