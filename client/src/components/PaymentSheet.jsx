import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { formatINR } from '../utils/format.js';
import { t, translateMode } from '../utils/i18n.js';
import { localizeUserText } from '../utils/transliterate.js';

const PAY_QUICK_AMOUNTS = [500, 1000, 1500, 2000, 3000, 5000];

export function PaymentSheet({
  isOpen,
  lang,
  onClose,
  onSave,
  editingPayment,
  prefillPayer,
  existingPayers = [],
}) {
  const [selectedName, setSelectedName] = useState('');
  const [amount, setAmount] = useState('');
  const [payChoice, setPayChoice] = useState('full');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const amountInputRef = useRef(null);

  const lockedPerson = useMemo(() => {
    if (prefillPayer) return prefillPayer;
    if (editingPayment) {
      const match = existingPayers.find((p) => p.payerKey === editingPayment.payerKey);
      return (
        match || {
          payerName: editingPayment.payerName,
          payerNameTa: editingPayment.payerNameTa || '',
          allottedAmount: 0,
          totalPaid: editingPayment.amount,
          pendingAmount: 0,
        }
      );
    }
    if (!selectedName.trim()) return null;
    const key = selectedName.trim().toLowerCase().replace(/\s+/g, ' ');
    return existingPayers.find((p) => p.payerKey === key) || null;
  }, [prefillPayer, editingPayment, selectedName, existingPayers]);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingPayment) {
      setSelectedName(editingPayment.payerName || '');
      setAmount(String(editingPayment.amount ?? ''));
      setPaymentMode(editingPayment.paymentMode || 'Cash');
      setPayChoice('partial');
    } else if (prefillPayer) {
      setSelectedName(prefillPayer.payerName || '');
      setPaymentMode('Cash');
      if (prefillPayer.pendingAmount > 0) {
        setPayChoice('full');
        setAmount(String(prefillPayer.pendingAmount));
      } else {
        setPayChoice('partial');
        setAmount('');
      }
    } else {
      setSelectedName('');
      setAmount('');
      setPayChoice('full');
      setPaymentMode('Cash');
    }
  }, [isOpen, editingPayment, prefillPayer]);

  if (!isOpen) return null;

  const isLockedPerson = Boolean(prefillPayer || editingPayment);
  const remainingDue = !editingPayment && lockedPerson ? lockedPerson.pendingAmount : 0;

  const handleSelectFull = () => {
    setPayChoice('full');
    if (remainingDue > 0) {
      setAmount(String(remainingDue));
    }
  };

  const handleSelectPartial = () => {
    setPayChoice('partial');
    setAmount('');
    setTimeout(() => amountInputRef.current?.focus(), 40);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payerName = (isLockedPerson ? lockedPerson?.payerName : selectedName).trim();
    const numericAmount = Number(amount);

    if (!payerName) {
      setError(t(lang, 'selectPersonLabel'));
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(t(lang, 'amountPaidLabel'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          payerName,
          amount: numericAmount,
          paymentMode,
        },
        { editingId: editingPayment?._id, keepOpen: false }
      );
    } catch (err) {
      setError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-sheet-title"
      onClick={() => !saving && onClose()}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 id="payment-sheet-title" className="sheet-title">
            {editingPayment ? t(lang, 'editPayTitle') : t(lang, 'quickPayTitle')}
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
              {isLockedPerson && lockedPerson ? (
                <div
                  style={{
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: '14px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '15px', color: '#1c1917' }}>
                    {localizeUserText(lockedPerson.payerName, lockedPerson.payerNameTa, lang)}
                  </div>
                  <div
                    style={{ fontSize: '12px', color: '#78350f', marginTop: '3px' }}
                    className="tabular-nums"
                  >
                    {lockedPerson.allottedAmount > 0
                      ? t(lang, 'paidSoFarSummary', {
                          allotted: formatINR(lockedPerson.allottedAmount),
                          paid: formatINR(lockedPerson.totalPaid),
                          due: formatINR(lockedPerson.pendingAmount),
                        })
                      : t(lang, 'paidSoFarNoLimit', { paid: formatINR(lockedPerson.totalPaid) })}
                  </div>
                </div>
              ) : (
                <div className="form-field">
                  <label className="form-label" htmlFor="quick-person-input">
                    {t(lang, 'selectPersonLabel')}
                  </label>
                  <input
                    id="quick-person-input"
                    type="text"
                    list="trip-people-options"
                    className="form-input"
                    placeholder={t(lang, 'orTypeNewName')}
                    value={selectedName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedName(val);
                      const key = val.trim().toLowerCase().replace(/\s+/g, ' ');
                      const found = existingPayers.find((p) => p.payerKey === key);
                      if (found && found.pendingAmount > 0) {
                        setPayChoice('full');
                        setAmount(String(found.pendingAmount));
                      }
                    }}
                  />
                  <datalist id="trip-people-options">
                    {existingPayers.map((p) => (
                      <option key={p.payerKey} value={p.payerName} />
                    ))}
                  </datalist>
                </div>
              )}

              {remainingDue > 0 && (
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`segment-btn ${payChoice === 'full' ? 'active' : ''}`}
                    onClick={handleSelectFull}
                  >
                    {t(lang, 'fullAmountBtn', { amount: formatINR(remainingDue) })}
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${payChoice === 'partial' ? 'active' : ''}`}
                    onClick={handleSelectPartial}
                  >
                    {t(lang, 'partialAmountBtn')}
                  </button>
                </div>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="quick-amount-input">
                  {t(lang, 'amountPaidLabel')}
                </label>
                <input
                  ref={amountInputRef}
                  id="quick-amount-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="1"
                  className="form-input tabular-nums"
                  style={{ fontSize: '22px', fontWeight: 800, textAlign: 'center', minHeight: '52px' }}
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (remainingDue > 0 && Number(e.target.value) !== remainingDue) {
                      setPayChoice('partial');
                    }
                  }}
                />
                <div className="quick-chips-wrap" style={{ justifyContent: 'center', marginTop: '4px' }}>
                  {PAY_QUICK_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`quick-chip ${Number(amount) === val ? 'selected' : ''}`}
                      onClick={() => {
                        setAmount(String(val));
                        if (remainingDue > 0) {
                          setPayChoice(val === remainingDue ? 'full' : 'partial');
                        }
                      }}
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              <div className="quick-chips-wrap" style={{ justifyContent: 'center' }}>
                {['Cash', 'UPI'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`chip-btn ${paymentMode === mode ? 'active' : ''}`}
                    onClick={() => setPaymentMode(mode)}
                  >
                    {translateMode(mode, lang)}
                  </button>
                ))}
              </div>

              {error && <div className="form-error">{error}</div>}
            </div>
          </div>

          <div className="sheet-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              {t(lang, 'cancel')}
            </button>
            <button type="submit" className="btn-primary emerald" disabled={saving}>
              {saving
                ? t(lang, 'saving')
                : editingPayment
                  ? t(lang, 'updateAmount')
                  : t(lang, 'savePayment')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
