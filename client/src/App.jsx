import { useCallback, useEffect, useState } from 'react';
import {
  IS_ADMIN,
  api,
  getEffectiveApiBase,
  isNativeApp,
  setCustomAdminKey,
  setCustomApiBase,
} from './api/client.js';
import { formatINR } from './utils/format.js';
import { t } from './utils/i18n.js';
import { localizeUserText } from './utils/transliterate.js';
import { Header } from './components/Header.jsx';
import { BottomNav } from './components/BottomNav.jsx';
import { DashboardTab } from './components/DashboardTab.jsx';
import { PaymentsTab } from './components/PaymentsTab.jsx';
import { ExpensesTab } from './components/ExpensesTab.jsx';
import { ReportsTab } from './components/ReportsTab.jsx';
import { MemberSheet } from './components/MemberSheet.jsx';
import { FixedAmountSheet } from './components/FixedAmountSheet.jsx';
import { PaymentSheet } from './components/PaymentSheet.jsx';
import { ExpenseSheet } from './components/ExpenseSheet.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('asskg_lang') || 'en');
  const [activeTab, setActiveTab] = useState('home');
  const [ledger, setLedger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [memberSheetOpen, setMemberSheetOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [fixedSheetOpen, setFixedSheetOpen] = useState(false);

  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [prefillPayer, setPrefillPayer] = useState(null);

  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [showServerSettings, setShowServerSettings] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(() => getEffectiveApiBase());
  const [adminKeyInput, setAdminKeyInput] = useState(
    () => localStorage.getItem('asskg_admin_key') || ''
  );

  const [toast, setToast] = useState(null);

  useEffect(() => {
    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      document.documentElement.style.setProperty('--vvh', `${vv.height}px`);
      document.documentElement.style.setProperty('--vvt', `${vv.offsetTop}px`);
    };

    syncViewport();
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewport);
      window.visualViewport.addEventListener('scroll', syncViewport);
    }
    window.addEventListener('resize', syncViewport);

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', syncViewport);
        window.visualViewport.removeEventListener('scroll', syncViewport);
      }
      window.removeEventListener('resize', syncViewport);
    };
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => {
      const next = prev === 'en' ? 'ta' : 'en';
      localStorage.setItem('asskg_lang', next);
      return next;
    });
  }, []);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadWorkspace = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError('');

    try {
      const { trips: tripList } = await api.getTrips();
      const selected = tripList.find((item) => item.isActive) || tripList[0];
      if (selected) {
        const ledgerData = await api.getTripLedger(selected._id);
        setLedger(ledgerData);
      }
    } catch (err) {
      setLoadError(err.message || 'Could not connect to server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeTripId = ledger?.trip?._id;

  const refreshActiveLedger = useCallback(async () => {
    await loadWorkspace(true);
  }, [loadWorkspace]);

  const handleSaveMemberSingle = async (payload, { editingMember: currentEditing, keepOpen }) => {
    if (!activeTripId) return;
    if (currentEditing?.memberId) {
      await api.updateMember(currentEditing.memberId, payload);
      showToast(localizeUserText(payload.name, payload.nameTa, lang));
    } else {
      await api.createMember({ ...payload, tripId: activeTripId });
      showToast(localizeUserText(payload.name, payload.nameTa, lang));
    }
    await refreshActiveLedger();
    if (!keepOpen) {
      setMemberSheetOpen(false);
      setEditingMember(null);
    }
  };

  const handleSaveMemberBulk = async (payload) => {
    if (!activeTripId) return;
    const result = await api.bulkCreateMembers({ ...payload, tripId: activeTripId });
    await refreshActiveLedger();
    setMemberSheetOpen(false);
    setEditingMember(null);
    showToast(`+${result.addedCount}`);
  };

  const handleApplyFixedAmount = async ({ allottedAmount, applyToExisting }) => {
    if (!activeTripId) return;
    await api.applyFixedAmount({
      tripId: activeTripId,
      allottedAmount,
      applyToExisting,
    });
    await refreshActiveLedger();
    showToast(formatINR(allottedAmount));
  };

  const handleMarkPaid = async (person) => {
    try {
      await api.markMemberPaid(person.memberId, { paymentMode: 'Cash' });
      await refreshActiveLedger();
      showToast(`${localizeUserText(person.payerName, person.payerNameTa, lang)} — ${t(lang, 'paidLabel')}`);
    } catch (err) {
      showToast(err.message || 'Failed to mark paid', true);
    }
  };

  const handleSavePayment = async (payload, { editingId, keepOpen }) => {
    if (!activeTripId) return;
    if (editingId) {
      await api.updatePayment(editingId, payload);
      showToast(formatINR(payload.amount));
    } else {
      await api.createPayment({ ...payload, tripId: activeTripId });
      showToast(`${formatINR(payload.amount)} — ${localizeUserText(payload.payerName, '', lang)}`);
    }
    await refreshActiveLedger();
    if (!keepOpen) {
      setPaymentSheetOpen(false);
      setEditingPayment(null);
      setPrefillPayer(null);
    }
  };

  const handleSaveExpense = async (payload, { editingId, keepOpen }) => {
    if (!activeTripId) return;
    if (editingId) {
      await api.updateExpense(editingId, payload);
      showToast(formatINR(payload.amount));
    } else {
      await api.createExpense({ ...payload, tripId: activeTripId });
      showToast(formatINR(payload.amount));
    }
    await refreshActiveLedger();
    if (!keepOpen) {
      setExpenseSheetOpen(false);
      setEditingExpense(null);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.type === 'mark-unpaid') {
        await api.markMemberUnpaid(confirmState.item.memberId);
        await refreshActiveLedger();
      } else if (confirmState.type === 'member') {
        await api.deleteMember(confirmState.item.memberId);
        setMemberSheetOpen(false);
        setEditingMember(null);
        await refreshActiveLedger();
      } else if (confirmState.type === 'payment') {
        await api.deletePayment(confirmState.item._id);
        await refreshActiveLedger();
      } else if (confirmState.type === 'expense') {
        await api.deleteExpense(confirmState.item._id);
        await refreshActiveLedger();
      }
      setConfirmState(null);
    } catch (err) {
      showToast(err.message || 'Action failed', true);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div
      className="app-backdrop"
      onFocusCapture={(e) => {
        const tag = e.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          setTimeout(() => {
            e.target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
          }, 220);
        }
      }}
    >
      <div className="mobile-shell">
        <Header
          lang={lang}
          isAdmin={IS_ADMIN}
          onToggleLang={toggleLanguage}
          onRefresh={refreshActiveLedger}
          refreshing={refreshing}
        />

        {toast && (
          <div className={`toast-banner ${toast.isError ? 'error' : ''}`} role="status">
            {toast.message}
          </div>
        )}

        <main className="main-content">
          {loading ? (
            <div className="card empty-state">
              <h4>{t(lang, 'loadingLedger')}</h4>
              <p>{t(lang, 'fetchingData')}</p>
            </div>
          ) : loadError ? (
            <div className="card empty-state">
              <img
                src="/logo.png"
                alt="Logo"
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '18px',
                  margin: '0 auto 6px',
                  display: 'block',
                  border: '2px solid #ebd9c3',
                }}
              />
              <h4>{t(lang, 'connectionIssue')}</h4>
              <p>{loadError}</p>
              <div style={{ fontSize: '11px', color: '#78716c', marginBottom: '12px', wordBreak: 'break-all' }}>
                {getEffectiveApiBase()}
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 'unset', minWidth: '140px' }}
                  onClick={() => loadWorkspace()}
                >
                  {t(lang, 'retryConnection')}
                </button>
                {(IS_ADMIN || isNativeApp()) && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowServerSettings((prev) => !prev)}
                  >
                    Server URL
                  </button>
                )}
              </div>

              {showServerSettings && (
                <div className="form-stack" style={{ marginTop: '14px', textAlign: 'left' }}>
                  <div className="form-field">
                    <label className="form-label" htmlFor="server-url-input">
                      Backend API URL (Render or Local Wi-Fi)
                    </label>
                    <input
                      id="server-url-input"
                      type="url"
                      className="form-input"
                      placeholder="https://your-app.onrender.com/api"
                      value={serverUrlInput}
                      onChange={(e) => setServerUrlInput(e.target.value)}
                    />
                  </div>
                  {IS_ADMIN && (
                    <div className="form-field">
                      <label className="form-label" htmlFor="server-key-input">
                        Admin Key (Optional Override)
                      </label>
                      <input
                        id="server-key-input"
                        type="password"
                        className="form-input"
                        placeholder="Leave blank to use built-in key"
                        value={adminKeyInput}
                        onChange={(e) => setAdminKeyInput(e.target.value)}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn-primary emerald"
                    onClick={() => {
                      const saved = setCustomApiBase(serverUrlInput);
                      setServerUrlInput(saved);
                      if (IS_ADMIN) {
                        setCustomAdminKey(adminKeyInput);
                      }
                      setShowServerSettings(false);
                      loadWorkspace();
                    }}
                  >
                    Save URL &amp; Retry
                  </button>
                </div>
              )}
            </div>
          ) : ledger ? (
            <>
              {activeTab === 'home' && (
                <DashboardTab
                  ledger={ledger}
                  lang={lang}
                  isAdmin={IS_ADMIN}
                  onAddPayment={() => {
                    setEditingPayment(null);
                    setPrefillPayer(null);
                    setPaymentSheetOpen(true);
                  }}
                  onAddExpense={() => {
                    setEditingExpense(null);
                    setExpenseSheetOpen(true);
                  }}
                  onAddMember={() => {
                    setEditingMember(null);
                    setMemberSheetOpen(true);
                    setActiveTab('payments');
                  }}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'payments' && (
                <PaymentsTab
                  ledger={ledger}
                  lang={lang}
                  isAdmin={IS_ADMIN}
                  onAddMember={() => {
                    setEditingMember(null);
                    setMemberSheetOpen(true);
                  }}
                  onEditMember={(person) => {
                    setEditingMember(person);
                    setMemberSheetOpen(true);
                  }}
                  onOpenFixedAmount={() => setFixedSheetOpen(true)}
                  onMarkPaid={handleMarkPaid}
                  onMarkUnpaid={(person) =>
                    setConfirmState({
                      type: 'mark-unpaid',
                      item: person,
                      confirmLabel: t(lang, 'markNotPaidBtn'),
                      title: t(lang, 'markUnpaidTitle'),
                      message: t(lang, 'markUnpaidMsg', {
                        amount: formatINR(person.totalPaid),
                        name: localizeUserText(person.payerName, person.payerNameTa, lang),
                      }),
                    })
                  }
                  onAddPayment={() => {
                    setEditingPayment(null);
                    setPrefillPayer(null);
                    setPaymentSheetOpen(true);
                  }}
                  onQuickAddForPayer={(person) => {
                    setEditingPayment(null);
                    setPrefillPayer(person);
                    setPaymentSheetOpen(true);
                  }}
                  onEditPayment={(payment) => {
                    setPrefillPayer(null);
                    setEditingPayment(payment);
                    setPaymentSheetOpen(true);
                  }}
                  onDeletePayment={(payment) =>
                    setConfirmState({
                      type: 'payment',
                      item: payment,
                      confirmLabel: t(lang, 'deleteBtn'),
                      title: t(lang, 'deletePaymentTitle'),
                      message: t(lang, 'deletePaymentMsg', {
                        amount: formatINR(payment.amount),
                        name: localizeUserText(payment.payerName, payment.payerNameTa, lang),
                      }),
                    })
                  }
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesTab
                  ledger={ledger}
                  lang={lang}
                  isAdmin={IS_ADMIN}
                  onAddExpense={() => {
                    setEditingExpense(null);
                    setExpenseSheetOpen(true);
                  }}
                  onEditExpense={(expense) => {
                    setEditingExpense(expense);
                    setExpenseSheetOpen(true);
                  }}
                  onDeleteExpense={(expense) =>
                    setConfirmState({
                      type: 'expense',
                      item: expense,
                      confirmLabel: t(lang, 'deleteBtn'),
                      title: t(lang, 'deleteExpenseTitle'),
                      message: t(lang, 'deleteExpenseMsg', {
                        title: localizeUserText(expense.title, expense.titleTa, lang),
                        amount: formatINR(expense.amount),
                      }),
                    })
                  }
                />
              )}

              {activeTab === 'reports' && (
                <ReportsTab
                  ledger={ledger}
                  lang={lang}
                  onCopySummary={showToast}
                />
              )}
            </>
          ) : null}
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} lang={lang} />

        {IS_ADMIN && (
          <>
            <MemberSheet
              isOpen={memberSheetOpen}
              lang={lang}
              onClose={() => {
                setMemberSheetOpen(false);
                setEditingMember(null);
              }}
              onSaveSingle={handleSaveMemberSingle}
              onSaveBulk={handleSaveMemberBulk}
              onDeleteMember={(member) =>
                setConfirmState({
                  type: 'member',
                  item: member,
                  confirmLabel: t(lang, 'removePersonBtn'),
                  title: t(lang, 'removePersonTitle'),
                  message: t(lang, 'removePersonMsg', {
                    name: localizeUserText(member.payerName, member.payerNameTa, lang),
                  }),
                })
              }
              editingMember={editingMember}
              defaultAllotted={ledger?.summary?.targetPerPerson || 0}
            />

            <FixedAmountSheet
              isOpen={fixedSheetOpen}
              lang={lang}
              currentFixedAmount={ledger?.summary?.targetPerPerson || 0}
              memberCount={ledger?.summary?.memberCount || 0}
              onClose={() => setFixedSheetOpen(false)}
              onApply={handleApplyFixedAmount}
            />

            <PaymentSheet
              isOpen={paymentSheetOpen}
              lang={lang}
              onClose={() => {
                setPaymentSheetOpen(false);
                setEditingPayment(null);
                setPrefillPayer(null);
              }}
              onSave={handleSavePayment}
              editingPayment={editingPayment}
              prefillPayer={prefillPayer}
              existingPayers={ledger?.payerSummary || []}
            />

            <ExpenseSheet
              isOpen={expenseSheetOpen}
              lang={lang}
              onClose={() => {
                setExpenseSheetOpen(false);
                setEditingExpense(null);
              }}
              onSave={handleSaveExpense}
              editingExpense={editingExpense}
            />

            <ConfirmDialog
              isOpen={Boolean(confirmState)}
              lang={lang}
              title={confirmState?.title || ''}
              message={confirmState?.message || ''}
              confirmLabel={confirmState?.confirmLabel || t(lang, 'deleteBtn')}
              busy={confirmBusy}
              onCancel={() => setConfirmState(null)}
              onConfirm={handleConfirmAction}
            />
          </>
        )}
      </div>
    </div>
  );
}
