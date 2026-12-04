import { normalizePayerKey } from '../models/Payment.js';

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function buildTripLedger(trip, payments, expenses, members = []) {
  const targetPerPerson = roundMoney(trip.targetPerPerson || 0);
  let totalCollected = 0;
  let totalExpenses = 0;

  const payerMap = new Map();

  for (const member of members) {
    const key = member.memberKey || normalizePayerKey(member.name);
    if (!key) continue;
    payerMap.set(key, {
      memberId: String(member._id),
      payerKey: key,
      payerName: member.name,
      payerNameTa: member.nameTa || '',
      phone: member.phone || '',
      notes: member.notes || '',
      allottedAmount: roundMoney(member.allottedAmount ?? targetPerPerson),
      totalPaid: 0,
      paymentCount: 0,
      lastPaidAt: null,
      _lastTime: 0,
      modes: [],
    });
  }

  for (const payment of payments) {
    const amount = roundMoney(payment.amount);
    totalCollected = roundMoney(totalCollected + amount);

    const key = payment.payerKey || normalizePayerKey(payment.payerName);
    const existing = payerMap.get(key);
    const paidAtTime = new Date(payment.paidAt || payment.createdAt || Date.now()).getTime();

    if (!existing) {
      payerMap.set(key, {
        memberId: null,
        payerKey: key,
        payerName: payment.payerName,
        payerNameTa: '',
        phone: payment.phone || '',
        notes: '',
        allottedAmount: targetPerPerson,
        totalPaid: amount,
        paymentCount: 1,
        lastPaidAt: payment.paidAt || payment.createdAt,
        _lastTime: paidAtTime,
        modes: [payment.paymentMode || 'Cash'],
      });
    } else {
      existing.totalPaid = roundMoney(existing.totalPaid + amount);
      existing.paymentCount += 1;
      if (payment.phone && !existing.phone) {
        existing.phone = payment.phone;
      }
      if (paidAtTime >= existing._lastTime) {
        existing._lastTime = paidAtTime;
        existing.lastPaidAt = payment.paidAt || payment.createdAt;
        if (!existing.memberId) {
          existing.payerName = payment.payerName;
        }
      }
      if (payment.paymentMode && !existing.modes.includes(payment.paymentMode)) {
        existing.modes.push(payment.paymentMode);
      }
    }
  }

  let totalAllotted = 0;
  let totalPendingToCollect = 0;
  let paidFullCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let actualPayerCount = 0;

  const payerSummary = Array.from(payerMap.values())
    .map(({ _lastTime, ...item }) => {
      const allotted = roundMoney(item.allottedAmount || 0);
      totalAllotted = roundMoney(totalAllotted + allotted);
      if (item.totalPaid > 0) {
        actualPayerCount += 1;
      }

      let status = 'Not Paid';
      let pendingAmount = 0;
      let overpaidAmount = 0;

      if (allotted > 0) {
        if (item.totalPaid === 0) {
          status = 'Not Paid';
          pendingAmount = allotted;
          unpaidCount += 1;
        } else if (item.totalPaid < allotted) {
          status = 'Partial';
          pendingAmount = roundMoney(allotted - item.totalPaid);
          partialCount += 1;
        } else if (item.totalPaid === allotted) {
          status = 'Settled';
          paidFullCount += 1;
        } else {
          status = 'Overpaid';
          overpaidAmount = roundMoney(item.totalPaid - allotted);
          paidFullCount += 1;
        }
      } else if (item.totalPaid > 0) {
        status = 'Paid';
        paidFullCount += 1;
      } else {
        status = 'Not Paid';
        unpaidCount += 1;
      }

      totalPendingToCollect = roundMoney(totalPendingToCollect + pendingAmount);

      return {
        ...item,
        allottedAmount: allotted,
        pendingAmount,
        overpaidAmount,
        status,
      };
    })
    .sort((a, b) => a.payerName.localeCompare(b.payerName));

  const enrichedPayments = payments.map((p) => {
    const key = p.payerKey || normalizePayerKey(p.payerName);
    const memberMatch = payerMap.get(key);
    return {
      ...p,
      payerNameTa: memberMatch?.payerNameTa || '',
    };
  });

  const categoryMap = new Map();

  for (const expense of expenses) {
    const amount = roundMoney(expense.amount);
    totalExpenses = roundMoney(totalExpenses + amount);

    const category = expense.category || 'Medical & Misc';
    const existing = categoryMap.get(category);
    if (!existing) {
      categoryMap.set(category, {
        category,
        totalSpent: amount,
        count: 1,
      });
    } else {
      existing.totalSpent = roundMoney(existing.totalSpent + amount);
      existing.count += 1;
    }
  }

  const categorySummary = Array.from(categoryMap.values())
    .map((entry) => ({
      ...entry,
      percentage: totalExpenses > 0 ? Math.round((entry.totalSpent / totalExpenses) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent);

  const balance = roundMoney(totalCollected - totalExpenses);

  return {
    trip,
    summary: {
      totalCollected,
      totalExpenses,
      balance,
      totalAllotted,
      totalPendingToCollect,
      memberCount: payerSummary.length,
      payerCount: actualPayerCount,
      paidFullCount,
      partialCount,
      unpaidCount,
      paymentCount: payments.length,
      expenseCount: expenses.length,
      targetPerPerson,
    },
    payerSummary,
    categorySummary,
    payments: enrichedPayments,
    expenses,
  };
}
