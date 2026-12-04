import { Plus, Receipt, UserPlus, Users } from 'lucide-react';
import { SummaryCards } from './SummaryCards.jsx';
import { formatDateShort, formatINR } from '../utils/format.js';
import { t, translateCategory } from '../utils/i18n.js';
import { localizeUserText } from '../utils/transliterate.js';

export function DashboardTab({
  ledger,
  lang,
  isAdmin = true,
  onAddPayment,
  onAddExpense,
  onAddMember,
  onNavigate,
}) {
  const { summary, categorySummary = [], expenses = [] } = ledger;

  const collectionPercent =
    summary.totalAllotted > 0
      ? Math.min(100, Math.round((summary.totalCollected / summary.totalAllotted) * 100))
      : 0;

  return (
    <>
      <SummaryCards summary={summary} lang={lang} />

      {isAdmin && (
        <section className="quick-actions-grid" aria-label="Quick actions">
          <button type="button" className="action-cta-btn payment" onClick={onAddPayment}>
            <Plus size={18} strokeWidth={2.6} />
            <span>{t(lang, 'addPayment')}</span>
          </button>
          <button type="button" className="action-cta-btn expense" onClick={onAddExpense}>
            <Plus size={18} strokeWidth={2.6} />
            <span>{t(lang, 'addExpense')}</span>
          </button>
        </section>
      )}

      <section className="card" aria-label="Collection summary">
        <div className="section-header">
          <h2 className="section-title">{t(lang, 'collectionOverview')}</h2>
          <button type="button" className="text-link-btn" onClick={() => onNavigate('payments')}>
            {t(lang, 'openWhoPaid')}
          </button>
        </div>

        {summary.memberCount === 0 ? (
          <div className="empty-state" style={{ padding: '14px 8px' }}>
            <Users size={28} color="#b45309" />
            <h4>{t(lang, 'noMembersYet')}</h4>
            <p>{t(lang, 'noMembersHomeHint')}</p>
            {isAdmin && (
              <button
                type="button"
                className="mini-action-btn primary"
                style={{ margin: '0 auto' }}
                onClick={onAddMember}
              >
                <UserPlus size={14} />
                <span>{t(lang, 'addPeopleAndAllotted')}</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
              }}
            >
              <div
                style={{
                  background: '#ecfdf5',
                  border: '1px solid #d1fae5',
                  borderRadius: '12px',
                  padding: '10px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#047857' }} className="tabular-nums">
                  {summary.paidFullCount}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#065f46' }}>
                  {t(lang, 'paidLabel')}
                </div>
              </div>

              <div
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fef3c7',
                  borderRadius: '12px',
                  padding: '10px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#b45309' }} className="tabular-nums">
                  {summary.partialCount}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#92400e' }}>
                  {t(lang, 'partialLabel')}
                </div>
              </div>

              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fee2e2',
                  borderRadius: '12px',
                  padding: '10px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#b91c1c' }} className="tabular-nums">
                  {summary.unpaidCount}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#991b1b' }}>
                  {t(lang, 'notPaidLabel')}
                </div>
              </div>
            </div>

            {summary.totalAllotted > 0 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: '#57534e',
                    fontWeight: 700,
                    marginBottom: '5px',
                  }}
                >
                  <span>
                    {t(lang, 'allottedTotal')}{' '}
                    <span className="tabular-nums">{formatINR(summary.totalAllotted)}</span>
                  </span>
                  <span className="tabular-nums" style={{ color: '#b45309' }}>
                    {t(lang, 'dueLabel')} {formatINR(summary.totalPendingToCollect)}
                  </span>
                </div>
                <div className="cat-bar-track">
                  <div
                    className="cat-bar-fill"
                    style={{
                      width: `${collectionPercent}%`,
                      background: 'linear-gradient(90deg, #10b981, #059669)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="card" aria-label="Recent expenses summary">
        <div className="section-header">
          <h2 className="section-title">{t(lang, 'recentExpenses')}</h2>
          <button type="button" className="text-link-btn" onClick={() => onNavigate('expenses')}>
            {t(lang, 'viewAll')}
          </button>
        </div>

        {expenses.length === 0 ? (
          <div className="empty-state" style={{ padding: '14px 8px' }}>
            <Receipt size={28} color="#b45309" />
            <h4>{t(lang, 'noExpensesYet')}</h4>
            <p>{t(lang, 'noExpensesHomeHint')}</p>
          </div>
        ) : (
          <div className="list-stack" style={{ gap: '8px' }}>
            {expenses.slice(0, 5).map((exp) => (
              <div
                key={exp._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '8px 0',
                  borderBottom: '1px solid #f3e8d8',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>
                    {localizeUserText(exp.title, exp.titleTa, lang)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#78716c' }}>
                    {formatDateShort(exp.spentAt, lang)} · {translateCategory(exp.category, lang)}
                  </div>
                </div>
                <div className="entry-amount out tabular-nums" style={{ fontSize: '15px' }}>
                  -{formatINR(exp.amount)}
                </div>
              </div>
            ))}

            {categorySummary.length > 0 && (
              <div style={{ fontSize: '12px', color: '#78716c', paddingTop: '4px' }}>
                {t(lang, 'topSpend')}{' '}
                <strong>{translateCategory(categorySummary[0].category, lang)}</strong> (
                <span className="tabular-nums">{formatINR(categorySummary[0].totalSpent)}</span>)
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
