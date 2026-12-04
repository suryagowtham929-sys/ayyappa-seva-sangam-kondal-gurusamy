import { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatDateShort, formatINR } from '../utils/format.js';
import { t, translateMode } from '../utils/i18n.js';
import { localizeUserText, toEnglishDisplay, toTamilDisplay } from '../utils/transliterate.js';

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function PaymentsTab({
  ledger,
  lang,
  isAdmin = true,
  onAddMember,
  onEditMember,
  onOpenFixedAmount,
  onMarkPaid,
  onMarkUnpaid,
  onAddPayment,
  onQuickAddForPayer,
  onEditPayment,
  onDeletePayment,
}) {
  const { summary, payerSummary = [], payments = [] } = ledger;
  const [viewMode, setViewMode] = useState('people');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [busyKey, setBusyKey] = useState('');

  const query = search.trim().toLowerCase();

  const matchesSearch = (name, nameTa, phone = '', notes = '') => {
    if (!query) return true;
    const enVal = toEnglishDisplay(name).toLowerCase();
    const taVal = toTamilDisplay(name, nameTa).toLowerCase();
    return (
      name.toLowerCase().includes(query) ||
      enVal.includes(query) ||
      taVal.includes(query) ||
      (phone && phone.toLowerCase().includes(query)) ||
      (notes && notes.toLowerCase().includes(query))
    );
  };

  const filteredPeople = useMemo(() => {
    return payerSummary.filter((p) => {
      if (statusFilter === 'Not Paid' && p.status !== 'Not Paid') return false;
      if (statusFilter === 'Partial' && p.status !== 'Partial') return false;
      if (
        statusFilter === 'Paid' &&
        p.status !== 'Settled' &&
        p.status !== 'Paid' &&
        p.status !== 'Overpaid'
      ) {
        return false;
      }
      return matchesSearch(p.payerName, p.payerNameTa, p.phone);
    });
  }, [payerSummary, statusFilter, query]);

  const filteredPayments = useMemo(() => {
    if (!query) return payments;
    return payments.filter((p) =>
      matchesSearch(p.payerName, p.payerNameTa, p.phone, p.notes)
    );
  }, [payments, query]);

  const filteredReceiptTotal = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [filteredPayments]
  );

  const handleOneTapMarkPaid = async (person) => {
    if (!person.memberId || person.allottedAmount <= 0) {
      onQuickAddForPayer(person);
      return;
    }
    setBusyKey(person.payerKey);
    try {
      await onMarkPaid(person);
    } finally {
      setBusyKey('');
    }
  };

  return (
    <>
      <div className="section-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title" style={{ fontSize: '17px' }}>
            {t(lang, 'whoPaidTitle')}
          </h2>
          <div style={{ fontSize: '12px', color: '#78716c', marginTop: '2px' }}>
            {t(lang, 'collectedLabel')}{' '}
            <strong className="tabular-nums">{formatINR(summary.totalCollected)}</strong>
            {summary.totalAllotted > 0 && (
              <>
                {' '}
                / <span className="tabular-nums">{formatINR(summary.totalAllotted)}</span>
              </>
            )}
          </div>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="action-cta-btn payment"
              style={{ minHeight: '40px', padding: '8px 12px', fontSize: '13px' }}
              onClick={onAddMember}
            >
              <UserPlus size={15} />
              <span>{t(lang, 'addPerson')}</span>
            </button>
            <button
              type="button"
              className="mini-action-btn"
              style={{ minHeight: '40px', padding: '8px 10px' }}
              onClick={onAddPayment}
            >
              <Plus size={15} />
              <span>{t(lang, 'payShort')}</span>
            </button>
          </div>
        )}
      </div>

      {(summary.targetPerPerson > 0 || isAdmin) && (
        <div
          className="card"
          style={{
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            background: '#fffbeb',
          }}
        >
          <div style={{ fontSize: '12px', color: '#78350f', fontWeight: 600 }}>
            {summary.targetPerPerson > 0 ? (
              <>
                {t(lang, 'fixedTripMoney')}{' '}
                <strong className="tabular-nums">{formatINR(summary.targetPerPerson)}</strong>{' '}
                {t(lang, 'perPerson')}
              </>
            ) : (
              t(lang, 'fixedHint')
            )}
          </div>
          {isAdmin && (
            <button
              type="button"
              className="mini-action-btn"
              style={{ whiteSpace: 'nowrap', background: '#fff' }}
              onClick={onOpenFixedAmount}
            >
              <Settings2 size={13} />
              <span>
                {summary.targetPerPerson > 0 ? t(lang, 'changeFixed') : t(lang, 'setFixed')}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="segmented-control" role="tablist" aria-label="Payment view mode">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'people'}
          className={`segment-btn ${viewMode === 'people' ? 'active' : ''}`}
          onClick={() => setViewMode('people')}
        >
          {t(lang, 'peopleTab', { count: payerSummary.length })}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'entries'}
          className={`segment-btn ${viewMode === 'entries' ? 'active' : ''}`}
          onClick={() => setViewMode('entries')}
        >
          {t(lang, 'allEntriesTab', { count: payments.length })}
        </button>
      </div>

      <div className="search-row">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder={t(lang, 'searchPeoplePlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="clear-search-btn"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {viewMode === 'people' && payerSummary.length > 0 && (
        <div className="chips-scroll">
          {[
            { id: 'All', label: t(lang, 'allCount', { count: summary.memberCount }) },
            { id: 'Not Paid', label: t(lang, 'notPaidCount', { count: summary.unpaidCount }) },
            { id: 'Partial', label: t(lang, 'partialCount', { count: summary.partialCount }) },
            { id: 'Paid', label: t(lang, 'paidCount', { count: summary.paidFullCount }) },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip-btn ${statusFilter === item.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'people' ? (
        filteredPeople.length === 0 ? (
          <div className="card empty-state">
            <Users size={30} color="#b45309" />
            <h4>
              {payerSummary.length === 0 ? t(lang, 'noPeopleAdded') : t(lang, 'noMatchingPeople')}
            </h4>
            <p>
              {payerSummary.length === 0 ? t(lang, 'noPeopleHint') : t(lang, 'tryClearingSearch')}
            </p>
            {payerSummary.length === 0 && isAdmin && (
              <button
                type="button"
                className="btn-primary emerald"
                style={{ width: '100%' }}
                onClick={onAddMember}
              >
                {t(lang, 'addPeopleCta')}
              </button>
            )}
          </div>
        ) : (
          <div className="list-stack">
            {filteredPeople.map((person) => {
              const displayName = localizeUserText(person.payerName, person.payerNameTa, lang);
              const isPaidFull =
                person.status === 'Settled' ||
                person.status === 'Paid' ||
                person.status === 'Overpaid';
              const isPartial = person.status === 'Partial';
              const isNotPaid = person.status === 'Not Paid';
              const avatarClass = isPaidFull ? 'in' : isPartial ? 'partial' : 'unpaid';
              const cardStatusClass = isPaidFull
                ? 'card-paid'
                : isPartial
                  ? 'card-partial'
                  : 'card-unpaid';
              const isBusy = busyKey === person.payerKey;

              return (
                <article key={person.payerKey} className={`entry-card ${cardStatusClass}`}>
                  <div className="entry-main">
                    <div className="entry-left">
                      <div className={`avatar-circle ${avatarClass}`}>
                        {getInitials(person.payerName)}
                      </div>
                      <div className="entry-info">
                        <h3 className="entry-name">{displayName}</h3>
                        <div className="entry-meta">
                          {person.allottedAmount > 0 ? (
                            <span className="tabular-nums">
                              {t(lang, 'allottedPrefix')}{' '}
                              <strong>{formatINR(person.allottedAmount)}</strong>
                            </span>
                          ) : (
                            <span>{t(lang, 'noAllottedLimit')}</span>
                          )}
                          {person.paymentCount > 0 && (
                            <span>
                              · {person.paymentCount}{' '}
                              {person.paymentCount === 1
                                ? t(lang, 'entrySingle')
                                : t(lang, 'entryPlural')}
                            </span>
                          )}
                          {person.phone && (
                            <a
                              href={`tel:${person.phone}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                color: '#b45309',
                                textDecoration: 'none',
                                fontWeight: 600,
                              }}
                            >
                              <Phone size={11} />
                              {person.phone}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="entry-right">
                      <div
                        className={`entry-amount tabular-nums ${
                          person.totalPaid > 0 ? 'in' : 'out'
                        }`}
                      >
                        {formatINR(person.totalPaid)}
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        {isNotPaid && <span className="pill unpaid">{t(lang, 'notPaidLabel')}</span>}
                        {isPartial && (
                          <span className="pill partial tabular-nums">
                            {t(lang, 'dueLabel')} {formatINR(person.pendingAmount)}
                          </span>
                        )}
                        {(person.status === 'Settled' || person.status === 'Paid') && (
                          <span className="pill settled">{t(lang, 'paidLabel')}</span>
                        )}
                        {person.status === 'Overpaid' && (
                          <span className="pill overpaid tabular-nums">
                            {t(lang, 'extraTag', { amount: formatINR(person.overpaidAmount) })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {person.allottedAmount > 0 && (
                    <div className="progress-track" style={{ background: '#f5ebe0', height: '6px' }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((person.totalPaid / person.allottedAmount) * 100)
                          )}%`,
                          background:
                            person.totalPaid >= person.allottedAmount
                              ? '#059669'
                              : 'linear-gradient(90deg, #f59e0b, #d97706)',
                        }}
                      />
                    </div>
                  )}

                  {(isAdmin || person.paymentCount > 0) && (
                    <div className="entry-actions-row">
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        {isAdmin && (
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => onEditMember(person)}
                          >
                            <Pencil size={12} />
                            <span>{t(lang, 'edit')}</span>
                          </button>
                        )}
                        {person.paymentCount > 0 && (
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => {
                              setSearch(displayName);
                              setViewMode('entries');
                            }}
                          >
                            {t(lang, 'entriesBtn')}
                          </button>
                        )}
                      </div>

                      {isAdmin && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {!isPaidFull ? (
                            <>
                              <button
                                type="button"
                                className="mini-action-btn"
                                onClick={() => onQuickAddForPayer(person)}
                              >
                                <Plus size={13} />
                                <span>{t(lang, 'payShort')}</span>
                              </button>
                              <button
                                type="button"
                                className="mini-action-btn primary"
                                disabled={isBusy}
                                onClick={() => handleOneTapMarkPaid(person)}
                              >
                                <Check size={13} />
                                <span>{isBusy ? t(lang, 'saving') : t(lang, 'markPaid')}</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="mini-action-btn"
                                onClick={() => onQuickAddForPayer(person)}
                              >
                                <Plus size={13} />
                                <span>{t(lang, 'addMoreShort')}</span>
                              </button>
                              {person.memberId && (
                                <button
                                  type="button"
                                  className="mini-action-btn danger"
                                  onClick={() => onMarkUnpaid(person)}
                                >
                                  <RotateCcw size={12} />
                                  <span>{t(lang, 'notPaidLabel')}</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : filteredPayments.length === 0 ? (
        <div className="card empty-state">
          <Users size={30} color="#b45309" />
          <h4>
            {payments.length === 0 ? t(lang, 'noPaymentsYet') : t(lang, 'noMatchingEntries')}
          </h4>
          <p>{t(lang, 'noPeopleHint')}</p>
        </div>
      ) : (
        <>
          {search && (
            <div style={{ fontSize: '12px', color: '#57534e', fontWeight: 700 }}>
              {t(lang, 'showingEntriesTotal', { count: filteredPayments.length })}{' '}
              <span className="tabular-nums">{formatINR(filteredReceiptTotal)}</span>
            </div>
          )}
          <div className="list-stack">
            {filteredPayments.map((payment) => {
              const displayName = localizeUserText(payment.payerName, payment.payerNameTa, lang);
              return (
                <article key={payment._id} className="entry-card">
                  <div className="entry-main">
                    <div className="entry-left">
                      <div className="avatar-circle in">{getInitials(payment.payerName)}</div>
                      <div className="entry-info">
                        <h3 className="entry-name">{displayName}</h3>
                        <div className="entry-meta">
                          <span>{formatDateShort(payment.paidAt, lang)}</span>
                          <span className="pill mode">
                            {translateMode(payment.paymentMode, lang)}
                          </span>
                          {payment.phone && <span>{payment.phone}</span>}
                        </div>
                        {payment.notes && <div className="entry-notes">{payment.notes}</div>}
                      </div>
                    </div>
                    <div className="entry-right">
                      <div className="entry-amount in tabular-nums">+{formatINR(payment.amount)}</div>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="entry-actions-row">
                      <span style={{ fontSize: '11px', color: '#78716c' }}>
                        {t(lang, 'receiptEntry')}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => onEditPayment(payment)}
                        >
                          <Pencil size={13} />
                          {t(lang, 'edit')}
                        </button>
                        <button
                          type="button"
                          className="mini-action-btn danger"
                          onClick={() => onDeletePayment(payment)}
                        >
                          <Trash2 size={13} />
                          {t(lang, 'deleteBtn')}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
