import { useStorageMode } from './storage-status';
import './StorageNotice.css';

const warning =
  'Public demo identity only. Do not enter real or confidential data.';
const persistent =
  'Local SQLite storage: accepted fictional work and exact history survive API restarts. Interrupted council work is not resumed.';

export function StorageNotice({
  authenticated = false,
}: { authenticated?: boolean } = {}) {
  const mode = useStorageMode();
  const identityWarning = authenticated
    ? 'Fictional authenticated identity only. No production identity provider. Do not enter real or confidential data.'
    : warning;
  return (
    <p
      className="demo-notice storage-notice"
      data-sizing={`${persistent} ${identityWarning}`}
      aria-live="polite"
      aria-label="Storage mode"
    >
      <span>
        {mode === 'sqlite'
          ? persistent
          : mode === 'memory'
            ? 'In-memory storage: work and audit reset when the API restarts.'
            : 'Storage mode unavailable. Confirm API status before relying on restart persistence.'}{' '}
        {identityWarning}
      </span>
    </p>
  );
}
