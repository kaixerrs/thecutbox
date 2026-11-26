'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CutboxSnapshot, DataMode } from '@/types/cutbox';
import { getActiveDataMode, getCutboxRepository } from '@/lib/services';

export function useCutboxStore() {
  const [snapshot, setSnapshot] = useState<CutboxSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode] = useState<DataMode>(() => getActiveDataMode());

  const refresh = useCallback(async () => {
    try {
      const repo = getCutboxRepository();
      const data = await repo.getSnapshot();
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data The Cutbox.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const repo = getCutboxRepository();

    repo
      .getSnapshot()
      .then((data) => {
        if (!cancelled) {
          setSnapshot(data);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data The Cutbox.');
          setLoading(false);
        }
      });

    const unsubscribe = repo.subscribe(() => {
      void refresh();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [refresh]);

  return {
    snapshot,
    loading,
    error,
    mode,
    refresh,
    repo: getCutboxRepository(),
  };
}
