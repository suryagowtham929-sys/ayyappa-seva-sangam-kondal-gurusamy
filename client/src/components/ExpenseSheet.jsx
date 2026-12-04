import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PRESETS,
  PAYMENT_MODES,
  toDateInputValue,
} from '../utils/format.js';
import { t, translateCategory, translateMode, translatePresetTitle } from '../utils/i18n.js';
import { hasTamilChars, toEnglishDisplay, toTamilDisplay } from '../utils/transliterate.js';

const EXPENSE_QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export function ExpenseSheet({
  isOpen,
  lang,
  onClose,
  onSave,
  editingExpense,
}) {
  const [title, setTitle] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food & Annadanam');
  const [paidBy, setPaidBy] = useState('Sangam Fund');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [spentAt, setSpentAt] = useState(toDateInputValue(new Date()));
  const [notes, setNotes] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const amountRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingExpense) {
      setTitle(editingExpense.title || '');
      setTitleTa(editingExpense.titleTa || '');
      setAmount(String(editingExpense.amount ?? ''));
      setCategory(editingExpense.category || 'Food & Annadanam');
      setPaidBy(editingExpense.paidBy || 'Sangam Fund');
      setPaymentMode(editingExpense.paymentMode || 'Cash');
      setSpentAt(toDateInputValue(editingExpense.spentAt));
      setNotes(editingExpense.notes || '');
      setShowMore(Boolean(editingExpense.notes || editingExpense.titleTa));
    } else {
      setTitle('');
      setTitleTa('');
      setAmount('');
      setCategory('Food & Annadanam');
      setPaidBy('Sangam Fund');
      setPaymentMode('Cash');
      setSpentAt(toDateInputValue(new Date()));
      setNotes('');
      setShowMore(false);
    }
  }, [isOpen, editingExpense]);

  if (!isOpen) return null;

  const trimmedTitle = title.trim();
  const autoPreview = trimmedTitle
    ? hasTamilChars(trimmedTitle)
      ? `EN: ${toEnglishDisplay(trimmedTitle)}`
      : `தமிழ்: ${toTamilDisplay(trimmedTitle, titleTa)}`
    : '';

  const submitForm = async (keepOpen) => {
    const cleanedTitle = title.trim();
    const numericAmount = Number(amount);
    if (!cleanedTitle) {
      setError(t(lang, 'expenseDescLabel'));
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(t(lang, 'amountLabel'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          title: cleanedTitle,
          titleTa: titleTa.trim(),
          amount: numericAmount,
          category,
          paidBy: paidBy.trim() || 'Sangam Fund',
          paymentMode,
          spentAt,
          notes: notes.trim(),
        },
        { editingId: editingExpense?._id, keepOpen }
      );
      if (keepOpen) {
        setTitle('');
        setTitleTa('');
        setAmount('');
        setNotes('');
      }
    } catch (err) {
      setError(err.message || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-sheet-title"
      onClick={() => !saving && onClose()}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 id="expense-sheet-title" className="sheet-title">
            {editingExpense ? t(lang, 'editExpenseTitle') : t(lang, 'recordExpenseTitle')}
          </h2>
          <button type="button" className="close-btn" onClick={onClose} disabled={saving}>
            <X size={18} />
          </button>
        </div>

        <form
          style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            submitForm(false);
          }}
        >
          <div className="sheet-body">
            <div className="form-stack">
              {!editingExpense && (
                <div className="form-field">
                  <span className="form-label">{t(lang, 'quickPresets')}</span>
                  <div className="quick-chips-wrap">
                    {EXPENSE_PRESETS.map((preset) => (
                      <button
                        key={preset.title}
                        type="button"
                        className={`quick-chip ${title === preset.title ? 'selected' : ''}`}
                        onClick={() => {
                          setTitle(preset.title);
                          setTitleTa(translatePresetTitle(preset.title, 'ta'));
                          setCategory(preset.category);
                          setTimeout(() => amountRef.current?.focus(), 40);
                        }}
                      >
                        {translatePresetTitle(preset.title, lang)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="expense-title-input">
                  {t(lang, 'expenseDescLabel')}
                </label>
                <input
                  id="expense-title-input"
                  type="text"
                  className="form-input"
                  placeholder={t(lang, 'expenseDescPlaceholder')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                {autoPreview && (
                  <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 600 }}>
                    {autoPreview}
                  </div>
                )}
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="expense-amount-input">
                    {t(lang, 'amountLabel')}
                  </label>
                  <input
                    ref={amountRef}
                    id="expense-amount-input"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="1"
                    className="form-input tabular-nums"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="expense-category-select">
                    {t(lang, 'categoryLabel')}
                  </label>
                  <select
                    id="expense-category-select"
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {translateCategory(cat, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="quick-chips-wrap">
                {EXPENSE_QUICK_AMOUNTS.map((val) => (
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

              <button
                type="button"
                className="optional-toggle-btn"
                onClick={() => setShowMore((prev) => !prev)}
              >
                <span>{showMore ? t(lang, 'moreDetailsHide') : t(lang, 'moreDetailsShow')}</span>
                {showMore ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>

              {showMore && (
                <>
                  {!hasTamilChars(trimmedTitle) && (
                    <div className="form-field">
                      <label className="form-label" htmlFor="expense-titleta-input">
                        {t(lang, 'tamilDescLabel')}
                      </label>
                      <input
                        id="expense-titleta-input"
                        type="text"
                        className="form-input"
                        placeholder={
                          trimmedTitle
                            ? toTamilDisplay(trimmedTitle)
                            : t(lang, 'tamilNamePlaceholder')
                        }
                        value={titleTa}
                        onChange={(e) => setTitleTa(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="form-row-2">
                    <div className="form-field">
                      <label className="form-label" htmlFor="expense-mode-select">
                        {t(lang, 'paymentModeLabel')}
                      </label>
                      <select
                        id="expense-mode-select"
                        className="form-select"
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                      >
                        {PAYMENT_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {translateMode(mode, lang)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="expense-date-input">
                        {t(lang, 'dateLabel')}
                      </label>
                      <input
                        id="expense-date-input"
                        type="date"
                        className="form-input"
                        value={spentAt}
                        onChange={(e) => setSpentAt(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="expense-paidby-input">
                      {t(lang, 'paidFromByLabel')}
                    </label>
                    <input
                      id="expense-paidby-input"
                      type="text"
                      className="form-input"
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="expense-notes-input">
                      {t(lang, 'notesOptional')}
                    </label>
                    <input
                      id="expense-notes-input"
                      type="text"
                      className="form-input"
                      placeholder={t(lang, 'notesExpensePlaceholder')}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </>
              )}

              {error && <div className="form-error">{error}</div>}
            </div>
          </div>

          <div className="sheet-footer">
            {!editingExpense && (
              <button
                type="button"
                className="btn-secondary"
                disabled={saving}
                onClick={() => submitForm(true)}
              >
                {t(lang, 'saveAndNext')}
              </button>
            )}
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? t(lang, 'saving')
                : editingExpense
                  ? t(lang, 'updateExpense')
                  : t(lang, 'saveExpense')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
