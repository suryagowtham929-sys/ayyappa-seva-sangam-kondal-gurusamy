import { useState } from 'react';
import { Copy, Download, Server } from 'lucide-react';
import { IS_ADMIN, getEffectiveApiBase, isNativeApp, setCustomApiBase } from '../api/client.js';
import {
  buildWhatsAppSummary,
  downloadLedgerCsv,
  formatINR,
} from '../utils/format.js';
import { t, translateCategory } from '../utils/i18n.js';
import { localizeUserText } from '../utils/transliterate.js';

export function ReportsTab({
  ledger,
  lang,
  onCopySummary,
}) {
  const { summary, payerSummary = [], categorySummary = [] } = ledger;
  const [showServerBox, setShowServerBox] = useState(false);
  const [serverInput, setServerInput] = useState(() => getEffectiveApiBase());

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(ledger, lang);
    try {
      await navigator.clipboard.writeText(text);
      onCopySummary(t(lang, 'copiedWhatsApp'));
    } catch {
      onCopySummary(t(lang, 'clipboardFailed'), true);
    }
  };

  return (
    <>
      <section className="card">
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#b45309', letterSpacing: '0.04em' }}>
          {t(lang, 'appName')}
        </div>

        <div className="quick-actions-grid" style={{ marginTop: '12px' }}>
          <button
            type="button"
            className="btn-primary emerald"
            style={{ fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            onClick={handleCopyWhatsApp}
          >
            <Copy size={16} />
            <span>{t(lang, 'copySummary')}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            onClick={() => downloadLedgerCsv(ledger, lang)}
          >
            <Download size={16} />
            <span>{t(lang, 'exportCsv')}</span>
          </button>
        </div>
      </section>

      <section className="card">
        <div className="section-header">
          <h3 className="section-title">{t(lang, 'accountBalanceSheet')}</h3>
        </div>
        <div className="list-stack" style={{ gap: '8px', fontSize: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#57534e' }}>
              {t(lang, 'totalContributions', { count: summary.payerCount })}
            </span>
            <strong className="tabular-nums" style={{ color: '#047857' }}>
              {formatINR(summary.totalCollected)}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#57534e' }}>
              {t(lang, 'totalExpensesRow', { count: summary.expenseCount })}
            </span>
            <strong className="tabular-nums" style={{ color: '#dc2626' }}>
              -{formatINR(summary.totalExpenses)}
            </strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: '8px',
              borderTop: '1px solid #ebd9c3',
              fontSize: '16px',
            }}
          >
            <strong>{t(lang, 'netBalance')}</strong>
            <strong
              className="tabular-nums"
              style={{ color: summary.balance >= 0 ? '#047857' : '#dc2626' }}
            >
              {summary.balance >= 0
                ? formatINR(summary.balance)
                : `-${formatINR(Math.abs(summary.balance))}`}
            </strong>
          </div>
        </div>
      </section>

      {categorySummary.length > 0 && (
        <section className="card">
          <div className="section-header">
            <h3 className="section-title">{t(lang, 'expensesByCategory')}</h3>
          </div>
          <div className="list-stack" style={{ gap: '10px' }}>
            {categorySummary.map((cat) => (
              <div key={cat.category} className="cat-row">
                <div className="cat-row-top">
                  <span>
                    {translateCategory(cat.category, lang)}{' '}
                    <span style={{ color: '#78716c', fontWeight: 500 }}>({cat.count})</span>
                  </span>
                  <span className="tabular-nums">
                    {formatINR(cat.totalSpent)} ({cat.percentage}%)
                  </span>
                </div>
                <div className="cat-bar-track">
                  <div className="cat-bar-fill" style={{ width: `${cat.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {payerSummary.length > 0 && (
        <section className="card">
          <div className="section-header">
            <h3 className="section-title">
              {t(lang, 'memberWisePayments', { count: payerSummary.length })}
            </h3>
          </div>
          <div className="list-stack" style={{ gap: '8px' }}>
            {payerSummary.map((p, idx) => (
              <div
                key={p.payerKey}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '7px 0',
                  borderBottom: '1px solid #f3e8d8',
                  fontSize: '13px',
                }}
              >
                <div>
                  <strong>
                    {idx + 1}. {localizeUserText(p.payerName, p.payerNameTa, lang)}
                  </strong>
                  <div style={{ fontSize: '11px', color: '#78716c' }}>
                    {p.allottedAmount > 0 ? `${t(lang, 'allottedPrefix')} ${formatINR(p.allottedAmount)} · ` : ''}
                    {p.paymentCount}{' '}
                    {p.paymentCount === 1 ? t(lang, 'paymentSingle') : t(lang, 'paymentsPlural')}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong
                    className="tabular-nums"
                    style={{ color: p.totalPaid > 0 ? '#047857' : '#b91c1c' }}
                  >
                    {formatINR(p.totalPaid)}
                  </strong>
                  {p.status === 'Not Paid' && (
                    <div style={{ fontSize: '11px', color: '#b91c1c', fontWeight: 700 }}>
                      {t(lang, 'notPaidLabel')}
                    </div>
                  )}
                  {p.status === 'Partial' && (
                    <div style={{ fontSize: '11px', color: '#b45309', fontWeight: 700 }}>
                      {t(lang, 'dueLabel')} {formatINR(p.pendingAmount)}
                    </div>
                  )}
                  {(p.status === 'Settled' || p.status === 'Paid') && (
                    <div style={{ fontSize: '11px', color: '#047857', fontWeight: 700 }}>
                      {t(lang, 'paidLabel')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {(IS_ADMIN || isNativeApp()) && getEffectiveApiBase() !== '/api' && (
        <section className="card">
          <div className="section-header" style={{ marginBottom: showServerBox ? '10px' : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <Server size={16} color="#b45309" />
              <div style={{ fontSize: '13px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {getEffectiveApiBase()}
              </div>
            </div>
            <button
              type="button"
              className="mini-action-btn"
              onClick={() => setShowServerBox((prev) => !prev)}
            >
              Server URL
            </button>
          </div>

          {showServerBox && (
            <div className="form-stack">
              <input
                type="url"
                className="form-input"
                placeholder="https://your-app.onrender.com/api"
                value={serverInput}
                onChange={(e) => setServerInput(e.target.value)}
              />
              <div className="sheet-submit-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    const resetUrl = setCustomApiBase('');
                    setServerInput(resetUrl);
                    setShowServerBox(false);
                    onCopySummary('Reset Server URL');
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="btn-primary emerald"
                  onClick={() => {
                    const saved = setCustomApiBase(serverInput);
                    setServerInput(saved);
                    setShowServerBox(false);
                    window.location.reload();
                  }}
                >
                  Save &amp; Reload
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
