import type { BarberPerformance } from '@/types/cutbox';
import { formatRupiah } from '@/lib/utils/format';
import { EmptyView } from '@/components/ui/StateViews';

export function BarberPerformanceTable({ rows }: { rows: BarberPerformance[] }) {
  if (rows.length === 0) {
    return (
      <EmptyView
        title="Belum ada tim kapster"
        description="Tambahin kapster dulu di tab Atur Cabang & Harga biar performanya keliatan."
      />
    );
  }

  return (
    <section className="pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
        <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Performa Tim Kapster
        </h2>
        <span className="text-[0.8125rem] text-[var(--text-muted)]">
          Siapa paling gacor, Cash vs QRIS, plus jumlah batal
        </span>
      </div>

      <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
        <table className="w-full min-w-[640px] border-collapse text-left text-[0.9375rem] tabular-nums">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[0.8125rem] font-semibold text-[var(--text-muted)]">
              <th className="py-3 pr-4">Kapster</th>
              <th className="py-3 px-3">Cabang</th>
              <th className="py-3 px-3 text-right">Kepala</th>
              <th className="py-3 px-3 text-right">Cash</th>
              <th className="py-3 px-3 text-right">QRIS</th>
              <th className="py-3 px-3 text-right">Total Omzet</th>
              <th className="py-3 pl-3 text-right">Batal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row) => (
              <tr key={row.barber.id} className="hover:bg-[var(--bg-surface)] transition-colors">
                <td className="py-3.5 pr-4 font-semibold text-[var(--text-primary)]">
                  {row.barber.name}
                  {!row.barber.isActive ? (
                    <span className="ml-2 text-[0.8125rem] font-normal text-[var(--text-muted)]">
                      (Nonaktif)
                    </span>
                  ) : null}
                </td>
                <td className="py-3.5 px-3 text-[var(--text-muted)]">{row.branchName}</td>
                <td className="py-3.5 px-3 text-right font-semibold text-[var(--text-primary)]">
                  {row.completedCount}
                </td>
                <td className="py-3.5 px-3 text-right text-[var(--text-primary)]">
                  {formatRupiah(row.cashTotal)}
                </td>
                <td className="py-3.5 px-3 text-right text-[var(--status-success)]">
                  {formatRupiah(row.qrisTotal)}
                </td>
                <td className="py-3.5 px-3 text-right font-bold text-[var(--text-primary)]">
                  {formatRupiah(row.totalRevenue)}
                </td>
                <td
                  className={`py-3.5 pl-3 text-right font-semibold ${
                    row.cancelledCount > 0
                      ? 'text-[var(--status-danger)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {row.cancelledCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
