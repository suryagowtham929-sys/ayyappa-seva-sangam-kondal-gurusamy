import { AlertTriangle } from 'lucide-react';
import { t } from '../utils/i18n.js';

export function ConfirmDialog({
  isOpen,
  lang = 'en',
  title,
  message,
  confirmLabel,
  busy = false,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => !busy && onCancel()}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div
              className="avatar-circle out"
              style={{ background: '#fee2e2', color: '#b91c1c', border: 'none' }}
            >
              <AlertTriangle size={20} />
            </div>
            <h2 id="confirm-dialog-title" className="sheet-title">
              {title}
            </h2>
          </div>
          <p style={{ margin: '0 0 6px', fontSize: '14px', color: '#57534e', lineHeight: 1.5 }}>
            {message}
          </p>
        </div>
        <div className="sheet-footer">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
            {t(lang, 'cancel')}
          </button>
          <button type="button" className="btn-primary danger" onClick={onConfirm} disabled={busy}>
            {busy ? '...' : confirmLabel || t(lang, 'deleteBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
