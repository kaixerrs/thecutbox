'use client';

import Link from 'next/link';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { LockIcon, PrinterIcon } from '@/components/ui/Icons';

export function WorkspaceHub() {
  const { snapshot, loading, error, mode, refresh } = useCutboxStore();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <div className="h-[2px] w-full bg-[var(--accent-crimson)]" />
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <span className="font-display text-[1.5rem] font-extrabold leading-none text-[var(--text-primary)]">
            THE CUTBOX
          </span>
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-[var(--text-muted)]">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                mode === 'supabase' ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
              }`}
            />
            {mode === 'supabase' ? 'Supabase Live' : 'Mode Preview Lokal'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-[var(--border-subtle)] pb-6">
          <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
            PILIH PORTAL THE CUTBOX
          </h1>
          <p className="mt-2 max-w-[65ch] text-[0.9375rem] text-[var(--text-muted)]">
            Portal Cabang dan Portal Owner dipisah agar tablet toko tetap fokus untuk pelanggan &amp;
            kapster, sedangkan data omzet dan audit hanya bisa dibuka oleh Owner.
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
                      Portal Cabang (Kiosk &amp; Kapster)
                    </h2>
                  </div>
                  <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
                    Buka di Tablet Android meja depan tiap cabang. Terisolasi penuh tanpa akses ke
                    omzet cabang lain atau menu Owner.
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
                            Kiosk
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

                <p className="mt-4 text-[0.8125rem] text-[var(--text-muted)]">
                  Subdomain cabang: <code>kiosk.&lt;domain&gt;</code> (lokal:{' '}
                  <code>kiosk.localhost:3000</code>)
                </p>
              </section>

              <section className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] border-t-2 border-t-[var(--accent-crimson)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <LockIcon className="h-5 w-5 text-[var(--accent-crimson-text)]" />
                    <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
                      Portal Owner (Terkunci PIN)
                    </h2>
                  </div>
                  <p className="mt-2 text-[0.9375rem] text-[var(--text-muted)]">
                    Khusus HP dan laptop Owner untuk memantau omzet Cash vs QRIS 3 cabang,
                    performa kapster, selisih tutup shift, dan pengaturan harga.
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

                <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-[0.8125rem] text-[var(--text-muted)]">
                  Subdomain owner: <code>owner.&lt;domain&gt;</code> (lokal:{' '}
                  <code>owner.localhost:3000</code>)
                </p>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
