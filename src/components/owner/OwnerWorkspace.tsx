'use client';

import { useState } from 'react';
import type { DateRangeKey } from '@/types/cutbox';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import {
  computeBarberPerformance,
  computeBranchSummaries,
  detectAnomalies,
  isWithinDateRange,
} from '@/lib/utils/analytics';
import { exportTransactionsCsv } from '@/lib/utils/exportCsv';
import { OwnerHeader } from '@/components/layout/OwnerHeader';
import { AnomalyBanner } from '@/components/owner/AnomalyBanner';
import { BranchComparison } from '@/components/owner/BranchComparison';
import { BarberPerformanceTable } from '@/components/owner/BarberPerformanceTable';
import { AuditAndClosingSection } from '@/components/owner/AuditAndClosingTabs';
import { MasterDataManager } from '@/components/owner/MasterDataManager';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { DownloadIcon, RefreshIcon } from '@/components/ui/Icons';

type OwnerTab = 'overview' | 'audit' | 'master';

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: '30d', label: '30 Hari' },
  { key: 'all', label: 'Semua' },
];

export function OwnerWorkspace() {
  const { snapshot, loading, error, refresh, repo } = useCutboxStore();
  const [range, setRange] = useState<DateRangeKey>('today');
  const [branchFilterId, setBranchFilterId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<OwnerTab>('overview');

  const effectiveBranchFilterId =
    branchFilterId === 'all' || snapshot?.branches.some((b) => b.id === branchFilterId)
      ? branchFilterId
      : 'all';

  const hasFilteredTransactions = Boolean(
    snapshot?.transactions.some(
      (tx) =>
        (effectiveBranchFilterId === 'all' || tx.branchId === effectiveBranchFilterId) &&
        isWithinDateRange(tx.createdAt, range),
    ),
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <OwnerHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-20 sm:px-6 md:py-6 md:pb-8">
        <div className="flex flex-col gap-4 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
              PANTAU CABANG
            </h1>
            <p className="mt-1.5 text-[0.9375rem] text-[var(--text-muted)]">
              Cek siapa yang lagi rame, omzet Cash vs QRIS, sama setoran shift real-time.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div
              className="grid grid-cols-4 h-11 w-full items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 sm:w-auto sm:inline-flex"
              role="group"
              aria-label="Filter rentang waktu"
            >
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={range === opt.key}
                  onClick={() => setRange(opt.key)}
                  className={`h-9 rounded px-2.5 text-[0.8125rem] font-semibold transition-colors whitespace-nowrap ${
                    range === opt.key
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {snapshot ? (
                <div className="min-w-0 flex-1 sm:flex-none">
                  <label htmlFor="owner-branch-filter" className="sr-only">
                    Filter cabang
                  </label>
                  <select
                    id="owner-branch-filter"
                    value={effectiveBranchFilterId}
                    onChange={(e) => setBranchFilterId(e.target.value)}
                    className="h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                  >
                    <option value="all">Semua Cabang ({snapshot.branches.length})</option>
                    {snapshot.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <button
                type="button"
                disabled={!hasFilteredTransactions}
                onClick={() => {
                  if (snapshot) exportTransactionsCsv(snapshot, range, effectiveBranchFilterId);
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors disabled:opacity-40"
              >
                <DownloadIcon className="h-4 w-4" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => void refresh()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
              >
                <RefreshIcon className="h-4 w-4" />
                Refresh
              </button>
            </div>
          </div>
        </div>

        <div
          className="mb-6 flex overflow-x-auto flex-nowrap gap-6 border-b border-[var(--border-subtle)] whitespace-nowrap"
          role="tablist"
          aria-label="Tampilan monitor owner"
        >
          {[
            { key: 'overview' as const, label: 'Ringkasan' },
            { key: 'audit' as const, label: 'Setoran & Audit' },
            { key: 'master' as const, label: 'Atur Cabang & Harga' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`h-11 shrink-0 border-b-2 px-1 text-[0.9375rem] font-semibold transition-colors ${
                activeTab === tab.key
                  ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingView label="Lagi ngitung omzet & antrian cabang..." />
        ) : error || !snapshot ? (
          <ErrorView message={error ?? 'Gagal narik data dashboard.'} onRetry={refresh} />
        ) : (
          <div className="space-y-6">
            <AnomalyBanner alerts={detectAnomalies(snapshot)} />

            {activeTab === 'overview' ? (
              <>
                <BranchComparison
                  summaries={computeBranchSummaries(snapshot, range)}
                  selectedBranchId={effectiveBranchFilterId}
                />
                <BarberPerformanceTable
                  rows={computeBarberPerformance(snapshot, range, effectiveBranchFilterId)}
                />
              </>
            ) : null}

            {activeTab === 'audit' ? (
              <AuditAndClosingSection
                snapshot={snapshot}
                range={range}
                branchFilterId={effectiveBranchFilterId}
              />
            ) : null}

            {activeTab === 'master' ? (
              <MasterDataManager snapshot={snapshot} repo={repo} onRefresh={refresh} />
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
