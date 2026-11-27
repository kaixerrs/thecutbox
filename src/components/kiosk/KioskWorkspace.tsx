'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { dispatchQueuePrint } from '@/lib/printer/printService';
import { getInitials, getTodayDateKey } from '@/lib/utils/format';
import { createTicketSchema } from '@/types/schemas';
import { LiveQueueStrip } from '@/components/kiosk/LiveQueueStrip';
import { ThermalTicketModal, type ThermalPrintJob } from '@/components/printer/ThermalTicketModal';
import { Modal } from '@/components/ui/Modal';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { LockIcon, PrinterIcon } from '@/components/ui/Icons';

const ACTIVE_BRANCH_KEY = 'cutbox_active_branch_id';
const LOCKED_BRANCH_KEY = 'cutbox_locked_branch_id';

export function KioskWorkspace() {
  const searchParams = useSearchParams();
  const branchParam = searchParams.get('branch');

  const { snapshot, loading, error, refresh, repo } = useCutboxStore();
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const locked = window.localStorage.getItem(LOCKED_BRANCH_KEY);
      if (locked) return locked;
      if (branchParam) return branchParam;
      return window.localStorage.getItem(ACTIVE_BRANCH_KEY) ?? '';
    }
    return branchParam ?? '';
  });
  const [lockedBranchId, setLockedBranchId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(LOCKED_BRANCH_KEY);
    }
    return null;
  });
  const [requestedBarberId, setRequestedBarberId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [printJob, setPrintJob] = useState<ThermalPrintJob | null>(null);
  const [clockLabel, setClockLabel] = useState('');

  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [ownerPinInput, setOwnerPinInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [verifyingUnlock, setVerifyingUnlock] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      setClockLabel(
        new Intl.DateTimeFormat('id-ID', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date()),
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <LoadingView label="Menyiapkan layar Kiosk antrian..." />
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <ErrorView message={error ?? 'Gagal memuat cabang.'} onRetry={refresh} />
      </div>
    );
  }

  const activeBranch =
    snapshot.branches.find((b) => b.id === (lockedBranchId ?? selectedBranchId)) ??
    snapshot.branches.find((b) => b.id === branchParam) ??
    snapshot.branches[0];
  const isBranchLocked = Boolean(
    lockedBranchId && snapshot.branches.some((b) => b.id === lockedBranchId),
  );
  const todayKey = getTodayDateKey();
  const branchBarbers = snapshot.barbers.filter(
    (b) => b.branchId === activeBranch.id && b.isActive,
  );
  const todayTickets = snapshot.tickets.filter(
    (t) => t.branchId === activeBranch.id && t.serviceDate === todayKey,
  );
  const waitingTickets = todayTickets.filter((t) => t.status === 'waiting');

  const handleLockBranch = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCKED_BRANCH_KEY, activeBranch.id);
    }
    setLockedBranchId(activeBranch.id);
    setSelectedBranchId(activeBranch.id);
  };

  const handleVerifyOwnerUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    setVerifyingUnlock(true);
    try {
      const res = await fetch('/api/owner-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: ownerPinInput, verifyOnly: true }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setUnlockError(data.error ?? 'PIN Owner salah.');
        return;
      }
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(LOCKED_BRANCH_KEY);
      }
      setLockedBranchId(null);
      setOwnerPinInput('');
      setUnlockModalOpen(false);
    } catch {
      setUnlockError('Gagal memverifikasi PIN Owner.');
    } finally {
      setVerifyingUnlock(false);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = createTicketSchema.safeParse({
      branchId: activeBranch.id,
      customerName,
      requestedBarberId,
      source: 'kiosk',
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Input tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      const ticket = await repo.createTicket(parsed.data);
      const aheadCount = waitingTickets.filter((t) =>
        requestedBarberId
          ? t.requestedBarberId === requestedBarberId || t.requestedBarberId === null
          : true,
      ).length;
      const barberLabel = requestedBarberId
        ? branchBarbers.find((b) => b.id === requestedBarberId)?.name ?? 'Kapster'
        : 'Siapa Saja (Tercepat)';

      const job: ThermalPrintJob = {
        kind: 'queue',
        branch: activeBranch,
        ticket,
        barberLabel,
        aheadCount,
      };
      if (activeBranch.printerMode === 'rawbt') {
        dispatchQueuePrint(job, 'rawbt');
      }
      setPrintJob(job);
      setCustomerName('');
      setRequestedBarberId(null);
      await refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengambil nomor antrian.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <div className="h-[2px] w-full bg-[var(--accent-crimson)] no-print" />
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 sm:px-5 lg:px-6 no-print">
        <div className="flex min-h-14 w-full flex-wrap items-center justify-between gap-2.5 py-2">
          <div className="flex items-center gap-3">
            <span className="font-display text-[1.5rem] font-extrabold leading-none text-[var(--text-primary)]">
              THE CUTBOX
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isBranchLocked ? (
              <>
                <span className="inline-flex h-11 items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] sm:text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                  {activeBranch.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOwnerPinInput('');
                    setUnlockError('');
                    setUnlockModalOpen(true);
                  }}
                  className="h-11 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] font-medium text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Ganti Cabang
                </button>
              </>
            ) : (
              <>
                <label htmlFor="kiosk-branch-select" className="sr-only">
                  Pilih cabang
                </label>
                <select
                  id="kiosk-branch-select"
                  value={activeBranch.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    if (typeof window !== 'undefined') {
                      window.localStorage.setItem(ACTIVE_BRANCH_KEY, nextId);
                    }
                    setSelectedBranchId(nextId);
                    setRequestedBarberId(null);
                  }}
                  className="h-11 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] sm:text-[0.9375rem] font-semibold text-[var(--text-primary)]"
                >
                  {snapshot.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleLockBranch}
                  className="h-11 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                >
                  Kunci Cabang
                </button>
              </>
            )}

            <span className="hidden sm:inline px-1.5 text-[0.9375rem] font-semibold text-[var(--text-muted)] tabular-nums">
              {clockLabel} WIB
            </span>

            <Link
              href="/barber"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.localStorage.setItem(ACTIVE_BRANCH_KEY, activeBranch.id);
                }
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
            >
              <LockIcon className="h-4 w-4" />
              <span>Kapster</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="grid w-full flex-1 md:grid-cols-12 no-print">
        <section className="md:col-span-7 p-4 sm:p-6 lg:p-10">
          <h1 className="font-display text-[2rem] sm:text-[2.25rem] font-extrabold leading-[1.05] text-[var(--text-primary)]">
            AMBIL NOMOR ANTRIAN CUKUR
          </h1>
          <p className="mt-1.5 text-[0.9375rem] text-[var(--text-muted)]">
            Pilih kapster lalu tekan tombol cetak untuk mengambil tiket kertas.
          </p>

          <form onSubmit={handleSubmitTicket} className="mt-5 space-y-5">
            <div>
              <div className="mb-2.5 text-[0.8125rem] font-semibold text-[var(--text-muted)]">
                1. Pilih Kapster
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3" role="radiogroup" aria-label="Pilih kapster">
                <button
                  type="button"
                  role="radio"
                  aria-checked={requestedBarberId === null}
                  onClick={() => setRequestedBarberId(null)}
                  className={`min-w-0 flex min-h-[82px] flex-col justify-between gap-2 rounded border p-3 sm:flex-row sm:items-center sm:p-4 text-left transition-colors ${
                    requestedBarberId === null
                      ? 'border-[var(--text-primary)] border-l-2 border-l-[var(--accent-crimson)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[0.9375rem] font-semibold">Siapa Saja</div>
                    <div className="truncate text-[0.8125rem] text-[var(--text-muted)]">
                      Kursi tercepat
                    </div>
                  </div>
                  <span className="text-[0.8125rem] font-semibold tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                    {waitingTickets.length} antri
                  </span>
                </button>

                {branchBarbers.map((barber) => {
                  const isSelected = requestedBarberId === barber.id;
                  const busy = todayTickets.some(
                    (t) => t.status === 'in_progress' && t.assignedBarberId === barber.id,
                  );
                  const barberQueue = waitingTickets.filter(
                    (t) => t.requestedBarberId === barber.id,
                  ).length;

                  return (
                    <button
                      key={barber.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setRequestedBarberId(barber.id)}
                      className={`min-w-0 flex min-h-[82px] flex-col justify-between gap-2 rounded border p-3 sm:flex-row sm:items-center sm:p-4 text-left transition-colors ${
                        isSelected
                          ? 'border-[var(--text-primary)] border-l-2 border-l-[var(--accent-crimson)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded bg-[var(--bg-canvas)] font-display text-[1rem] font-bold text-[var(--text-primary)]">
                          {getInitials(barber.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[0.9375rem] font-semibold">{barber.name}</div>
                          <div
                            className={`text-[0.8125rem] font-medium ${
                              busy ? 'text-[var(--status-warning)]' : 'text-[var(--status-success)]'
                            }`}
                          >
                            {busy ? 'Sedang Cukur' : 'Tersedia'}
                          </div>
                        </div>
                      </div>
                      <span className="text-[0.8125rem] font-semibold tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {barberQueue} antri
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="kiosk-customer-name"
                className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
              >
                2. Nama Panggilan (Opsional)
              </label>
              <input
                id="kiosk-customer-name"
                type="text"
                maxLength={40}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Andi"
                className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[0.9375rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {formError ? (
              <p role="alert" className="text-[0.8125rem] font-medium text-[var(--status-danger)]">
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-14 w-full items-center justify-center gap-3 rounded bg-[var(--accent-crimson)] px-6 text-[1.125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60 transition-colors"
            >
              <PrinterIcon className="h-5 w-5" />
              {submitting ? 'Membuat Nomor Antrian...' : 'Ambil Nomor & Cetak Tiket'}
            </button>
          </form>
        </section>

        <div className="md:col-span-5 flex flex-col">
          <div className="flex-1 flex flex-col [&>aside]:flex-1">
            <LiveQueueStrip tickets={todayTickets} barbers={snapshot.barbers} />
          </div>
        </div>
      </main>

      <Modal
        open={unlockModalOpen}
        title="Buka Kunci Cabang Tablet"
        onClose={() => setUnlockModalOpen(false)}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleVerifyOwnerUnlock} className="space-y-4">
          <p className="text-[0.875rem] text-[var(--text-muted)]">
            Masukkan password atau PIN Owner untuk mengganti cabang yang dikunci di tablet ini.
          </p>
          <div>
            <label
              htmlFor="kiosk-owner-unlock-pin"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Password / PIN Owner
            </label>
            <input
              id="kiosk-owner-unlock-pin"
              type="password"
              required
              value={ownerPinInput}
              onChange={(e) => setOwnerPinInput(e.target.value)}
              placeholder="Masukkan password Owner"
              className="mt-1.5 h-12 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-medium"
            />
          </div>
          {unlockError ? (
            <p role="alert" className="text-[0.8125rem] font-medium text-[var(--status-danger)]">
              {unlockError}
            </p>
          ) : null}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setUnlockModalOpen(false)}
              className="h-11 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[0.9375rem] font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={verifyingUnlock}
              className="h-11 flex-1 rounded bg-[var(--accent-crimson)] text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60"
            >
              {verifyingUnlock ? 'Memeriksa...' : 'Buka Kunci'}
            </button>
          </div>
        </form>
      </Modal>

      <ThermalTicketModal
        job={printJob}
        onClose={() => setPrintJob(null)}
        closeLabel="Selesai (Pelanggan Berikutnya)"
      />
    </div>
  );
}
