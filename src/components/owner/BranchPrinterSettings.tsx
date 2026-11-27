'use client';

import { useState } from 'react';
import type { Branch, PrinterMode } from '@/types/cutbox';
import { createBranchSchema, updateBranchSchema } from '@/types/schemas';
import { BranchEditorForm, type BranchFormValues } from '@/components/owner/BranchEditorForm';

interface BranchPrinterSettingsProps {
  branches: Branch[];
  onCreateBranch: (
    branch: Pick<
      Branch,
      'code' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ) => Promise<void>;
  onSaveBranch: (
    branch: Pick<
      Branch,
      'id' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ) => Promise<void>;
  onDeleteBranch: (branchId: string) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

function formatPrinterModeLabel(mode: PrinterMode): string {
  if (mode === 'rawbt') return 'Auto-Cetak Tablet';
  if (mode === 'browser') return 'Cetak Komputer / USB';
  return 'Layar Aja';
}

function suggestNextBranchCode(branches: Branch[]): string {
  const used = new Set(branches.map((b) => b.code.toUpperCase()));
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    if (!used.has(letter)) return letter;
  }
  return `C${branches.length + 1}`;
}

export function BranchPrinterSettings({
  branches,
  onCreateBranch,
  onSaveBranch,
  onDeleteBranch,
  onFeedback,
}: BranchPrinterSettingsProps) {
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formValues, setFormValues] = useState<BranchFormValues>({
    code: '',
    name: '',
    address: '',
    phone: '',
    printerMode: 'preview',
    printerWidth: '58mm',
    receiptFooter: 'Terima kasih sudah cukur di The Cutbox.',
  });

  const openCreateForm = () => {
    setFormMode('create');
    setEditingBranchId(null);
    setConfirmDeleteId(null);
    setFormValues({
      code: suggestNextBranchCode(branches),
      name: '',
      address: '',
      phone: '',
      printerMode: 'preview',
      printerWidth: '58mm',
      receiptFooter: 'Terima kasih sudah cukur di The Cutbox.',
    });
  };

  const openEditForm = (branch: Branch) => {
    setFormMode('edit');
    setEditingBranchId(branch.id);
    setConfirmDeleteId(null);
    setFormValues({
      code: branch.code,
      name: branch.name,
      address: branch.address,
      phone: branch.phone,
      printerMode: branch.printerMode,
      printerWidth: branch.printerWidth,
      receiptFooter: branch.receiptFooter,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMode) return;

    if (formMode === 'create') {
      const parsed = createBranchSchema.safeParse(formValues);
      if (!parsed.success) {
        onFeedback('err', parsed.error.issues[0]?.message ?? 'Cek lagi data cabangnya.');
        return;
      }
      setBusy(true);
      try {
        await onCreateBranch(parsed.data);
        setFormMode(null);
        onFeedback('ok', `Sip, cabang ${parsed.data.name} udah ditambah.`);
      } catch (err) {
        onFeedback('err', err instanceof Error ? err.message : 'Waduh, gagal nambah cabang.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!editingBranchId) return;
    const parsed = updateBranchSchema.safeParse({ ...formValues, id: editingBranchId });
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Cek lagi data cabangnya.');
      return;
    }
    setBusy(true);
    try {
      await onSaveBranch(parsed.data);
      setFormMode(null);
      setEditingBranchId(null);
      onFeedback('ok', 'Sip, pengaturan cabang udah kesimpen.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Waduh, gagal nyimpen cabang.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async (branch: Branch) => {
    setBusy(true);
    try {
      await onDeleteBranch(branch.id);
      setConfirmDeleteId(null);
      if (editingBranchId === branch.id) {
        setFormMode(null);
        setEditingBranchId(null);
      }
      onFeedback('ok', `Cabang ${branch.name} udah dihapus.`);
    } catch (err) {
      setConfirmDeleteId(null);
      onFeedback('err', err instanceof Error ? err.message : 'Gagal hapus cabang.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
          Cabang &amp; Printer ({branches.length})
        </h2>
        <button
          type="button"
          onClick={openCreateForm}
          className="h-11 rounded bg-[var(--accent-crimson)] px-4 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
        >
          Tambah Cabang
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {branches.map((branch) => {
          const isConfirming = confirmDeleteId === branch.id;
          return (
            <div
              key={branch.id}
              className="min-w-0 flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                    {branch.name}
                  </div>
                  <span className="shrink-0 rounded border border-[var(--border-strong)] px-2 py-0.5 text-[0.8125rem] font-bold text-[var(--text-muted)]">
                    {branch.code}
                  </span>
                </div>
                <div className="mt-1 truncate text-[0.8125rem] text-[var(--text-muted)]">
                  {branch.address || 'Alamat belum diisi'}
                </div>
                <div className="mt-2 text-[0.8125rem] text-[var(--text-muted)]">
                  Printer:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {formatPrinterModeLabel(branch.printerMode)} ({branch.printerWidth})
                  </strong>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2">
                {isConfirming ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleConfirmDelete(branch)}
                      className="h-11 flex-1 rounded bg-[var(--accent-crimson)] px-3 text-[0.8125rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors disabled:opacity-50"
                    >
                      Yakin Hapus
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-11 rounded border border-[var(--border-strong)] px-3 text-[0.8125rem] font-semibold text-[var(--text-muted)]"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditForm(branch)}
                      className="h-11 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                    >
                      Edit Cabang
                    </button>
                    {branches.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(branch.id)}
                        className="h-11 rounded border border-[var(--border-strong)] px-3 text-[0.8125rem] font-semibold text-[var(--text-muted)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)] transition-colors"
                      >
                        Hapus
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {formMode ? (
        <BranchEditorForm
          mode={formMode}
          values={formValues}
          submitting={busy}
          onChange={setFormValues}
          onCancel={() => {
            setFormMode(null);
            setEditingBranchId(null);
          }}
          onSubmit={handleSubmit}
        />
      ) : null}
    </section>
  );
}
