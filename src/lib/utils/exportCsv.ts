import type { CutboxSnapshot, DateRangeKey } from '@/types/cutbox';
import { isWithinDateRange } from '@/lib/utils/analytics';
import { formatDateTimeId, getTodayDateKey } from '@/lib/utils/format';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  const content = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsCsv(
  snapshot: CutboxSnapshot,
  range: DateRangeKey,
  branchFilterId: string,
): number {
  const branchMap = new Map(snapshot.branches.map((b) => [b.id, b.name]));
  const barberMap = new Map(snapshot.barbers.map((b) => [b.id, b.name]));
  const ticketMap = new Map(snapshot.tickets.map((t) => [t.id, t.ticketCode]));

  const filtered = snapshot.transactions.filter(
    (tx) =>
      (branchFilterId === 'all' || tx.branchId === branchFilterId) &&
      isWithinDateRange(tx.createdAt, range),
  );
  if (filtered.length === 0) return 0;

  const rows = filtered.map((tx) => [
    formatDateTimeId(tx.createdAt),
    branchMap.get(tx.branchId) ?? '-',
    tx.ticketId ? (ticketMap.get(tx.ticketId) ?? '-') : 'Walk-in',
    barberMap.get(tx.barberId) ?? '-',
    tx.items.map((item) => item.serviceName).join(' + '),
    tx.paymentMethod.toUpperCase(),
    tx.qrisReference || '-',
    tx.totalAmount,
  ]);

  downloadCsvFile(
    `thecutbox-transaksi-${range}-${getTodayDateKey()}.csv`,
    ['Waktu', 'Cabang', 'Kode Tiket', 'Kapster', 'Layanan', 'Metode', 'Ref QRIS', 'Total (Rp)'],
    rows,
  );
  return filtered.length;
}

export function exportClosingsCsv(
  snapshot: CutboxSnapshot,
  range: DateRangeKey,
  branchFilterId: string,
): number {
  const branchMap = new Map(snapshot.branches.map((b) => [b.id, b.name]));
  const barberMap = new Map(snapshot.barbers.map((b) => [b.id, b.name]));

  const filtered = snapshot.shiftClosings.filter(
    (cls) =>
      (branchFilterId === 'all' || cls.branchId === branchFilterId) &&
      isWithinDateRange(cls.createdAt, range),
  );
  if (filtered.length === 0) return 0;

  const rows = filtered.map((cls) => [
    formatDateTimeId(cls.createdAt),
    branchMap.get(cls.branchId) ?? '-',
    barberMap.get(cls.barberId) ?? '-',
    cls.expectedCash,
    cls.actualCash,
    cls.variance,
    cls.expectedQris,
    cls.reportedQris,
    cls.notes || '-',
  ]);

  downloadCsvFile(
    `thecutbox-setoran-${range}-${getTodayDateKey()}.csv`,
    [
      'Waktu',
      'Cabang',
      'Kapster',
      'Kas Sistem (Rp)',
      'Kas Fisik (Rp)',
      'Selisih (Rp)',
      'QRIS Sistem (Rp)',
      'QRIS Dilaporkan (Rp)',
      'Catatan',
    ],
    rows,
  );
  return filtered.length;
}
