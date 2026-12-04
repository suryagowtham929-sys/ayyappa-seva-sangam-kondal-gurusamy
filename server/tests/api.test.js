import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/ayyappa_seva_sangam_test';

let server;
let baseUrl;

test.before(async () => {
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 4000 });
  await mongoose.connection.dropDatabase();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test('full MERN trip, member roster, mark-paid/unpaid, payment, expense, and ledger API lifecycle', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);

  const tripsRes = await fetch(`${baseUrl}/api/trips`);
  const tripsData = await tripsRes.json();
  const tripId = tripsData.trips[0]._id;

  const bulkRes = await fetch(`${baseUrl}/api/members/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tripId,
      allottedAmount: 2500,
      entries: ['Aravind', 'Murugan'],
    }),
  });
  assert.equal(bulkRes.status, 201);
  const { members } = await bulkRes.json();
  assert.equal(members.length, 2);

  const markPaidRes = await fetch(`${baseUrl}/api/members/${members[0]._id}/mark-paid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentMode: 'Cash' }),
  });
  assert.equal(markPaidRes.status, 201);

  const ledger1Res = await fetch(`${baseUrl}/api/trips/${tripId}/ledger`);
  const ledger1 = await ledger1Res.json();
  assert.equal(ledger1.summary.memberCount, 2);
  assert.equal(ledger1.summary.paidFullCount, 1);
  assert.equal(ledger1.summary.unpaidCount, 1);
  assert.equal(ledger1.summary.totalAllotted, 5000);
  assert.equal(ledger1.summary.totalCollected, 2500);
  assert.equal(ledger1.summary.totalPendingToCollect, 2500);

  const markUnpaidRes = await fetch(`${baseUrl}/api/members/${members[0]._id}/mark-unpaid`, {
    method: 'POST',
  });
  assert.equal(markUnpaidRes.status, 200);

  const ledger2Res = await fetch(`${baseUrl}/api/trips/${tripId}/ledger`);
  const ledger2 = await ledger2Res.json();
  assert.equal(ledger2.summary.totalCollected, 0);
  assert.equal(ledger2.summary.unpaidCount, 2);

  const expRes = await fetch(`${baseUrl}/api/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tripId,
      title: 'Pooja Garland & Camphor',
      titleTa: 'பூஜை மாலை & கற்பூரம்',
      category: 'Pooja & Offerings',
      amount: 700,
      paidBy: 'Kondal Gurusamy',
    }),
  });
  assert.equal(expRes.status, 201);
});
