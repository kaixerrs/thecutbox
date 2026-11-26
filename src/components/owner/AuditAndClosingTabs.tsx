import type { CutboxSnapshot, DateRangeKey } from '@/types/cutbox';
import { isWithinDateRange } from '@/lib/utils/analytics';
import { formatDateTimeId, formatRupiah } from '@/lib/utils/format';
import { EmptyView } from '@/components/ui/StateViews';

interface AuditAndClosingTabsProps {
  snapshot: CutboxSnapshot;
  range: DateRangeKey;
  branchFilterId: string;
}

export function AuditAndClosingSection({
  snapshot,
  range,
  branchFilterId,
}: AuditAndClosingTabsProps) {
  const branchMap = new Map(snapshot.branches.map((b) => [b.id, b.name]));
  const barberMap = new Map(snapshot.barbers.map((b) => [b.id, b.name]));

  const filteredTx = snapshot.transactions.filter(
    (tx) =>
      (branchFilterId === 'all' || tx.branchId === branchFilterId) &&
      isWithinDateRange(tx.createdAt, range),
  );

  const filteredAudit = snapshot.auditLogs.filter(
    (log) =>
      (branchFilterId === 'all' || log.branchId === branchFilterId) &&
      isWithinDateRange(log.createdAt, range),
  );

  const filteredClosings = snapshot.shiftClosings.filter(
    (cls) =>
      (branchFilterId === 'all' || cls.branchId === branchFilterId) &&
      isWithinDateRange(cls.createdAt, range),
  );

  return (
    <div className="space-y-8">
      <section>
        <div className="pb-3">
          <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
            Laporan Tutup Shift Buta (Blind Closing)
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
            Perbandingan kas tunai tercatat sistem dengan setoran fisik kapster.
          </p>
        </div>

        {filteredClosings.length === 0 ? (
          <EmptyView
            title="Belum ada laporan tutup shift"
            description="Laporan muncul setelah kapster mengisi form Tutup Shift Buta di Mode Kapster."
          />
        ) : (
          <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
            <table className="w-full min-w-[680px] border-collapse text-left text-[0.9375rem] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[0.8125rem] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pr-3">Waktu</th>
                  <th className="py-3 px-3">Cabang</th>
                  <th className="py-3 px-3">Kapster</th>
                  <th className="py-3 px-3 text-right">Kas Sistem</th>
                  <th className="py-3 px-3 text-right">Kas Fisik</th>
                  <th className="py-3 px-3 text-right">Selisih</th>
                  <th className="py-3 pl-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredClosings.map((cls) => {
                  const varianceLabel =
                    cls.variance === 0
                      ? 'Cocok (Rp 0)'
                      : cls.variance < 0
                        ? `Kurang ${formatRupiah(Math.abs(cls.variance))}`
                        : `Lebih ${formatRupiah(cls.variance)}`;
                  const varianceTone =
                    cls.variance === 0
                      ? 'text-[var(--status-success)]'
                      : cls.variance < 0
                        ? 'text-[var(--status-danger)]'
                        : 'text-[var(--status-warning)]';

                  return (
                    <tr key={cls.id}>
                      <td className="py-3.5 pr-3 text-[var(--text-muted)]">
                        {formatDateTimeId(cls.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[var(--text-primary)]">
                        {branchMap.get(cls.branchId) ?? '-'}
                      </td>
                      <td className="py-3.5 px-3 text-[var(--text-primary)]">
                        {barberMap.get(cls.barberId) ?? '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[var(--text-primary)]">
                        {formatRupiah(cls.expectedCash)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-[var(--text-primary)]">
                        {formatRupiah(cls.actualCash)}
                      </td>
                      <td className={`py-3.5 px-3 text-right font-bold ${varianceTone}`}>
                        {varianceLabel}
                      </td>
                      <td className="py-3.5 pl-3 text-[0.8125rem] text-[var(--text-muted)]">
                        {cls.notes || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2 border-t border-[var(--border-subtle)] pt-6">
        <section>
          <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
            Log Audit ({filteredAudit.length})
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
            Pembatalan tiket, walk-in manual, dan tutup shift.
          </p>

          <div className="mt-3">
            {filteredAudit.length === 0 ? (
              <EmptyView
                title="Log audit bersih"
                description="Belum ada pembatalan tiket atau kejadian khusus pada rentang waktu ini."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {filteredAudit.slice(0, 20).map((log) => (
                  <li key={log.id} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                        {branchMap.get(log.branchId) ?? '-'}
                        {log.ticketCode ? ` | ${log.ticketCode}` : ''}
                      </span>
                      <span className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
                        {formatDateTimeId(log.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
                      {log.reason}{' '}
                      {log.barberId ? `(Oleh: ${barberMap.get(log.barberId) ?? 'Kapster'})` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
            Riwayat Transaksi ({filteredTx.length})
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">
            Transaksi selesai terbaru beserta metode pembayaran.
          </p>

          <div className="mt-3">
            {filteredTx.length === 0 ? (
              <EmptyView
                title="Belum ada transaksi"
                description="Transaksi muncul otomatis setelah kapster menyelesaikan pembayaran."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] tabular-nums">
                {filteredTx.slice(0, 20).map((tx) => (
                  <li key={tx.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                        {tx.items.map((i) => i.serviceName).join(', ')}
                      </div>
                      <div className="text-[0.8125rem] text-[var(--text-muted)]">
                        {branchMap.get(tx.branchId) ?? '-'} | {barberMap.get(tx.barberId) ?? '-'} |{' '}
                        {formatDateTimeId(tx.createdAt)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
                        {formatRupiah(tx.totalAmount)}
                      </div>
                      <div
                        className={`text-[0.8125rem] font-semibold uppercase ${
                          tx.paymentMethod === 'qris'
                            ? 'text-[var(--status-success)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {tx.paymentMethod}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
