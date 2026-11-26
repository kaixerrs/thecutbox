import type {
  AnomalyAlert,
  BarberPerformance,
  BranchSummary,
  CutboxSnapshot,
  DateRangeKey,
} from '@/types/cutbox';
import { formatRupiah, getTodayDateKey } from '@/lib/utils/format';

export function isWithinDateRange(isoTimestamp: string, range: DateRangeKey): boolean {
  if (range === 'all') return true;
  const itemDate = getTodayDateKey(new Date(isoTimestamp));
  const today = getTodayDateKey(new Date());
  if (range === 'today') return itemDate === today;

  const days = range === '7d' ? 7 : 30;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(isoTimestamp).getTime() >= cutoff;
}

export function computeBranchSummaries(
  snapshot: CutboxSnapshot,
  range: DateRangeKey,
): BranchSummary[] {
  const todayKey = getTodayDateKey();

  return snapshot.branches.map((branch) => {
    const txs = snapshot.transactions.filter(
      (tx) => tx.branchId === branch.id && isWithinDateRange(tx.createdAt, range),
    );
    const rangeTickets = snapshot.tickets.filter(
      (t) => t.branchId === branch.id && isWithinDateRange(t.createdAt, range),
    );
    const liveTicketsToday = snapshot.tickets.filter(
      (t) => t.branchId === branch.id && t.serviceDate === todayKey,
    );

    const revenueCash = txs
      .filter((tx) => tx.paymentMethod === 'cash')
      .reduce((sum, tx) => sum + tx.totalAmount, 0);
    const revenueQris = txs
      .filter((tx) => tx.paymentMethod === 'qris')
      .reduce((sum, tx) => sum + tx.totalAmount, 0);

    return {
      branch,
      revenueCash,
      revenueQris,
      revenueTotal: revenueCash + revenueQris,
      completedCount: txs.length,
      waitingCount: liveTicketsToday.filter((t) => t.status === 'waiting').length,
      inProgressCount: liveTicketsToday.filter((t) => t.status === 'in_progress').length,
      cancelledCount: rangeTickets.filter((t) => t.status === 'cancelled').length,
      issuedTicketCount: rangeTickets.length,
    };
  });
}

export function computeBarberPerformance(
  snapshot: CutboxSnapshot,
  range: DateRangeKey,
  branchFilterId: string,
): BarberPerformance[] {
  const branchMap = new Map(snapshot.branches.map((b) => [b.id, b.name]));

  return snapshot.barbers
    .filter((barber) => branchFilterId === 'all' || barber.branchId === branchFilterId)
    .map((barber) => {
      const txs = snapshot.transactions.filter(
        (tx) => tx.barberId === barber.id && isWithinDateRange(tx.createdAt, range),
      );
      const cancelled = snapshot.tickets.filter(
        (t) =>
          t.status === 'cancelled' &&
          t.cancelledByBarberId === barber.id &&
          isWithinDateRange(t.createdAt, range),
      );

      const cashTotal = txs
        .filter((tx) => tx.paymentMethod === 'cash')
        .reduce((sum, tx) => sum + tx.totalAmount, 0);
      const qrisTotal = txs
        .filter((tx) => tx.paymentMethod === 'qris')
        .reduce((sum, tx) => sum + tx.totalAmount, 0);

      return {
        barber,
        branchName: branchMap.get(barber.branchId) ?? '-',
        completedCount: txs.length,
        cashTotal,
        qrisTotal,
        totalRevenue: cashTotal + qrisTotal,
        cancelledCount: cancelled.length,
      };
    })
    .sort((a, b) => b.totalRevenue - a.totalRevenue);
}

export function detectAnomalies(snapshot: CutboxSnapshot): AnomalyAlert[] {
  const alerts: AnomalyAlert[] = [];
  const todayKey = getTodayDateKey();
  const branchMap = new Map(snapshot.branches.map((b) => [b.id, b.name]));

  for (const branch of snapshot.branches) {
    const todayTickets = snapshot.tickets.filter(
      (t) => t.branchId === branch.id && t.serviceDate === todayKey,
    );
    const cancelledToday = todayTickets.filter((t) => t.status === 'cancelled');

    if (cancelledToday.length >= 2) {
      alerts.push({
        id: `cancel-${branch.id}`,
        severity: cancelledToday.length >= 3 ? 'high' : 'warning',
        branchId: branch.id,
        branchName: branch.name,
        title: `${cancelledToday.length} tiket dibatalkan hari ini`,
        detail: `Periksa alasan pembatalan di log cabang ${branch.name} untuk memastikan bukan cukuran tunai tidak tercatat.`,
      });
    }

    const staleCutoff = Date.now() - 2 * 60 * 60 * 1000;
    const staleTickets = todayTickets.filter(
      (t) =>
        (t.status === 'waiting' || t.status === 'in_progress') &&
        new Date(t.createdAt).getTime() < staleCutoff,
    );
    if (staleTickets.length > 0) {
      alerts.push({
        id: `stale-${branch.id}`,
        severity: 'warning',
        branchId: branch.id,
        branchName: branch.name,
        title: `${staleTickets.length} antrian aktif lebih dari 2 jam`,
        detail: `Tiket ${staleTickets.map((t) => t.ticketCode).join(', ')} belum diselesaikan atau dibatalkan.`,
      });
    }
  }

  for (const closing of snapshot.shiftClosings.slice(0, 12)) {
    if (closing.variance < 0) {
      const branchName = branchMap.get(closing.branchId) ?? 'Cabang';
      alerts.push({
        id: `variance-${closing.id}`,
        severity: 'high',
        branchId: closing.branchId,
        branchName,
        title: `Selisih kas tutup shift minus ${formatRupiah(Math.abs(closing.variance))}`,
        detail: `Tanggal ${closing.closingDate}: sistem mencatat ${formatRupiah(closing.expectedCash)}, fisik disetor ${formatRupiah(closing.actualCash)}.`,
      });
    }
  }

  return alerts;
}
