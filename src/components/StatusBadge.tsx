import type { OpenStatus } from '../lib/hours';

export function StatusBadge({ status, hideUnknown }: { status: OpenStatus; hideUnknown?: boolean }) {
  if (hideUnknown && status.state === 'unknown') return null;
  return (
    <span className={`status status--${status.state}`}>
      <span className="status__dot" aria-hidden="true" />
      {status.label}
      {status.approximate && status.state !== 'unknown' ? <span className="muted">（僅供參考）</span> : null}
    </span>
  );
}
