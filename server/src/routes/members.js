import express from 'express';
import { Member } from '../models/Member.js';
import { Payment, PAYMENT_MODES, normalizePayerKey } from '../models/Payment.js';
import { Trip } from '../models/Trip.js';
import { roundMoney } from '../utils/ledger.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  HttpError,
  assertValidObjectId,
  cleanOptionalString,
  parseNonNegativeAmount,
  parsePositiveAmount,
  requireNonEmptyString,
} from '../utils/validation.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.tripId) {
      assertValidObjectId(req.query.tripId, 'trip ID');
      filter.tripId = req.query.tripId;
    }
    const members = await Member.find(filter).sort({ createdAt: 1 }).lean();
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.body.tripId, 'trip ID');
    const trip = await Trip.findById(req.body.tripId).lean();
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    const name = requireNonEmptyString(req.body.name, 'Person name');
    const memberKey = normalizePayerKey(name);
    const existing = await Member.findOne({ tripId: req.body.tripId, memberKey });
    if (existing) {
      throw new HttpError(400, `"${name}" is already in this list`);
    }

    const allottedAmount =
      req.body.allottedAmount !== undefined && req.body.allottedAmount !== ''
        ? parseNonNegativeAmount(req.body.allottedAmount, 'Allotted amount')
        : roundMoney(trip.targetPerPerson || 0);

    const member = await Member.create({
      tripId: req.body.tripId,
      name,
      nameTa: cleanOptionalString(req.body.nameTa, ''),
      phone: cleanOptionalString(req.body.phone, ''),
      allottedAmount,
      notes: cleanOptionalString(req.body.notes, ''),
    });

    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

router.post('/bulk', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.body.tripId, 'trip ID');
    const trip = await Trip.findById(req.body.tripId).lean();
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    const rawEntries = Array.isArray(req.body.entries) ? req.body.entries : [];
    if (rawEntries.length === 0) {
      throw new HttpError(400, 'Please enter at least one person name');
    }

    const defaultAllotted =
      req.body.allottedAmount !== undefined && req.body.allottedAmount !== ''
        ? parseNonNegativeAmount(req.body.allottedAmount, 'Allotted amount')
        : roundMoney(trip.targetPerPerson || 0);

    const existingMembers = await Member.find({ tripId: req.body.tripId }).lean();
    const seenKeys = new Set(existingMembers.map((m) => m.memberKey));

    const docsToCreate = [];
    for (const entry of rawEntries) {
      const rawName = typeof entry === 'string' ? entry : entry?.name;
      const cleaned = String(rawName ?? '').trim().replace(/\s+/g, ' ');
      if (!cleaned) continue;
      const key = normalizePayerKey(cleaned);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const entryAmount =
        typeof entry === 'object' && entry?.allottedAmount !== undefined && entry.allottedAmount !== ''
          ? parseNonNegativeAmount(entry.allottedAmount, 'Allotted amount')
          : defaultAllotted;

      docsToCreate.push({
        tripId: req.body.tripId,
        name: cleaned,
        nameTa: typeof entry === 'object' ? cleanOptionalString(entry.nameTa, '') : '',
        memberKey: key,
        phone: typeof entry === 'object' ? cleanOptionalString(entry.phone, '') : '',
        allottedAmount: entryAmount,
        notes: typeof entry === 'object' ? cleanOptionalString(entry.notes, '') : '',
      });
    }

    if (docsToCreate.length === 0) {
      throw new HttpError(400, 'All entered names are empty or already exist');
    }

    const created = await Member.insertMany(docsToCreate);
    res.status(201).json({ members: created, addedCount: created.length });
  } catch (err) {
    next(err);
  }
});

