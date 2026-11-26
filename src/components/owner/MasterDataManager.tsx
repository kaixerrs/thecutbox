'use client';

import { useState } from 'react';
import type { CutboxSnapshot } from '@/types/cutbox';
import type { CutboxRepository } from '@/lib/services/repository';
import { BranchPrinterSettings } from '@/components/owner/BranchPrinterSettings';
import { BarberMasterPanel } from '@/components/owner/BarberMasterPanel';
import { ServicePricePanel } from '@/components/owner/ServicePricePanel';

interface MasterDataManagerProps {
  snapshot: CutboxSnapshot;
  repo: CutboxRepository;
  onRefresh: () => Promise<void>;
}

export function MasterDataManager({ snapshot, repo, onRefresh }: MasterDataManagerProps) {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  return (
    <div className="space-y-8">
      {feedback ? (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`border-l-2 bg-[var(--bg-surface)] px-4 py-3 text-[0.9375rem] ${
            feedback.type === 'err'
              ? 'border-[var(--status-danger)] text-[var(--status-danger)]'
              : 'border-[var(--status-success)] text-[var(--status-success)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <BranchPrinterSettings
        branches={snapshot.branches}
        onSaveBranch={async (branch) => {
          await repo.updateBranch(branch);
          await onRefresh();
        }}
        onFeedback={handleFeedback}
      />

      <div className="grid gap-8 border-t border-[var(--border-subtle)] pt-7 lg:grid-cols-2">
        <BarberMasterPanel
          branches={snapshot.branches}
          barbers={snapshot.barbers}
          onCreateBarber={async (input) => {
            await repo.createBarber(input);
            await onRefresh();
          }}
          onToggleBarber={async (barberId, isActive) => {
            await repo.toggleBarberActive(barberId, isActive);
            await onRefresh();
          }}
          onFeedback={handleFeedback}
        />

        <ServicePricePanel
          branches={snapshot.branches}
          services={snapshot.services}
          branchPrices={snapshot.branchPrices}
          onAddService={async (input) => {
            await repo.upsertService(input);
            await onRefresh();
          }}
          onToggleService={async (serviceId, isActive) => {
            await repo.toggleServiceActive(serviceId, isActive);
            await onRefresh();
          }}
          onSetOverride={async (branchId, serviceId, price) => {
            await repo.setBranchPriceOverride(branchId, serviceId, price);
            await onRefresh();
          }}
          onFeedback={handleFeedback}
        />
      </div>
    </div>
  );
}
