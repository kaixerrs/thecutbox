import { Suspense } from 'react';
import { KioskWorkspace } from '@/components/kiosk/KioskWorkspace';
import { LoadingView } from '@/components/ui/StateViews';

export default function KioskPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6">
          <LoadingView label="Memuat layar Kiosk antrian..." />
        </div>
      }
    >
      <KioskWorkspace />
    </Suspense>
  );
}
