'use client';

import Link from 'next/link';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { LockIcon, PrinterIcon } from '@/components/ui/Icons';

export function WorkspaceHub() {
  const { snapshot, loading, error, refresh } = useCutboxStore();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <div className="h-[2px] w-full bg-[var(--accent-crimson)]" />
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <span className="font-display text-[1.5rem] font-extrabold leading-none text-[var(--text-primary)]">
            THE CUTBOX
          </span>
          <span className="text-[0.8125rem] text-[var(--text-muted)]">
            3 Cabang Barbershop
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-[var(--border-subtle)] pb-6">
          <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
            PILIH PORTAL THE CUTBOX
          </h1>
          <p className="mt-2 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
            Akses tablet toko dan monitor Owner dipisah agar perangkat cabang tetap fokus melayani pelanggan.
          </p>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingView />
          ) : error || !snapshot ? (
            <ErrorView message={error ?? 'Data cabang belum tersedia.'} onRetry={refresh} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <section className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <PrinterIcon className="h-5 w-5 text-[var(--text-primary)]" />
                    <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                      Portal Cabang (Antrian &amp; Kapster)
                    </h2>
                  </div>
                  <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
                    Dibuka di tablet meja depan tiap cabang untuk cetak nomor antrian pelanggan dan kasir kapster.
                  </p>

                  <div className="mt-5 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                    {snapshot.branches.map((branch) => (
                      <div
                        key={branch.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                            {branch.name}
                          </div>
                          <div className="text-[0.8125rem] text-[var(--text-muted)]">
                            Kode Tiket {branch.code}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={`/kiosk?branch=${encodeURIComponent(branch.id)}`}
                            className="inline-flex h-11 items-center rounded bg-[var(--text-primary)] px-3.5 text-[0.8125rem] font-semibold text-[var(--bg-canvas)] hover:bg-white transition-colors"
                          >
                            Antrian
                          </Link>
                          <Link
                            href={`/barber?branch=${encodeURIComponent(branch.id)}`}
                            className="inline-flex h-11 items-center rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                          >
                            Kapster
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] border-t-2 border-t-[var(--accent-crimson)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <LockIcon className="h-5 w-5 text-[var(--accent-crimson-text)]" />
                    <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                      Portal Owner
                    </h2>
                  </div>
                  <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
                    Khusus Owner untuk memantau omzet Cash vs QRIS 3 cabang, performa kapster, laporan tutup shift, dan harga layanan.
                  </p>

                  <div className="mt-6">
                    <Link
                      href="/owner"
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
                    >
                      <LockIcon className="h-4 w-4" />
                      Masuk Portal Owner
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
