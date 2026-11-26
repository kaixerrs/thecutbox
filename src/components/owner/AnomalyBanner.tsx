import type { AnomalyAlert } from '@/types/cutbox';
import { AlertIcon, CheckIcon } from '@/components/ui/Icons';

export function AnomalyBanner({ alerts }: { alerts: AnomalyAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div
        role="status"
        className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3 text-[0.8125rem] text-[var(--text-muted)]"
      >
        <CheckIcon className="h-4 w-4 shrink-0 text-[var(--status-success)]" />
        <span>
          Status pengawasan bersih: belum ada pembatalan tinggi, antrian menggantung, atau selisih kas minus.
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="Peringatan pengawasan cabang"
      className="border-l-2 border-[var(--accent-crimson)] bg-[var(--bg-surface)] px-4 py-3.5"
    >
      <div className="flex items-center gap-2 text-[var(--status-danger)]">
        <AlertIcon className="h-4 w-4 shrink-0" />
        <h2 className="text-[0.9375rem] font-semibold">
          Perlu Dicek Owner ({alerts.length} catatan)
        </h2>
      </div>
      <ul className="mt-2.5 divide-y divide-[var(--border-subtle)]">
        {alerts.map((alert) => (
          <li key={alert.id} className="py-2 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline gap-2 text-[0.9375rem]">
              <span
                className={`text-[0.8125rem] font-semibold ${
                  alert.severity === 'high'
                    ? 'text-[var(--status-danger)]'
                    : 'text-[var(--status-warning)]'
                }`}
              >
                {alert.severity === 'high' ? '[Prioritas]' : '[Perhatian]'}
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {alert.branchName}: {alert.title}
              </span>
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-[var(--text-muted)]">{alert.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
