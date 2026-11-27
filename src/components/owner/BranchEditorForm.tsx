'use client';

import type { PrinterMode, PrinterWidth } from '@/types/cutbox';

export interface BranchFormValues {
  code: string;
  name: string;
  address: string;
  phone: string;
  printerMode: PrinterMode;
  printerWidth: PrinterWidth;
  receiptFooter: string;
}

interface BranchEditorFormProps {
  mode: 'create' | 'edit';
  values: BranchFormValues;
  submitting: boolean;
  onChange: (next: BranchFormValues) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function BranchEditorForm({
  mode,
  values,
  submitting,
  onChange,
  onCancel,
  onSubmit,
}: BranchEditorFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 grid gap-4 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2"
    >
      {mode === 'create' ? (
        <div>
          <label
            htmlFor="branch-form-code"
            className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
          >
            Kode Tiket Cabang (1-4 Huruf)
          </label>
          <input
            id="branch-form-code"
            type="text"
            required
            maxLength={4}
            value={values.code}
            onChange={(e) =>
              onChange({
                ...values,
                code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
              })
            }
            placeholder="D"
            className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem] uppercase"
          />
        </div>
      ) : null}

      <div>
        <label
          htmlFor="branch-form-name"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Nama Cabang
        </label>
        <input
          id="branch-form-name"
          type="text"
          required
          value={values.name}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          placeholder="The Cutbox Pondok Indah"
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
        />
      </div>

      <div>
        <label
          htmlFor="branch-form-address"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Alamat Cabang
        </label>
        <input
          id="branch-form-address"
          type="text"
          value={values.address}
          onChange={(e) => onChange({ ...values, address: e.target.value })}
          placeholder="Jl. Raya ..."
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
        />
      </div>

      <div>
        <label
          htmlFor="branch-form-printer-mode"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Mode Cetak Thermal
        </label>
        <select
          id="branch-form-printer-mode"
          value={values.printerMode}
          onChange={(e) => onChange({ ...values, printerMode: e.target.value as PrinterMode })}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
        >
          <option value="preview">Tampil di Layar Saja (Tanpa Cetak Langsung)</option>
          <option value="rawbt">Cetak Otomatis Tablet (Printer Thermal)</option>
          <option value="browser">Cetak Komputer / USB</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="branch-form-printer-width"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Ukuran Kertas Thermal
        </label>
        <select
          id="branch-form-printer-width"
          value={values.printerWidth}
          onChange={(e) => onChange({ ...values, printerWidth: e.target.value as PrinterWidth })}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
        >
          <option value="58mm">58mm</option>
          <option value="80mm">80mm</option>
        </select>
      </div>

      <div className={mode === 'create' ? '' : 'sm:col-span-2'}>
        <label
          htmlFor="branch-form-footer"
          className="block text-[0.8125rem] font-semibold text-[var(--text-muted)]"
        >
          Catatan Bawah Struk
        </label>
        <input
          id="branch-form-footer"
          type="text"
          value={values.receiptFooter}
          onChange={(e) => onChange({ ...values, receiptFooter: e.target.value })}
          className="mt-1.5 h-11 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[0.9375rem]"
        />
      </div>

      <div className="sm:col-span-2 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={submitting}
          onClick={onCancel}
          className="h-11 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[0.9375rem] font-semibold"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="h-11 rounded bg-[var(--accent-crimson)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors disabled:opacity-50"
        >
          {submitting
            ? 'Nyimpen...'
            : mode === 'create'
              ? 'Tambah Cabang'
              : 'Simpan Pengaturan Cabang'}
        </button>
      </div>
    </form>
  );
}