router.post('/apply-fixed', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.body.tripId, 'trip ID');
    const trip = await Trip.findById(req.body.tripId);
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    const fixedAmount = parseNonNegativeAmount(req.body.allottedAmount, 'Fixed amount');
    trip.targetPerPerson = fixedAmount;
    await trip.save();

    if (req.body.applyToExisting !== false) {
      await Member.updateMany(
        { tripId: trip._id },
        { $set: { allottedAmount: fixedAmount } }
      );

      const [existingMembers, payments] = await Promise.all([
        Member.find({ tripId: trip._id }).lean(),
        Payment.find({ tripId: trip._id }).lean(),
      ]);
      const existingKeys = new Set(existingMembers.map((m) => m.memberKey));
      const missingDocs = [];
      for (const p of payments) {
        const key = p.payerKey || normalizePayerKey(p.payerName);
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          missingDocs.push({
            tripId: trip._id,
            name: p.payerName,
            memberKey: key,
            phone: p.phone || '',
            allottedAmount: fixedAmount,
          });
        }
      }
      if (missingDocs.length > 0) {
        await Member.insertMany(missingDocs);
      }
    }

    res.json({ trip, fixedAmount });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'member ID');
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw new HttpError(404, 'Member not found');
    }

    const previousKey = member.memberKey;
    if (req.body.name !== undefined) {
      const nextName = requireNonEmptyString(req.body.name, 'Person name');
      const nextKey = normalizePayerKey(nextName);
      if (nextKey !== previousKey) {
        const duplicate = await Member.findOne({
          tripId: member.tripId,
          memberKey: nextKey,
          _id: { $ne: member._id },
        });
        if (duplicate) {
          throw new HttpError(400, `"${nextName}" already exists`);
        }
      }
      member.name = nextName;
    }

    if (req.body.nameTa !== undefined) {
      member.nameTa = cleanOptionalString(req.body.nameTa, '');
    }
    if (req.body.phone !== undefined) {
      member.phone = cleanOptionalString(req.body.phone, '');
    }
    if (req.body.allottedAmount !== undefined) {
      member.allottedAmount = parseNonNegativeAmount(req.body.allottedAmount, 'Allotted amount');
    }
    if (req.body.notes !== undefined) {
      member.notes = cleanOptionalString(req.body.notes, '');
    }

    await member.save();

    if (member.memberKey !== previousKey || req.body.name !== undefined) {
      await Payment.updateMany(
        { tripId: member.tripId, payerKey: previousKey },
        { $set: { payerName: member.name, payerKey: member.memberKey } }
      );
    }

    res.json({ member });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/mark-paid', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'member ID');
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw new HttpError(404, 'Member not found');
    }

    const existingPayments = await Payment.find({
      tripId: member.tripId,
      payerKey: member.memberKey,
    }).lean();

    const paidSoFar = roundMoney(
      existingPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    );

    const remaining = roundMoney(Math.max(0, (member.allottedAmount || 0) - paidSoFar));
    const amountToPay =
      req.body.amount !== undefined && req.body.amount !== ''
        ? parsePositiveAmount(req.body.amount, 'Payment amount')
        : remaining;

    if (amountToPay <= 0) {
      throw new HttpError(
        400,
        member.allottedAmount > 0
          ? `${member.name} has already paid the allotted amount`
          : 'Please enter a payment amount'
      );
    }

    const paymentMode = PAYMENT_MODES.includes(req.body.paymentMode) ? req.body.paymentMode : 'Cash';
    const payment = await Payment.create({
      tripId: member.tripId,
      payerName: member.name,
      phone: member.phone || '',
      amount: amountToPay,
      paymentMode,
      paidAt: new Date(),
      notes: cleanOptionalString(req.body.notes, ''),
    });

    res.status(201).json({ payment });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/mark-unpaid', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'member ID');
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw new HttpError(404, 'Member not found');
    }

    const result = await Payment.deleteMany({
      tripId: member.tripId,
      payerKey: member.memberKey,
    });

    res.json({ deletedPaymentsCount: result.deletedCount || 0 });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'member ID');
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw new HttpError(404, 'Member not found');
    }

    await Promise.all([
      Payment.deleteMany({ tripId: member.tripId, payerKey: member.memberKey }),
      Member.deleteOne({ _id: member._id }),
    ]);

    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
