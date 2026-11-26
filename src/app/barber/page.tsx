import { Suspense } from 'react';
import { BarberWorkspace } from '@/components/barber/BarberWorkspace';
import { LoadingView } from '@/components/ui/StateViews';

export default function BarberPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-6">
          <LoadingView label="Memuat Mode Kapster..." />
        </div>
      }
    >
      <BarberWorkspace />
    </Suspense>
  );
}
