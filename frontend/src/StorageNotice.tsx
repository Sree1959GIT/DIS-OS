import { useStorageMode } from './storage-status';
import './StorageNotice.css';

const warning =
  'Public demo identity only. Do not enter real or confidential data.';
const persistent =
  'Local SQLite storage: accepted fictional work and exact history survive API restarts. Interrupted council work is not resumed.';

export function StorageNotice() {
  const mode = useStorageMode();
  return (
    <p
      className="demo-notice storage-notice"
      data-sizing={`${persistent} ${warning}`}
      aria-live="polite"
      aria-label="Storage mode"
    >
      <span>
        {mode === 'sqlite'
          ? persistent
          : mode === 'memory'
            ? 'In-memory storage: work and audit reset when the API restarts.'
            : 'Storage mode unavailable. Confirm API status before relying on restart persistence.'}{' '}
        {warning}
      </span>
    </p>
  );
}
