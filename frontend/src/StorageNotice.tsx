import { useEffect, useState } from 'react';
import type { components } from './api.generated';

type Health = components['schemas']['HealthResponse'];

export function StorageNotice() {
  const [mode, setMode] = useState<Health['storage_mode']>();
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Storage status unavailable');
        const health = (await response.json()) as Health;
        if (!controller.signal.aborted) setMode(health.storage_mode);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMode(undefined);
      });
    return () => controller.abort();
  }, []);
  return (
    <p className="demo-notice" aria-live="polite" aria-label="Storage mode">
      {mode === 'sqlite'
        ? 'Local SQLite storage: accepted fictional work and exact history survive API restarts. Interrupted council work is not resumed.'
        : mode === 'memory'
          ? 'In-memory storage: work and audit reset when the API restarts.'
          : 'Storage mode unavailable. Confirm API status before relying on restart persistence.'}{' '}
      Public demo identity only. Do not enter real or confidential data.
    </p>
  );
}
