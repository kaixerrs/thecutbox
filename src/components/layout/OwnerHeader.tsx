'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { DataMode } from '@/types/cutbox';
import { LogoutIcon, MonitorIcon, SlidersIcon } from '@/components/ui/Icons';

const OWNER_NAV = [
  { href: '/owner', label: 'Monitor', Icon: MonitorIcon },
  { href: '/setup', label: 'Setup & Printer', Icon: SlidersIcon },
];

export function OwnerHeader({ mode }: { mode: DataMode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/owner-auth', { method: 'DELETE' });
    } finally {
      router.push('/owner/login');
      router.refresh();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] no-print">
        <div className="h-[2px] w-full bg-[var(--accent-crimson)]" />
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/owner"
              className="font-display text-[1.5rem] font-extrabold leading-none text-[var(--text-primary)] whitespace-nowrap"
            >
              THE CUTBOX
            </Link>
            <span className="text-[0.8125rem] text-[var(--text-muted)] whitespace-nowrap">
              Portal Owner
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[0.8125rem] text-[var(--text-muted)] whitespace-nowrap">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  mode === 'supabase' ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
                }`}
              />
              {mode === 'supabase' ? 'Live' : 'Preview'}
            </span>
          </div>

          <div className="hidden md:flex h-full items-center gap-4">
            <nav aria-label="Navigasi Owner" className="flex h-full items-stretch gap-1">
              {OWNER_NAV.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center border-b-2 px-3.5 text-[0.9375rem] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="h-9 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
            >
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi seluler Owner"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 pb-[env(safe-area-inset-bottom)] md:hidden no-print"
      >
        <div className="grid grid-cols-3">
          {OWNER_NAV.map((item) => {
            const active = pathname === item.href;
            const { Icon } = item;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                title={item.label}
                className={`flex min-h-[52px] items-center justify-center border-t-2 transition-colors ${
                  active
                    ? 'border-[var(--accent-crimson)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-6 w-6" />
                <span className="sr-only">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            aria-label={loggingOut ? 'Sedang keluar' : 'Keluar'}
            title="Keluar"
            className="flex min-h-[52px] items-center justify-center border-t-2 border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors"
          >
            <LogoutIcon className="h-6 w-6" />
            <span className="sr-only">{loggingOut ? 'Sedang keluar' : 'Keluar'}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
