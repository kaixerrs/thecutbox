'use client';

import type { BranchSummary } from '@/types/cutbox';
import { formatRupiah } from '@/lib/utils/format';

const BRANCH_ORIGIN = (process.env.NEXT_PUBLIC_BRANCH_ORIGIN ?? '').replace(/\/$/, '');
const OWNER_SUB = (process.env.NEXT_PUBLIC_OWNER_SUBDOMAIN || 'owner').toLowerCase();
const BRANCH_SUB = (process.env.NEXT_PUBLIC_BRANCH_SUBDOMAIN || 'kiosk').toLowerCase();

function resolveBranchOrigin(): string {
  if (BRANCH_ORIGIN) return BRANCH_ORIGIN;
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, port } = window.location;
  if (hostname.toLowerCase().startsWith(`${OWNER_SUB}.`)) {
    const rootHost = hostname.slice(OWNER_SUB.length + 1);
    const portSuffix = port ? `:${port}` : '';
    return `${protocol}//${BRANCH_SUB}.${rootHost}${portSuffix}`;
  }
  return '';
}

function buildBranchHref(path: string, branchId: string): string {
  const origin = resolveBranchOrigin();
  const query = `?branch=${encodeURIComponent(branchId)}`;
  return origin ? `${origin}${path}${query}` : `${path}${query}`;
}

interface BranchComparisonProps {
  summaries: BranchSummary[];
  selectedBranchId: string;
}

export function BranchComparison({ summaries, selectedBranchId }: BranchComparisonProps) {
  const filtered =
    selectedBranchId === 'all'
      ? summaries
      : summaries.filter((item) => item.branch.id === selectedBranchId);

  const combinedRevenue = filtered.reduce((sum, item) => sum + item.revenueTotal, 0);
  const combinedCash = filtered.reduce((sum, item) => sum + item.revenueCash, 0);
  const combinedQris = filtered.reduce((sum, item) => sum + item.revenueQris, 0);
  const combinedHeads = filtered.reduce((sum, item) => sum + item.completedCount, 0);
  const combinedTickets = filtered.reduce((sum, item) => sum + item.issuedTicketCount, 0);
  const combinedCancelled = filtered.reduce((sum, item) => sum + item.cancelledCount, 0);
  const combinedActive = filtered.reduce(
    (sum, item) => sum + item.waitingCount + item.inProgressCount,
    0,
  );

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 tabular-nums">
        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Total Omzet</div>
          <div className="mt-1 truncate text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--text-primary)]">
            {formatRupiah(combinedRevenue)}
          </div>
          <div className="mt-1 truncate text-[0.8125rem] text-[var(--text-muted)]">
            Cash {formatRupiah(combinedCash)}
          </div>
          <div className="truncate text-[0.8125rem] text-[var(--status-success)]">
            QRIS {formatRupiah(combinedQris)}
          </div>
        </div>

        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Udah Dicukur</div>
          <div className="mt-1 text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--text-primary)]">
            {combinedHeads} kepala
          </div>
          <div className="mt-1 text-[0.8125rem] text-[var(--text-muted)]">
            Dari {combinedTickets} tiket
          </div>
        </div>

        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Lagi Antri</div>
          <div className="mt-1 text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--status-warning)]">
            {combinedActive} orang
          </div>
          <div className="mt-1 text-[0.8125rem] text-[var(--text-muted)]">
            Tunggu &amp; cukur
          </div>
        </div>

        <div className="min-w-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5">
          <div className="text-[0.8125rem] text-[var(--text-muted)]">Batal</div>
          <div
            className={`mt-1 text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight ${
              combinedCancelled > 0 ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {combinedCancelled} tiket
          </div>
          <div className="mt-1 text-[0.8125rem] text-[var(--text-muted)]">
            Kecatet di audit
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {filtered.map((item) => (
          <article
            key={item.branch.id}
            className="min-w-0 last:odd:col-span-2 lg:last:odd:col-span-1 flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h3 className="truncate text-[0.9375rem] sm:text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  {item.branch.name}
                </h3>
                <span className="text-[0.8125rem] text-[var(--text-muted)] tabular-nums">
                  {item.waitingCount}t / {item.inProgressCount}c
                </span>
              </div>

              <div className="mt-2 truncate text-[1.125rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {formatRupiah(item.revenueTotal)}
              </div>

              <dl className="mt-3 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-[0.8125rem] sm:text-[0.9375rem] tabular-nums">
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[var(--text-muted)]">Cash</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {formatRupiah(item.revenueCash)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[var(--text-muted)]">QRIS</dt>
                  <dd className="font-medium text-[var(--status-success)]">
                    {formatRupiah(item.revenueQris)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-[var(--text-muted)]">Selesai / Batal</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {item.completedCount} /{' '}
                    <span className={item.cancelledCount > 0 ? 'text-[var(--status-danger)]' : ''}>
                      {item.cancelledCount}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border-subtle)] pt-2 text-[0.8125rem] font-semibold">
              <a
                href={buildBranchHref('/kiosk', item.branch.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-crimson-text)]"
              >
                Buka Kiosk
              </a>
              <a
                href={buildBranchHref('/barber', item.branch.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)]"
              >
                Mode Kapster
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
