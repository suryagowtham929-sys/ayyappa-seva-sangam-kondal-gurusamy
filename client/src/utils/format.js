import { t, translateCategory } from './i18n.js';
import { localizeUserText } from './transliterate.js';

export const APP_NAME = 'AYYAPPA SEVA SANGAM KONDAL GURUSAMY';

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

export const EXPENSE_CATEGORIES = [
  'Travel & Bus',
  'Food & Annadanam',
  'Pooja & Offerings',
  'Accommodation',
  'Fuel & Toll',
  'Irumudi & Kit',
  'Medical & Misc',
];

export const EXPENSE_PRESETS = [
  { title: 'Bus Rent / Advance', category: 'Travel & Bus' },
  { title: 'Annadanam & Food', category: 'Food & Annadanam' },
  { title: 'Pooja Items & Camphor', category: 'Pooja & Offerings' },
  { title: 'Diesel & Toll', category: 'Fuel & Toll' },
  { title: 'Room / Cottage Stay', category: 'Accommodation' },
  { title: 'Irumudi Kit', category: 'Irumudi & Kit' },
  { title: 'Tea & Snacks', category: 'Food & Annadanam' },
];

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return inrFormatter.format(num);
}

export function formatDateShort(value, lang = 'en') {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toDateInputValue(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildWhatsAppSummary(ledger, lang = 'en') {
  if (!ledger) return '';
  const { summary, payerSummary, categorySummary } = ledger;
  const appHeading = t(lang, 'appName');

  const lines = [
    `*${appHeading}*`,
    `${formatDateShort(new Date(), lang)}`,
    '',
    `*${t(lang, 'accountBalanceSheet').toUpperCase()}*`,
    `${t(lang, 'totalPaid')}: ${formatINR(summary.totalCollected)} (${summary.paidFullCount}/${payerSummary.length})`,
    `${t(lang, 'totalExpenses')}: ${formatINR(summary.totalExpenses)} (${summary.expenseCount})`,
    `${t(lang, 'netBalance')}: ${summary.balance >= 0 ? formatINR(summary.balance) : `-${formatINR(Math.abs(summary.balance))}`}`,
  ];

  if (summary.targetPerPerson > 0) {
    lines.push(t(lang, 'fixedPerPerson', { amount: formatINR(summary.targetPerPerson) }));
  }

  if (payerSummary.length > 0) {
    lines.push('', `*${t(lang, 'navWhoPaid').toUpperCase()} (${summary.paidFullCount}/${payerSummary.length})*`);
    payerSummary.forEach((p, idx) => {
      const displayName = localizeUserText(p.payerName, p.payerNameTa, lang);
      const allottedInfo = p.allottedAmount > 0 ? ` / ${formatINR(p.allottedAmount)}` : '';
      const statusTag =
        p.status === 'Not Paid'
          ? ` [${t(lang, 'notPaidLabel')}]`
          : p.pendingAmount > 0
            ? ` [${t(lang, 'dueLabel')} ${formatINR(p.pendingAmount)}]`
            : ` [${t(lang, 'paidLabel')}]`;
      lines.push(`${idx + 1}. ${displayName}: ${formatINR(p.totalPaid)}${allottedInfo}${statusTag}`);
    });
  }

  if (categorySummary.length > 0) {
    lines.push('', `*${t(lang, 'expensesByCategory').toUpperCase()}*`);
    categorySummary.forEach((c) => {
      lines.push(`- ${translateCategory(c.category, lang)}: ${formatINR(c.totalSpent)} (${c.percentage}%)`);
    });
  }

  lines.push('', lang === 'ta' ? 'சுவாமியே சரணம் ஐயப்பா' : 'Swamiye Saranam Ayyappa');
  return lines.join('\n');
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadLedgerCsv(ledger, lang = 'en') {
  if (!ledger) return;
  const rows = [
    [t(lang, 'appName'), formatDateShort(new Date(), lang)],
    [
      t(lang, 'totalPaid'),
      ledger.summary.totalCollected,
      t(lang, 'totalExpenses'),
      ledger.summary.totalExpenses,
      t(lang, 'netBalance'),
      ledger.summary.balance,
    ],
    [],
    ['Type', 'Date', 'Person / Description', 'Category / Phone', 'Mode', 'Paid By', 'Amount (INR)', 'Notes'],
  ];

  ledger.payments.forEach((p) => {
    rows.push([
      'PAYMENT (IN)',
      formatDateShort(p.paidAt, lang),
      localizeUserText(p.payerName, p.payerNameTa, lang),
      p.phone || '-',
      p.paymentMode,
      localizeUserText(p.payerName, p.payerNameTa, lang),
      p.amount,
      p.notes || '',
    ]);
  });

  ledger.expenses.forEach((e) => {
    rows.push([
      'EXPENSE (OUT)',
      formatDateShort(e.spentAt, lang),
      localizeUserText(e.title, e.titleTa, lang),
      translateCategory(e.category, lang),
      e.paymentMode,
      e.paidBy || 'Sangam Fund',
      -Math.abs(e.amount),
      e.notes || '',
    ]);
  });

  const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ayyappa-seva-sangam-ledger.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
