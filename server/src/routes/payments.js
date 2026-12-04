import express from 'express';
import { Payment, PAYMENT_MODES, normalizePayerKey } from '../models/Payment.js';
import { Member } from '../models/Member.js';
import { Trip } from '../models/Trip.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  HttpError,
  assertValidObjectId,
  cleanOptionalString,
  parseDateOrDefault,
  parsePositiveAmount,
  requireNonEmptyString,
} from '../utils/validation.js';

const router = express.Router();

async function ensureMemberExists(trip, payerName, phone) {
  const memberKey = normalizePayerKey(payerName);
  const existing = await Member.findOne({ tripId: trip._id, memberKey });
  if (existing) {
    if (phone && !existing.phone) {
      existing.phone = phone;
      await existing.save();
    }
    return existing;
  }

  return Member.create({
    tripId: trip._id,
    name: payerName,
    phone: phone || '',
    allottedAmount: trip.targetPerPerson || 0,
  });
}

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.tripId) {
      assertValidObjectId(req.query.tripId, 'trip ID');
      filter.tripId = req.query.tripId;
    }

    if (req.query.search) {
      const term = String(req.query.search).trim();
      if (term) {
        const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ payerName: regex }, { phone: regex }, { notes: regex }];
      }
    }

    const payments = await Payment.find(filter).sort({ paidAt: -1, createdAt: -1 }).lean();
    res.json({ payments });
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

    const payerName = requireNonEmptyString(req.body.payerName, 'Payer name');
    const amount = parsePositiveAmount(req.body.amount, 'Payment amount');
    const phone = cleanOptionalString(req.body.phone, '');
    const notes = cleanOptionalString(req.body.notes, '');
    const paidAt = parseDateOrDefault(req.body.paidAt, new Date());
    const paymentMode = PAYMENT_MODES.includes(req.body.paymentMode) ? req.body.paymentMode : 'Cash';

    await ensureMemberExists(trip, payerName, phone);

    const payment = await Payment.create({
      tripId: req.body.tripId,
      payerName,
      phone,
      amount,
      paymentMode,
      paidAt,
      notes,
    });

    res.status(201).json({ payment });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'payment ID');
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      throw new HttpError(404, 'Payment entry not found');
    }

    if (req.body.payerName !== undefined) {
      payment.payerName = requireNonEmptyString(req.body.payerName, 'Payer name');
    }
    if (req.body.amount !== undefined) {
      payment.amount = parsePositiveAmount(req.body.amount, 'Payment amount');
    }
    if (req.body.phone !== undefined) {
      payment.phone = cleanOptionalString(req.body.phone, '');
    }
    if (req.body.notes !== undefined) {
      payment.notes = cleanOptionalString(req.body.notes, '');
    }
    if (req.body.paidAt !== undefined) {
      payment.paidAt = parseDateOrDefault(req.body.paidAt, payment.paidAt);
    }
    if (req.body.paymentMode !== undefined) {
      if (!PAYMENT_MODES.includes(req.body.paymentMode)) {
        throw new HttpError(400, 'Invalid payment mode');
      }
      payment.paymentMode = req.body.paymentMode;
    }

    await payment.save();
    const trip = await Trip.findById(payment.tripId).lean();
    if (trip) {
      await ensureMemberExists(trip, payment.payerName, payment.phone);
    }

    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'payment ID');
    const deleted = await Payment.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new HttpError(404, 'Payment entry not found');
    }
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
