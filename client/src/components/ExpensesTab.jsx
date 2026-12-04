import { useMemo, useState } from 'react';
import { Pencil, Plus, Receipt, Search, Trash2, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, formatDateShort, formatINR } from '../utils/format.js';
import { t, translateCategory, translateMode } from '../utils/i18n.js';
import { localizeUserText, toEnglishDisplay, toTamilDisplay } from '../utils/transliterate.js';

export function ExpensesTab({
  ledger,
  lang,
  isAdmin = true,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) {
  const { summary, categorySummary = [], expenses = [] } = ledger;
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (selectedCategory !== 'All' && exp.category !== selectedCategory) return false;
      if (!query) return true;
      const enTitle = toEnglishDisplay(exp.title).toLowerCase();
      const taTitle = toTamilDisplay(exp.title, exp.titleTa).toLowerCase();
      const catLabel = translateCategory(exp.category, lang).toLowerCase();
      return (
        exp.title.toLowerCase().includes(query) ||
        enTitle.includes(query) ||
        taTitle.includes(query) ||
        exp.category.toLowerCase().includes(query) ||
        catLabel.includes(query) ||
        (exp.paidBy && exp.paidBy.toLowerCase().includes(query)) ||
        (exp.notes && exp.notes.toLowerCase().includes(query))
      );
    });
  }, [expenses, selectedCategory, query, lang]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filteredExpenses]
  );

  return (
    <>
      <div className="section-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title" style={{ fontSize: '17px' }}>
            {t(lang, 'expensesTitle')}
          </h2>
          <div style={{ fontSize: '12px', color: '#78716c', marginTop: '2px' }}>
            {t(lang, 'totalSpentLabel')}{' '}
            <strong className="tabular-nums">{formatINR(summary.totalExpenses)}</strong>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="action-cta-btn expense"
            style={{ minHeight: '40px', padding: '8px 14px', fontSize: '13px' }}
            onClick={onAddExpense}
          >
            <Plus size={16} />
            <span>{t(lang, 'addExpense')}</span>
          </button>
        )}
      </div>

      <div className="search-row">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder={t(lang, 'searchExpensePlaceholder')}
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

      <div className="chips-scroll" role="tablist" aria-label="Filter expenses by category">
        <button
          type="button"
          className={`chip-btn ${selectedCategory === 'All' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('All')}
        >
          {t(lang, 'allCategoriesCount', { count: expenses.length })}
        </button>
        {EXPENSE_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className={`chip-btn ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category)}
          >
            {translateCategory(category, lang)}
          </button>
        ))}
      </div>

      {categorySummary.length > 0 && selectedCategory === 'All' && !query && (
        <section className="card">
          <div className="section-header">
            <h3 className="section-title">{t(lang, 'categoryBreakdown')}</h3>
            <span style={{ fontSize: '12px', color: '#78716c', fontWeight: 700 }}>
              {t(lang, 'categoriesCount', { count: categorySummary.length })}
            </span>
          </div>
          <div className="list-stack" style={{ gap: '10px' }}>
            {categorySummary.map((cat) => (
              <div key={cat.category} className="cat-row">
                <div className="cat-row-top">
                  <span>{translateCategory(cat.category, lang)}</span>
                  <span className="tabular-nums">
                    {formatINR(cat.totalSpent)}{' '}
                    <span style={{ color: '#78716c', fontWeight: 600 }}>({cat.percentage}%)</span>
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

      {(selectedCategory !== 'All' || query) && filteredExpenses.length > 0 && (
        <div style={{ fontSize: '12px', color: '#57534e', fontWeight: 700 }}>
          {t(lang, 'showingExpensesTotal', { count: filteredExpenses.length })}{' '}
          <span className="tabular-nums">{formatINR(filteredTotal)}</span>
        </div>
      )}

      {filteredExpenses.length === 0 ? (
        <div className="card empty-state">
          <Receipt size={30} color="#b45309" />
          <h4>
            {expenses.length === 0 ? t(lang, 'noExpensesYet') : t(lang, 'noMatchingExpenses')}
          </h4>
          <p>{expenses.length === 0 ? t(lang, 'noExpensesHint') : t(lang, 'tryAnotherFilter')}</p>
        </div>
      ) : (
        <div className="list-stack">
          {filteredExpenses.map((expense) => (
            <article key={expense._id} className="entry-card">
              <div className="entry-main">
                <div className="entry-left">
                  <div className="avatar-circle out">
                    <Receipt size={18} />
                  </div>
                  <div className="entry-info">
                    <h3 className="entry-name">
                      {localizeUserText(expense.title, expense.titleTa, lang)}
                    </h3>
                    <div className="entry-meta">
                      <span>{formatDateShort(expense.spentAt, lang)}</span>
                      <span className="pill mode">
                        {translateCategory(expense.category, lang)}
                      </span>
                      <span className="pill mode">{translateMode(expense.paymentMode, lang)}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#57534e', marginTop: '4px' }}>
                      {t(lang, 'paidVia')}{' '}
                      <strong>
                        {localizeUserText(expense.paidBy || 'Sangam Fund', '', lang)}
                      </strong>
                    </div>
                    {expense.notes && <div className="entry-notes">{expense.notes}</div>}
                  </div>
                </div>
                <div className="entry-right">
                  <div className="entry-amount out tabular-nums">-{formatINR(expense.amount)}</div>
                </div>
              </div>

              {isAdmin && (
                <div className="entry-actions-row">
                  <span style={{ fontSize: '11px', color: '#78716c' }}>
                    {t(lang, 'expenseEntry')}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="mini-action-btn"
                      onClick={() => onEditExpense(expense)}
                    >
                      <Pencil size={13} />
                      {t(lang, 'edit')}
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn danger"
                      onClick={() => onDeleteExpense(expense)}
                    >
                      <Trash2 size={13} />
                      {t(lang, 'deleteBtn')}
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
