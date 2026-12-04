import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { t } from '../utils/i18n.js';

const FIXED_QUICK_AMOUNTS = [1000, 1500, 2000, 2500, 3000, 5000];

export function FixedAmountSheet({
  isOpen,
  lang,
  currentFixedAmount = 0,
  memberCount = 0,
  onClose,
  onApply,
}) {
  const [amount, setAmount] = useState('');
  const [applyToExisting, setApplyToExisting] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setAmount(currentFixedAmount > 0 ? String(currentFixedAmount) : '');
    setApplyToExisting(true);
  }, [isOpen, currentFixedAmount]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = amount === '' ? 0 : Number(amount);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setError(t(lang, 'fixedPerPersonLabel'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onApply({ allottedAmount: numeric, applyToExisting });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update fixed amount');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fixed-sheet-title"
      onClick={() => !saving && onClose()}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 id="fixed-sheet-title" className="sheet-title">
            {t(lang, 'setFixedTitle')}
          </h2>
          <button type="button" className="close-btn" onClick={onClose} disabled={saving}>
            <X size={18} />
          </button>
        </div>

        <form
          style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          onSubmit={handleSubmit}
        >
          <div className="sheet-body">
            <div className="form-stack">
              <div className="form-field">
                <label className="form-label" htmlFor="fixed-amount-input">
                  {t(lang, 'fixedPerPersonLabel')}
                </label>
                <input
                  id="fixed-amount-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="1"
                  className="form-input tabular-nums"
                  placeholder="3000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <div className="quick-chips-wrap" style={{ marginTop: '4px' }}>
                  {FIXED_QUICK_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`quick-chip ${Number(amount) === val ? 'selected' : ''}`}
                      onClick={() => setAmount(String(val))}
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              {memberCount > 0 && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#44403c',
                    background: '#fffbf5',
                    border: '1px solid #ebd9c3',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={applyToExisting}
                    onChange={(e) => setApplyToExisting(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#b45309' }}
                  />
                  <span>{t(lang, 'applyFixedToAll', { count: memberCount })}</span>
                </label>
              )}

              {error && <div className="form-error">{error}</div>}
            </div>
          </div>

          <div className="sheet-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              {t(lang, 'cancel')}
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? t(lang, 'applying') : t(lang, 'saveFixedAmount')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
