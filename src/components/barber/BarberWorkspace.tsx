'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { Barber, QueueTicket } from '@/types/cutbox';
import { useCutboxStore } from '@/hooks/useCutboxStore';
import { dispatchReceiptPrint } from '@/lib/printer/printService';
import { getTodayDateKey } from '@/lib/utils/format';
import { PinGate } from '@/components/barber/PinGate';
import { BarberQueueList } from '@/components/barber/BarberQueueList';
import { BarberRecapPanel } from '@/components/barber/BarberRecapPanel';
import { CheckoutModal } from '@/components/barber/CheckoutModal';
import { CancelTicketModal } from '@/components/barber/CancelTicketModal';
import { BlindClosingPanel } from '@/components/barber/BlindClosingPanel';
import { ThermalTicketModal, type ThermalPrintJob } from '@/components/printer/ThermalTicketModal';
import { ErrorView, LoadingView } from '@/components/ui/StateViews';
import { LockIcon } from '@/components/ui/Icons';

type BarberTab = 'queue' | 'recap' | 'closing';

const ACTIVE_BRANCH_KEY = 'cutbox_active_branch_id';
const LOCKED_BRANCH_KEY = 'cutbox_locked_branch_id';

export function BarberWorkspace() {
  const searchParams = useSearchParams();
  const branchParam = searchParams.get('branch');

  const { snapshot, loading, error, refresh, repo } = useCutboxStore();
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    if (branchParam) return branchParam;
    if (typeof window !== 'undefined') {
      return (
        window.localStorage.getItem(LOCKED_BRANCH_KEY) ??
        window.localStorage.getItem(ACTIVE_BRANCH_KEY) ??
        ''
      );
    }
    return '';
  });
  const [unlockedBarber, setUnlockedBarber] = useState<Barber | null>(null);
  const [activeTab, setActiveTab] = useState<BarberTab>('queue');
  const [checkoutTicket, setCheckoutTicket] = useState<QueueTicket | null>(null);
  const [cancelTicket, setCancelTicket] = useState<QueueTicket | null>(null);
  const [printJob, setPrintJob] = useState<ThermalPrintJob | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <LoadingView label="Bentar, lagi buka Mode Kapster..." />
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <ErrorView message={error ?? 'Data cabangnya nggak kebaca.'} onRetry={refresh} />
      </div>
    );
  }

  const activeBranch =
    snapshot.branches.find((b) => b.id === selectedBranchId) ??
    snapshot.branches.find((b) => b.id === branchParam) ??
    snapshot.branches[0];

  const currentBarber =
    snapshot.barbers.find(
      (b) => b.id === unlockedBarber?.id && b.isActive && b.branchId === activeBranch.id,
    ) ?? null;

  if (!currentBarber) {
    return (
      <div className="min-h-dvh bg-[var(--bg-canvas)] px-4 py-6 sm:px-6">
        <div className="mx-auto mb-6 flex max-w-[380px] items-center justify-between">
          <span className="font-display text-[1.5rem] font-extrabold text-[var(--text-primary)]">
            THE CUTBOX
          </span>
          <Link
            href="/"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.localStorage.setItem(ACTIVE_BRANCH_KEY, activeBranch.id);
              }
            }}
            className="inline-flex h-11 items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Kembali ke Kiosk
          </Link>
        </div>
        <PinGate
          branches={snapshot.branches}
          barbers={snapshot.barbers}
          selectedBranchId={activeBranch.id}
          onSelectBranch={(id) => {
            if (typeof window !== 'undefined') {
              window.localStorage.setItem(ACTIVE_BRANCH_KEY, id);
            }
            setSelectedBranchId(id);
            setUnlockedBarber(null);
          }}
          onUnlock={(barber) => setUnlockedBarber(barber)}
        />
      </div>
    );
  }

  const todayKey = getTodayDateKey();
  const branchTicketsToday = snapshot.tickets.filter(
    (t) => t.branchId === activeBranch.id && t.serviceDate === todayKey,
  );
  const activeQueue = branchTicketsToday.filter(
    (t) => t.status === 'in_progress' || t.status === 'waiting',
  );
  const barberMap = new Map(snapshot.barbers.map((b) => [b.id, b.name]));
  const myTransactionsToday = snapshot.transactions.filter(
    (tx) =>
      tx.branchId === activeBranch.id &&
      tx.barberId === currentBarber.id &&
      getTodayDateKey(new Date(tx.createdAt)) === todayKey,
  );
  const myCashToday = myTransactionsToday
    .filter((tx) => tx.paymentMethod === 'cash')
    .reduce((sum, tx) => sum + tx.totalAmount, 0);
  const myQrisToday = myTransactionsToday
    .filter((tx) => tx.paymentMethod === 'qris')
    .reduce((sum, tx) => sum + tx.totalAmount, 0);

  const handleStartTicket = async (ticketId: string) => {
    setActionError(null);
    setBusyTicketId(ticketId);
    try {
      await repo.startTicket(ticketId, currentBarber.id);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memulai cukuran.');
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleWalkIn = async () => {
    setActionError(null);
    setBusyTicketId('walkin');
    try {
      const ticket = await repo.createTicket({
        branchId: activeBranch.id,
        customerName: 'Walk-in',
        requestedBarberId: currentBarber.id,
        source: 'barber_walkin',
      });
      await repo.startTicket(ticket.id, currentBarber.id);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal membuat tiket walk-in.');
    } finally {
      setBusyTicketId(null);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      <div className="h-[2px] w-full bg-[var(--accent-crimson)] no-print" />
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 sm:px-5 lg:px-6 no-print">
        <div className="flex min-h-14 w-full flex-wrap items-center justify-between gap-3 py-2">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-[1.5rem] font-extrabold leading-none text-[var(--text-primary)]">
              {currentBarber.name.toUpperCase()}
            </span>
            <span className="text-[0.8125rem] text-[var(--text-muted)]">
              {activeBranch.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.localStorage.setItem(ACTIVE_BRANCH_KEY, activeBranch.id);
                }
              }}
              className="inline-flex h-11 items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              Ke Kiosk
            </Link>
            <button
              type="button"
              onClick={() => setUnlockedBarber(null)}
              className="inline-flex h-11 items-center gap-2 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <LockIcon className="h-4 w-4" />
              Ganti Kapster
            </button>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-3 py-6 sm:px-5 lg:px-6 no-print">
        <div
          className="mb-6 flex overflow-x-auto flex-nowrap gap-6 border-b border-[var(--border-subtle)] whitespace-nowrap"
          role="tablist"
          aria-label="Menu kapster"
        >
          {[
            { key: 'queue' as const, label: `Antrian (${activeQueue.length})` },
            { key: 'recap' as const, label: `Rekap Gue (${myTransactionsToday.length})` },
            { key: 'closing' as const, label: 'Tutup Shift' },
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

        {actionError ? (
          <p
            role="alert"
            className="mb-4 border-l-2 border-[var(--status-danger)] bg-[var(--bg-surface)] px-4 py-3 text-[0.8125rem] text-[var(--status-danger)]"
          >
            {actionError}
          </p>
        ) : null}

        {activeTab === 'queue' ? (
          <BarberQueueList
            branchName={activeBranch.name}
            activeQueue={activeQueue}
            barberMap={barberMap}
            busyTicketId={busyTicketId}
            onWalkIn={handleWalkIn}
            onStartTicket={handleStartTicket}
            onCheckoutTicket={setCheckoutTicket}
            onCancelTicket={setCancelTicket}
          />
        ) : null}

        {activeTab === 'recap' ? (
          <BarberRecapPanel
            transactions={myTransactionsToday}
            tickets={snapshot.tickets}
            cashTotal={myCashToday}
            qrisTotal={myQrisToday}
            onPrintReceipt={(tx, ticketCode) =>
              setPrintJob({
                kind: 'receipt',
                branch: activeBranch,
                transaction: tx,
                barberName: currentBarber.name,
                ticketCode,
              })
            }
          />
        ) : null}

        {activeTab === 'closing' ? (
          <BlindClosingPanel
            branchId={activeBranch.id}
            branchName={activeBranch.name}
            barberId={currentBarber.id}
            barberName={currentBarber.name}
            onSubmitClosing={async (payload) => {
              await repo.submitBlindClosing(payload);
              await refresh();
            }}
          />
        ) : null}
      </main>

      <CheckoutModal
        ticket={checkoutTicket}
        branchId={activeBranch.id}
        barberId={currentBarber.id}
        services={snapshot.services}
        branchPrices={snapshot.branchPrices}
        onClose={() => setCheckoutTicket(null)}
        onConfirm={async (payload) => {
          const { ticket, transaction } = await repo.completeCheckout(payload);
          setCheckoutTicket(null);
          const job: ThermalPrintJob = {
            kind: 'receipt',
            branch: activeBranch,
            transaction,
            barberName: currentBarber.name,
            ticketCode: ticket.ticketCode,
          };
          if (activeBranch.printerMode === 'rawbt') {
            dispatchReceiptPrint(job, 'rawbt');
          }
          setPrintJob(job);
          await refresh();
        }}
      />

      <CancelTicketModal
        ticket={cancelTicket}
        barberId={currentBarber.id}
        onClose={() => setCancelTicket(null)}
        onConfirm={async (ticketId, reason) => {
          await repo.cancelTicket({ ticketId, barberId: currentBarber.id, reason });
          setCancelTicket(null);
          await refresh();
        }}
      />

      <ThermalTicketModal job={printJob} onClose={() => setPrintJob(null)} />
    </div>
  );
}
