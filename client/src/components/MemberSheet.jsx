import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Trash2, X } from 'lucide-react';
import { t } from '../utils/i18n.js';
import { hasTamilChars, toEnglishDisplay, toTamilDisplay } from '../utils/transliterate.js';

const ALLOTMENT_QUICK_AMOUNTS = [1000, 1500, 2000, 3000, 5000];

export function MemberSheet({
  isOpen,
  lang,
  onClose,
  onSaveSingle,
  onSaveBulk,
  onDeleteMember,
  editingMember,
  defaultAllotted = 0,
}) {
  const [entryMode, setEntryMode] = useState('single');
  const [name, setName] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [allottedAmount, setAllottedAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkAmount, setBulkAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingMember) {
      setEntryMode('single');
      setName(editingMember.payerName || '');
      setNameTa(editingMember.payerNameTa || '');
      setAllottedAmount(
        editingMember.allottedAmount > 0 ? String(editingMember.allottedAmount) : '0'
      );
      setPhone(editingMember.phone || '');
      setNotes(editingMember.notes || '');
      setShowMore(Boolean(editingMember.phone || editingMember.notes || editingMember.payerNameTa));
    } else {
      const initialAmt = defaultAllotted > 0 ? String(defaultAllotted) : '';
      setName('');
      setNameTa('');
      setAllottedAmount(initialAmt);
      setPhone('');
      setNotes('');
      setShowMore(false);
      setBulkText('');
      setBulkAmount(initialAmt);
    }
  }, [isOpen, editingMember, defaultAllotted]);

  if (!isOpen) return null;

  const trimmedName = name.trim();
  const autoPreview = trimmedName
    ? hasTamilChars(trimmedName)
      ? `EN: ${toEnglishDisplay(trimmedName)}`
      : `தமிழ்: ${toTamilDisplay(trimmedName, nameTa)}`
    : '';

  const handleSingleSubmit = async (keepOpen) => {
    const cleanedName = name.trim();
    if (!cleanedName) {
      setError(t(lang, 'personNameLabel'));
      return;
    }

    const numericAllotted = allottedAmount === '' ? 0 : Number(allottedAmount);
    if (!Number.isFinite(numericAllotted) || numericAllotted < 0) {
      setError(t(lang, 'allottedMoneyLabel'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSaveSingle(
        {
          name: cleanedName,
          nameTa: nameTa.trim(),
          allottedAmount: numericAllotted,
          phone: phone.trim(),
          notes: notes.trim(),
        },
        { editingMember, keepOpen }
      );
      if (keepOpen) {
        setName('');
        setNameTa('');
        setPhone('');
        setNotes('');
      }
    } catch (err) {
      setError(err.message || 'Failed to save person');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    const names = bulkText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (names.length === 0) {
      setError(t(lang, 'namesListLabel'));
      return;
    }

    const numericAllotted = bulkAmount === '' ? 0 : Number(bulkAmount);
    if (!Number.isFinite(numericAllotted) || numericAllotted < 0) {
      setError(t(lang, 'fixedBulkLabel'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSaveBulk({
        entries: names,
        allottedAmount: numericAllotted,
      });
    } catch (err) {
      setError(err.message || 'Failed to add people');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-sheet-title"
      onClick={() => !saving && onClose()}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 id="member-sheet-title" className="sheet-title">
            {editingMember ? t(lang, 'editPersonSheetTitle') : t(lang, 'addPeopleSheetTitle')}
          </h2>
          <button type="button" className="close-btn" onClick={onClose} disabled={saving}>
            <X size={18} />
          </button>
        </div>

        {!editingMember && (
          <div className="segmented-control" style={{ marginBottom: '10px', flexShrink: 0 }}>
            <button
              type="button"
              className={`segment-btn ${entryMode === 'single' ? 'active' : ''}`}
              onClick={() => {
                setEntryMode('single');
                setError('');
              }}
            >
              {t(lang, 'oneByOne')}
            </button>
            <button
              type="button"
              className={`segment-btn ${entryMode === 'bulk' ? 'active' : ''}`}
              onClick={() => {
                setEntryMode('bulk');
                setError('');
              }}
            >
              {t(lang, 'bulkAddNames')}
            </button>
          </div>
        )}

        {entryMode === 'single' ? (
          <form
            style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              handleSingleSubmit(false);
            }}
          >
            <div className="sheet-body">
              <div className="form-stack">
                <div className="form-field">
                  <label className="form-label" htmlFor="member-name-input">
                    {t(lang, 'personNameLabel')}
                  </label>
                  <input
                    id="member-name-input"
                    type="text"
                    className="form-input"
                    placeholder={t(lang, 'personNamePlaceholder')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  {autoPreview && (
                    <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 600 }}>
                      {autoPreview}
                    </div>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="member-allotted-input">
                    {t(lang, 'allottedMoneyLabel')}
                  </label>
                  <input
                    id="member-allotted-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    className="form-input tabular-nums"
                    placeholder="3000"
                    value={allottedAmount}
                    onChange={(e) => setAllottedAmount(e.target.value)}
                  />
                  <div className="quick-chips-wrap" style={{ marginTop: '4px' }}>
                    {ALLOTMENT_QUICK_AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`quick-chip ${Number(allottedAmount) === val ? 'selected' : ''}`}
                        onClick={() => setAllottedAmount(String(val))}
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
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
                    {!hasTamilChars(trimmedName) && (
                      <div className="form-field">
                        <label className="form-label" htmlFor="member-nameta-input">
                          {t(lang, 'tamilNameLabel')}
                        </label>
                        <input
                          id="member-nameta-input"
                          type="text"
                          className="form-input"
                          placeholder={
                            trimmedName
                              ? toTamilDisplay(trimmedName)
                              : t(lang, 'tamilNamePlaceholder')
                          }
                          value={nameTa}
                          onChange={(e) => setNameTa(e.target.value)}
                        />
                      </div>
                    )}

                    <div className="form-row-2">
                      <div className="form-field">
                        <label className="form-label" htmlFor="member-phone-input">
                          {t(lang, 'phoneOptional')}
                        </label>
                        <input
                          id="member-phone-input"
                          type="tel"
                          inputMode="tel"
                          className="form-input"
                          placeholder={t(lang, 'phonePlaceholder')}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>

                      <div className="form-field">
                        <label className="form-label" htmlFor="member-notes-input">
                          {t(lang, 'notesOptional')}
                        </label>
                        <input
                          id="member-notes-input"
                          type="text"
                          className="form-input"
                          placeholder={t(lang, 'notesMemberPlaceholder')}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {error && <div className="form-error">{error}</div>}
              </div>
            </div>

            <div className="sheet-footer">
              {editingMember && editingMember.memberId && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ color: '#b91c1c', borderColor: '#fee2e2', background: '#fef2f2' }}
                  disabled={saving}
                  onClick={() => onDeleteMember(editingMember)}
                  aria-label="Remove person"
                >
                  <Trash2 size={16} />
                </button>
              )}
              {!editingMember && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={saving}
                  onClick={() => handleSingleSubmit(true)}
                >
                  {t(lang, 'saveAndNext')}
                </button>
              )}
              <button type="submit" className="btn-primary emerald" disabled={saving}>
                {saving
                  ? t(lang, 'saving')
                  : editingMember
                    ? t(lang, 'saveChanges')
                    : t(lang, 'addPerson')}
              </button>
            </div>
          </form>
        ) : (
          <form
            style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
            onSubmit={handleBulkSubmit}
          >
            <div className="sheet-body">
              <div className="form-stack">
                <div className="form-field">
                  <label className="form-label" htmlFor="bulk-allotted-input">
                    {t(lang, 'fixedBulkLabel')}
                  </label>
                  <input
                    id="bulk-allotted-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    className="form-input tabular-nums"
                    placeholder="3000"
                    value={bulkAmount}
                    onChange={(e) => setBulkAmount(e.target.value)}
                  />
                  <div className="quick-chips-wrap" style={{ marginTop: '4px' }}>
                    {ALLOTMENT_QUICK_AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`quick-chip ${Number(bulkAmount) === val ? 'selected' : ''}`}
                        onClick={() => setBulkAmount(String(val))}
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="bulk-names-textarea">
                    {t(lang, 'namesListLabel')}
                  </label>
                  <textarea
                    id="bulk-names-textarea"
                    className="form-textarea"
                    style={{ minHeight: '110px' }}
                    placeholder={'Murugan\nKarthik\nமுருகன்'}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                  />
                </div>

                {error && <div className="form-error">{error}</div>}
              </div>
            </div>

            <div className="sheet-footer">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
                {t(lang, 'cancel')}
              </button>
              <button type="submit" className="btn-primary emerald" disabled={saving}>
                {saving ? t(lang, 'adding') : t(lang, 'addAllNames')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
