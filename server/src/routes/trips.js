import express from 'express';
import { Trip } from '../models/Trip.js';
import { Member } from '../models/Member.js';
import { Payment } from '../models/Payment.js';
import { Expense } from '../models/Expense.js';
import { buildTripLedger } from '../utils/ledger.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  HttpError,
  assertValidObjectId,
  cleanOptionalString,
  parseDateOrDefault,
  parseNonNegativeAmount,
  requireNonEmptyString,
} from '../utils/validation.js';

const router = express.Router();

export async function ensureDefaultTrip() {
  const count = await Trip.countDocuments();
  if (count === 0) {
    const created = await Trip.create({
      name: 'Sabarimala Temple Trip 2026',
      location: 'Sabarimala',
      targetPerPerson: 0,
      notes: 'Primary trip ledger for AYYAPPA SEVA SANGAM KONDAL GURUSAMY',
      isActive: true,
    });
    return created;
  }

  const active = await Trip.findOne({ isActive: true });
  if (!active) {
    const latest = await Trip.findOne().sort({ createdAt: -1 });
    if (latest) {
      latest.isActive = true;
      await latest.save();
      return latest;
    }
  }
  return active;
}

router.get('/', async (_req, res, next) => {
  try {
    await ensureDefaultTrip();
    const trips = await Trip.find().sort({ isActive: -1, startDate: -1, createdAt: -1 }).lean();
    res.json({ trips });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const name = requireNonEmptyString(req.body.name, 'Trip name');
    const location = cleanOptionalString(req.body.location, 'Sabarimala') || 'Sabarimala';
    const targetPerPerson = parseNonNegativeAmount(req.body.targetPerPerson, 'Target per person');
    const startDate = parseDateOrDefault(req.body.startDate, new Date());
    const notes = cleanOptionalString(req.body.notes, '');
    const isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : true;

    if (isActive) {
      await Trip.updateMany({ isActive: true }, { $set: { isActive: false } });
    }

    const trip = await Trip.create({
      name,
      location,
      startDate,
      targetPerPerson,
      notes,
      isActive,
    });

    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'trip ID');
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    if (req.body.name !== undefined) {
      trip.name = requireNonEmptyString(req.body.name, 'Trip name');
    }
    if (req.body.location !== undefined) {
      trip.location = cleanOptionalString(req.body.location, 'Sabarimala') || 'Sabarimala';
    }
    if (req.body.targetPerPerson !== undefined) {
      trip.targetPerPerson = parseNonNegativeAmount(req.body.targetPerPerson, 'Target per person');
    }
    if (req.body.startDate !== undefined) {
      trip.startDate = parseDateOrDefault(req.body.startDate, trip.startDate);
    }
    if (req.body.notes !== undefined) {
      trip.notes = cleanOptionalString(req.body.notes, '');
    }
    if (req.body.isActive === true) {
      await Trip.updateMany({ _id: { $ne: trip._id }, isActive: true }, { $set: { isActive: false } });
      trip.isActive = true;
    }

    await trip.save();

    if (req.body.applyTargetToMembers === true && req.body.targetPerPerson !== undefined) {
      await Member.updateMany(
        { tripId: trip._id },
        { $set: { allottedAmount: trip.targetPerPerson } }
      );
    }

    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'trip ID');
    const totalTrips = await Trip.countDocuments();
    if (totalTrips <= 1) {
      throw new HttpError(400, 'Cannot delete the only trip. Create another trip first.');
    }

    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    const wasActive = trip.isActive;
    await Promise.all([
      Member.deleteMany({ tripId: trip._id }),
      Payment.deleteMany({ tripId: trip._id }),
      Expense.deleteMany({ tripId: trip._id }),
      Trip.deleteOne({ _id: trip._id }),
    ]);

    if (wasActive) {
      const nextTrip = await Trip.findOne().sort({ createdAt: -1 });
      if (nextTrip) {
        nextTrip.isActive = true;
        await nextTrip.save();
      }
    }

    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/ledger', async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'trip ID');
    const trip = await Trip.findById(req.params.id).lean();
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }

    const [members, payments, expenses] = await Promise.all([
      Member.find({ tripId: trip._id }).sort({ createdAt: 1 }).lean(),
      Payment.find({ tripId: trip._id }).sort({ paidAt: -1, createdAt: -1 }).lean(),
      Expense.find({ tripId: trip._id }).sort({ spentAt: -1, createdAt: -1 }).lean(),
    ]);

    const ledger = buildTripLedger(trip, payments, expenses, members);
    res.json(ledger);
  } catch (err) {
    next(err);
  }
});

export default router;
