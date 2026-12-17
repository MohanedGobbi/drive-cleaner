import { XIcon } from './icons';

export default function ConfirmModal({
  title,
  body,
  items = [],
  confirmLabel = 'Confirm',
  danger = false,
  busy = false,
  progressText = '',
  error = '',
  confirmDisabled = false,
  children,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="modal-overlay" onClick={() => !busy && onCancel()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex-row justify-between">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onCancel} disabled={busy} aria-label="Close">
            <XIcon />
          </button>
        </div>
        <div className="modal-body">{body}</div>

        {items.length > 0 && (
          <div className="modal-path-list">
            {items.map((item, i) => <div key={i} title={item}>{item}</div>)}
          </div>
        )}

        {children}

        {busy && (
          <div className="status-line mt-4">
            <span className="spinner" />
            <span className="status-line-text">{progressText}</span>
          </div>
        )}
        {!busy && error && (
          <div className="status-line mt-4" style={{ color: 'var(--color-danger)' }}>
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button className="secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy || confirmDisabled}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
