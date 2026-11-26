import { AlertIcon, RefreshIcon } from '@/components/ui/Icons';

export function LoadingView({ label = 'Memuat data operasional cabang...' }: { label?: string }) {
  return (
    <div
      className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="h-7 w-7 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent-crimson)] animate-spin" />
      <p className="text-[0.9375rem] text-[var(--text-muted)]">{label}</p>
    </div>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="flex flex-col items-start gap-4 rounded-md border border-[var(--status-danger)]/50 bg-[var(--bg-surface)] p-6"
      role="alert"
    >
      <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
        <AlertIcon className="h-5 w-5 shrink-0" />
        <h2 className="text-[1.125rem] font-bold">Gagal memuat data</h2>
      </div>
      <p className="text-[0.9375rem] text-[var(--text-muted)]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[var(--accent-crimson)] px-4 py-2 text-[0.9375rem] font-semibold text-white hover:bg-[var(--accent-crimson-hover)] transition-colors"
      >
        <RefreshIcon className="h-4 w-4" />
        Coba Muat Ulang
      </button>
    </div>
  );
}

export function EmptyView({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2.5 rounded-md border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <h3 className="text-[1.0625rem] font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-[0.9375rem] text-[var(--text-muted)]">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 inline-flex min-h-[44px] items-center rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-[0.875rem] font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
