'use client';

import { useState } from 'react';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { OwnerHeader } from '@/components/layout/OwnerHeader';
import { OwnerPasswordForm } from '@/components/owner/OwnerPasswordForm';
import { ThermalTicketModal, type ThermalPrintJob } from '@/components/printer/ThermalTicketModal';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { PrinterIcon } from '@/components/ui/Icons';

export function OwnerSettingsWorkspace() {
  const { snapshot, loading, error, refresh } = useCutboxStore();
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [testPrintJob, setTestPrintJob] = useState<ThermalPrintJob | null>(null);

  const activeBranch =
    snapshot?.branches.find((b) => b.id === selectedBranchId) ?? snapshot?.branches[0];

  const handleTestPrint = () => {
    if (!activeBranch) return;
    setTestPrintJob({
      kind: 'queue',
      branch: activeBranch,
      ticket: {
        id: 'test-ticket',
        branchId: activeBranch.id,
        serviceDate: '2026-11-27',
        dailySeq: 99,
        ticketCode: `${activeBranch.code}-099`,
        customerName: 'Tes Printer',
        requestedBarberId: null,
        assignedBarberId: null,
        status: 'waiting',
        source: 'kiosk',
        cancelReason: null,
        cancelledByBarberId: null,
        createdAt: new Date().toISOString(),
        startedAt: null,
        completedAt: null,
      },
      barberLabel: 'Siapa Saja (Tercepat)',
      aheadCount: 0,
    });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <OwnerHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8">
        <div className="border-b border-[var(--border-subtle)] pb-5">
          <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
            PENGATURAN OWNER &amp; PRINTER
          </h1>
          <p className="mt-1.5 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
            Ganti password login Portal Owner dan uji hasil cetak tiket thermal tiap cabang.
          </p>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingView />
          ) : error || !snapshot ? (
            <ErrorView message={error ?? 'Gagal memuat pengaturan.'} onRetry={refresh} />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              <section className="pb-8">
                <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  Keamanan Akun Owner
                </h2>
                <p className="mt-1 text-[0.9375rem] text-[var(--text-muted)]">
                  Password ini digunakan untuk masuk ke halaman Monitor Owner dan membuka kunci pindah cabang di tablet kasir.
                </p>
                <OwnerPasswordForm />
              </section>

              <section className="pt-8">
                <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  Uji Cetak Tiket Thermal
                </h2>
                <p className="mt-1 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
                  Pastikan printer thermal cabang menyala dan terhubung ke perangkat, lalu tekan tombol uji cetak di bawah.
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="sm:w-64">
                    <label
                      htmlFor="test-print-branch"
                      className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
                    >
                      Pilih Cabang
                    </label>
                    <select
                      id="test-print-branch"
                      value={activeBranch?.id ?? ''}
                      onChange={(e) => setSelectedBranchId(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem]"
                    >
                      {snapshot.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.printerWidth})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestPrint}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-[0.9375rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <PrinterIcon className="h-4 w-4" />
                    Tes Cetak Tiket
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      <ThermalTicketModal
        job={testPrintJob}
        onClose={() => setTestPrintJob(null)}
        closeLabel="Tutup"
      />
    </div>
  );
}
