import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Member } from '../src/models/Member.js';
import { Payment } from '../src/models/Payment.js';
import { Expense } from '../src/models/Expense.js';
import { requireAdmin } from '../src/middleware/requireAdmin.js';
import {
  HttpError,
  assertValidObjectId,
  parseDateOrDefault,
  parseNonNegativeAmount,
  parsePositiveAmount,
  requireNonEmptyString,
} from '../src/utils/validation.js';

test('validation helpers parse valid inputs and reject invalid values', () => {
  assert.equal(requireNonEmptyString('  Kondal   Gurusamy ', 'Name'), 'Kondal Gurusamy');
  assert.throws(() => requireNonEmptyString('   ', 'Name'), HttpError);

  assert.equal(parsePositiveAmount('1250.556'), 1250.56);
  assert.throws(() => parsePositiveAmount(0), HttpError);
  assert.throws(() => parsePositiveAmount(-100), HttpError);
  assert.throws(() => parsePositiveAmount('abc'), HttpError);

  assert.equal(parseNonNegativeAmount(''), 0);
  assert.equal(parseNonNegativeAmount('3000'), 3000);
  assert.throws(() => parseNonNegativeAmount(-1), HttpError);

  const validId = new mongoose.Types.ObjectId().toString();
  assert.doesNotThrow(() => assertValidObjectId(validId));
  assert.throws(() => assertValidObjectId('not-an-object-id'), HttpError);

  assert.throws(() => parseDateOrDefault('not-a-date'), HttpError);
});

test('Member, Payment, and Expense Mongoose schemas normalize and validate fields in memory', async () => {
  const tripId = new mongoose.Types.ObjectId();

  const member = new Member({
    tripId,
    name: '  Murugan   Swami ',
    nameTa: 'முருகன் சுவாமி',
    allottedAmount: 3000.456,
  });
  await member.validate();
  assert.equal(member.name, 'Murugan Swami');
  assert.equal(member.nameTa, 'முருகன் சுவாமி');
  assert.equal(member.memberKey, 'murugan swami');
  assert.equal(member.allottedAmount, 3000.46);

  const payment = new Payment({
    tripId,
    payerName: '  Ramesh   Swami ',
    amount: 1500.456,
    paymentMode: 'UPI',
  });
  await payment.validate();

  assert.equal(payment.payerName, 'Ramesh Swami');
  assert.equal(payment.payerKey, 'ramesh swami');
  assert.equal(payment.amount, 1500.46);

  const expense = new Expense({
    tripId,
    title: 'Annadanam Rice',
    titleTa: 'அன்னதானம் அரிசி',
    category: 'Food & Annadanam',
    amount: 2200,
    paidBy: '  ',
  });
  await expense.validate();

  assert.equal(expense.paidBy, 'Sangam Fund');
  assert.equal(expense.titleTa, 'அன்னதானம் அரிசி');
});

test('requireAdmin blocks missing/invalid x-admin-key when ADMIN_KEY is configured', () => {
  const previous = process.env.ADMIN_KEY;
  process.env.ADMIN_KEY = 'secret-sangam-123';
  try {
    let nextCalled = false;
    const makeRes = () => ({
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      },
    });

    const resDenied = makeRes();
    requireAdmin({ header: () => '' }, resDenied, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(resDenied.statusCode, 403);

    const resAllowed = makeRes();
    requireAdmin({ header: (name) => (name === 'x-admin-key' ? 'secret-sangam-123' : '') }, resAllowed, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  } finally {
    if (previous === undefined) {
      delete process.env.ADMIN_KEY;
    } else {
      process.env.ADMIN_KEY = previous;
    }
  }
});
