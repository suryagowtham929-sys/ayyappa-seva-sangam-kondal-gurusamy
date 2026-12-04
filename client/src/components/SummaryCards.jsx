import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatINR } from '../utils/format.js';
import { t } from '../utils/i18n.js';

export function SummaryCards({ summary, lang }) {
  const {
    totalCollected = 0,
    totalExpenses = 0,
    balance = 0,
    memberCount = 0,
    paidFullCount = 0,
    paymentCount = 0,
    expenseCount = 0,
    targetPerPerson = 0,
  } = summary || {};

  const spentPercent =
    totalCollected > 0 ? Math.min(100, Math.round((totalExpenses / totalCollected) * 100)) : 0;
  const isNegative = balance < 0;

  return (
    <section className="hero-balance-card" aria-label="Trip financial summary">
      <div className="hero-top">
        <div>
          <div className="hero-label">
            {isNegative ? t(lang, 'balanceShortfall') : t(lang, 'balanceInHand')}
          </div>
          <div className={`hero-amount tabular-nums ${isNegative ? 'negative' : 'positive'}`}>
            {isNegative ? `-${formatINR(Math.abs(balance))}` : formatINR(balance)}
          </div>
        </div>
        {targetPerPerson > 0 && (
          <span className="status-badge-dark tabular-nums">
            {t(lang, 'fixedPerPerson', { amount: formatINR(targetPerPerson) })}
          </span>
        )}
      </div>

      <div className="hero-metrics-grid">
        <div className="hero-metric-box">
          <div className="metric-title">
            <ArrowDownLeft size={14} color="#6ee7b7" />
            <span>{t(lang, 'totalPaid')}</span>
          </div>
          <div className="metric-value in tabular-nums">{formatINR(totalCollected)}</div>
          <div className="metric-sub">
            {memberCount > 0
              ? t(lang, 'paidCountSummary', {
                  paid: paidFullCount,
                  total: memberCount,
                  entries: paymentCount,
                })
              : `${paymentCount} ${t(lang, 'entries')}`}
          </div>
        </div>

        <div className="hero-metric-box">
          <div className="metric-title">
            <ArrowUpRight size={14} color="#fda4af" />
            <span>{t(lang, 'totalExpenses')}</span>
          </div>
          <div className="metric-value out tabular-nums">{formatINR(totalExpenses)}</div>
          <div className="metric-sub">
            {expenseCount}{' '}
            {expenseCount === 1 ? t(lang, 'expenseSingular') : t(lang, 'expensesPlural')}
          </div>
        </div>
      </div>

      {totalCollected > 0 && (
        <div className="spend-progress-wrap">
          <div className="spend-progress-label">
            <span>{t(lang, 'fundUsed')}</span>
            <span className="tabular-nums">
              {t(lang, 'spentPercent', {
                percent: Math.round((totalExpenses / totalCollected) * 100),
              })}
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${totalExpenses > totalCollected ? 'danger' : ''}`}
              style={{ width: `${spentPercent}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
