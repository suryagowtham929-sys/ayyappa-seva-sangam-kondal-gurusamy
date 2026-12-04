import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTripLedger } from '../src/utils/ledger.js';

test('buildTripLedger aggregates members, unpaid/partial/settled statuses, and surplus balance', () => {
  const trip = {
    _id: 't1',
    name: 'Sabarimala Temple Trip 2026',
    targetPerPerson: 3000,
  };

  const members = [
    {
      _id: 'm1',
      name: 'Karthik Swami',
      nameTa: 'கார்த்திக் சுவாமி',
      memberKey: 'karthik swami',
      phone: '9876543210',
      allottedAmount: 3000,
    },
    {
      _id: 'm2',
      name: 'Murugan',
      memberKey: 'murugan',
      allottedAmount: 3000,
    },
    {
      _id: 'm3',
      name: 'Senthil',
      memberKey: 'senthil',
      allottedAmount: 3000,
    },
    {
      _id: 'm4',
      name: 'Babu',
      memberKey: 'babu',
      allottedAmount: 2500,
    },
  ];

  const payments = [
    {
      _id: 'p1',
      payerName: 'Karthik Swami',
      payerKey: 'karthik swami',
      phone: '9876543210',
      amount: 1500,
      paymentMode: 'UPI',
      paidAt: '2026-12-01T10:00:00.000Z',
    },
    {
      _id: 'p2',
      payerName: '  karthik   swami ',
      amount: 1500,
      paymentMode: 'Cash',
      paidAt: '2026-12-02T10:00:00.000Z',
    },
    {
      _id: 'p3',
      payerName: 'Murugan',
      payerKey: 'murugan',
      amount: 2000,
      paymentMode: 'Cash',
      paidAt: '2026-12-03T10:00:00.000Z',
    },
    {
      _id: 'p4',
      payerName: 'Senthil',
      payerKey: 'senthil',
      amount: 3500,
      paymentMode: 'Bank Transfer',
      paidAt: '2026-12-03T12:00:00.000Z',
    },
  ];

  const expenses = [
    {
      _id: 'e1',
      title: 'Bus Advance',
      category: 'Travel & Bus',
      amount: 4000,
      spentAt: '2026-12-02T09:00:00.000Z',
    },
    {
      _id: 'e2',
      title: 'Annadanam Rice & Dal',
      category: 'Food & Annadanam',
      amount: 1000,
      spentAt: '2026-12-03T14:00:00.000Z',
    },
  ];

  const ledger = buildTripLedger(trip, payments, expenses, members);

  assert.equal(ledger.summary.totalCollected, 8500);
  assert.equal(ledger.summary.totalExpenses, 5000);
  assert.equal(ledger.summary.balance, 3500);
  assert.equal(ledger.summary.totalAllotted, 11500);
  assert.equal(ledger.summary.totalPendingToCollect, 3500);
  assert.equal(ledger.summary.memberCount, 4);
  assert.equal(ledger.summary.payerCount, 3);
  assert.equal(ledger.summary.paidFullCount, 2);
  assert.equal(ledger.summary.partialCount, 1);
  assert.equal(ledger.summary.unpaidCount, 1);

  const babu = ledger.payerSummary.find((p) => p.payerKey === 'babu');
  assert.equal(babu.status, 'Not Paid');
  assert.equal(babu.totalPaid, 0);
  assert.equal(babu.pendingAmount, 2500);

  const karthik = ledger.payerSummary.find((p) => p.payerKey === 'karthik swami');
  assert.equal(karthik.payerNameTa, 'கார்த்திக் சுவாமி');
  assert.equal(karthik.totalPaid, 3000);
  assert.equal(karthik.paymentCount, 2);
  assert.equal(karthik.status, 'Settled');
  assert.equal(karthik.pendingAmount, 0);
  assert.deepEqual(karthik.modes, ['UPI', 'Cash']);

  const murugan = ledger.payerSummary.find((p) => p.payerKey === 'murugan');
  assert.equal(murugan.status, 'Partial');
  assert.equal(murugan.pendingAmount, 1000);

  const senthil = ledger.payerSummary.find((p) => p.payerKey === 'senthil');
  assert.equal(senthil.status, 'Overpaid');
  assert.equal(senthil.overpaidAmount, 500);
});

test('buildTripLedger handles deficit balance and zero allotted amount', () => {
  const ledger = buildTripLedger(
    { _id: 't2', name: 'Local Pooja', targetPerPerson: 0 },
    [{ _id: 'p1', payerName: 'Babu', amount: 500 }],
    [{ _id: 'e1', title: 'Flowers', category: 'Pooja & Offerings', amount: 750 }],
    []
  );

  assert.equal(ledger.summary.balance, -250);
  assert.equal(ledger.payerSummary[0].status, 'Paid');
  assert.equal(ledger.payerSummary[0].pendingAmount, 0);
});
