'use client';

import { useState } from 'react';
import type { Branch, PrinterMode, PrinterWidth } from '@/types/cutbox';
import { updateBranchSchema } from '@/types/schemas';

interface BranchPrinterSettingsProps {
  branches: Branch[];
  onSaveBranch: (
    branch: Pick<
      Branch,
      'id' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

function formatPrinterModeLabel(mode: PrinterMode): string {
  if (mode === 'rawbt') return 'Cetak Otomatis Tablet';
  if (mode === 'browser') return 'Dialog Cetak Browser';
  return 'Tampil di Layar Saja';
}

export function BranchPrinterSettings({
  branches,
  onSaveBranch,
  onFeedback,
}: BranchPrinterSettingsProps) {
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;
    const parsed = updateBranchSchema.safeParse(editingBranch);
    if (!parsed.success) {
      onFeedback('err', parsed.error.issues[0]?.message ?? 'Periksa data cabang.');
      return;
    }
    try {
      await onSaveBranch(parsed.data);
      setEditingBranch(null);
      onFeedback('ok', 'Pengaturan cabang dan thermal printer diperbarui.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal menyimpan cabang.');
    }
  };

  return (
    <section>
      <h2 className="text-[1.125rem] font-semibold tracking-tight text-[var(--text-primary)]">
        Cabang &amp; Konfigurasi Thermal Printer
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {branches.map((branch) => (
          <div
            key={branch.id}
            className="min-w-0 last:odd:col-span-2 lg:last:odd:col-span-1 flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-5"
          >
            <div className="min-w-0">
              <div className="truncate text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                {branch.name}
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
            <button
              type="button"
              onClick={() => setEditingBranch({ ...branch })}
              className="mt-3.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
            >
              Edit Cabang
            </button>
          </div>
        ))}
      </div>

      {editingBranch ? (
        <form
          onSubmit={handleSave}
          className="mt-4 grid gap-4 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="edit-branch-name"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Nama Cabang
            </label>
            <input
              id="edit-branch-name"
              type="text"
              value={editingBranch.name}
              onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
              className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
            />
          </div>
          <div>
            <label
              htmlFor="edit-branch-address"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Alamat Cabang
            </label>
            <input
              id="edit-branch-address"
              type="text"
              value={editingBranch.address}
              onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })}
              className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
            />
          </div>
          <div>
            <label
              htmlFor="edit-printer-mode"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Mode Cetak Thermal
            </label>
            <select
              id="edit-printer-mode"
              value={editingBranch.printerMode}
              onChange={(e) =>
                setEditingBranch({ ...editingBranch, printerMode: e.target.value as PrinterMode })
              }
              className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
            >
              <option value="preview">Tampil di Layar Saja (Tanpa Cetak Langsung)</option>
              <option value="rawbt">Cetak Otomatis Tablet (Printer Thermal)</option>
              <option value="browser">Dialog Cetak Browser (Komputer / USB)</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="edit-printer-width"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Ukuran Kertas Thermal
            </label>
            <select
              id="edit-printer-width"
              value={editingBranch.printerWidth}
              onChange={(e) =>
                setEditingBranch({
                  ...editingBranch,
                  printerWidth: e.target.value as PrinterWidth,
                })
              }
              className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
            >
              <option value="58mm">58mm</option>
              <option value="80mm">80mm</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="edit-receipt-footer"
              className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
            >
              Catatan Bawah Struk
            </label>
            <input
              id="edit-receipt-footer"
              type="text"
              value={editingBranch.receiptFooter}
              onChange={(e) =>
                setEditingBranch({ ...editingBranch, receiptFooter: e.target.value })
              }
              className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
            />
          </div>
          <div className="sm:col-span-2 flex gap-3">
            <button
              type="button"
              onClick={() => setEditingBranch(null)}
              className="h-11 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-11 rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
            >
              Simpan Pengaturan Cabang
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
