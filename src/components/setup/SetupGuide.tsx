'use client';

import { useState } from 'react';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { OwnerHeader } from '@/components/layout/OwnerHeader';
import { ThermalTicketModal, type ThermalPrintJob } from '@/components/printer/ThermalTicketModal';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { PrinterIcon, RefreshIcon } from '@/components/ui/Icons';

export function SetupGuide() {
  const { snapshot, loading, error, mode, refresh, repo } = useCutboxStore();
  const [testPrintJob, setTestPrintJob] = useState<ThermalPrintJob | null>(null);
  const [resetMessage, setResetMessage] = useState('');

  const handleTestPrint = () => {
    if (!snapshot || snapshot.branches.length === 0) return;
    const branch = snapshot.branches[0];
    setTestPrintJob({
      kind: 'queue',
      branch,
      ticket: {
        id: 'test-ticket',
        branchId: branch.id,
        serviceDate: '2026-11-27',
        dailySeq: 99,
        ticketCode: `${branch.code}-099`,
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

  const handleResetDemo = async () => {
    if (!repo.resetDemoData) return;
    await repo.resetDemoData();
    await refresh();
    setResetMessage('Data Preview Lokal berhasil dikembalikan ke kondisi awal.');
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <OwnerHeader mode={mode} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8">
        <div className="border-b border-[var(--border-subtle)] pb-5">
          <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
            KONEKSI SUPABASE &amp; PRINTER THERMAL
          </h1>
          <p className="mt-1.5 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
            Uji cetak tiket 58mm/80mm di Tablet Android dan hubungkan database Supabase agar seluruh 3 cabang sinkron otomatis.
          </p>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingView />
          ) : error || !snapshot ? (
            <ErrorView message={error ?? 'Gagal memuat status sistem.'} onRetry={refresh} />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              <section className="pb-7">
                <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  1. Status Database ({mode === 'supabase' ? 'Supabase Live' : 'Mode Preview Lokal'})
                </h2>
                <p className="mt-1.5 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
                  {mode === 'supabase'
                    ? 'Aplikasi sudah terhubung ke project Supabase Anda dan sinkron otomatis antar perangkat.'
                    : 'Variabel NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi, sehingga data tersimpan di browser lokal.'}
                </p>

                <ol className="mt-4 list-decimal space-y-2 pl-5 text-[0.9375rem] text-[var(--text-primary)] max-w-[65ch]">
                  <li>
                    Buat project gratis di Supabase, buka <strong>SQL Editor</strong>, lalu jalankan isi file{' '}
                    <code>supabase/schema.sql</code>.
                  </li>
                  <li>
                    Lanjutkan menjalankan isi file <code>supabase/seed.sql</code> untuk mengisi 3 cabang awal, 6 kapster, dan 5 layanan cukur.
                  </li>
                  <li>
                    Salin <code>.env.example</code> menjadi <code>.env.local</code> lalu isi{' '}
                    <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.
                  </li>
                  <li>
                    Deploy ke Vercel (atau restart server lokal) agar tablet di 3 cabang dan HP Owner terhubung ke database yang sama.
                  </li>
                </ol>

                {mode === 'preview' && repo.resetDemoData ? (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="inline-flex h-11 items-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                    >
                      <RefreshIcon className="h-4 w-4" />
                      Reset Data Preview Lokal
                    </button>
                    {resetMessage ? (
                      <span className="text-[0.8125rem] text-[var(--status-success)]">
                        {resetMessage}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </section>

              <section className="pt-7">
                <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  2. Setup Printer Thermal di Tablet Android (RawBT)
                </h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-[0.9375rem] text-[var(--text-primary)] max-w-[65ch]">
                  <li>
                    Pasangkan printer thermal Bluetooth / USB OTG ke Tablet Android cabang, install aplikasi{' '}
                    <strong>RawBT</strong> dari Play Store, lalu tes cetak dari dalam RawBT.
                  </li>
                  <li>
                    Di menu <strong>Owner -&gt; Kelola Cabang, Kapster &amp; Harga</strong>, ubah{' '}
                    <strong>Mode Cetak Thermal</strong> cabang menjadi <strong>RawBT Android Bridge</strong>.
                  </li>
                  <li>
                    Buka halaman <code>/kiosk</code> di Chrome Tablet Android, pilih menu browser lalu{' '}
                    <strong>Tambahkan ke Layar Utama (Install App)</strong> supaya tampil layar penuh.
                  </li>
                </ol>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleTestPrint}
                    className="inline-flex h-12 items-center gap-2.5 rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
                  >
                    <PrinterIcon className="h-5 w-5" />
                    Tes Cetak Tiket 58mm
                  </button>
                </div>
              </section>

              <section className="pt-7">
                <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                  3. Pemisahan Subdomain (Owner vs Cabang) &amp; Keamanan PIN
                </h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-[0.9375rem] text-[var(--text-primary)] max-w-[65ch]">
                  <li>
                    Di Vercel Project Settings -&gt; Domains, tambahkan dua subdomain ke project yang
                    sama: <code>owner.thecutbox.id</code> untuk Anda dan{' '}
                    <code>kiosk.thecutbox.id</code> untuk Tablet 3 cabang.
                  </li>
                  <li>
                    Di Environment Variables Vercel (atau <code>.env.local</code>), wajib isi{' '}
                    <code>OWNER_PIN</code> (jangan biarkan <code>000000</code>),{' '}
                    <code>OWNER_SESSION_SECRET</code> (string acak 32+ karakter), dan{' '}
                    <code>NEXT_PUBLIC_BRANCH_ORIGIN=https://kiosk.thecutbox.id</code>.
                  </li>
                  <li>
                    Di tiap Tablet Cabang, buka <code>https://kiosk.thecutbox.id</code> lalu tekan{' '}
                    <strong>Kunci Cabang</strong> di pojok kanan atas supaya tablet terkunci ke
                    cabang tersebut.
                  </li>
                </ol>
              </section>
            </div>
          )}
        </div>
      </main>

      <ThermalTicketModal
        job={testPrintJob}
        onClose={() => setTestPrintJob(null)}
        closeLabel="Tutup Tes Cetak"
      />
    </div>
  );
}
