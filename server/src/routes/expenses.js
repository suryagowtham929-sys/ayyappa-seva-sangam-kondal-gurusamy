import express from 'express';
import { EXPENSE_CATEGORIES, EXPENSE_PAYMENT_MODES, Expense } from '../models/Expense.js';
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

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.tripId) {
      assertValidObjectId(req.query.tripId, 'trip ID');
      filter.tripId = req.query.tripId;
    }

    if (req.query.category && EXPENSE_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    if (req.query.search) {
      const term = String(req.query.search).trim();
      if (term) {
        const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ title: regex }, { paidBy: regex }, { notes: regex }];
      }
    }

    const expenses = await Expense.find(filter).sort({ spentAt: -1, createdAt: -1 }).lean();
    res.json({ expenses });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.body.tripId, 'trip ID');
    const tripExists = await Trip.exists({ _id: req.body.tripId });
    if (!tripExists) {
      throw new HttpError(404, 'Trip not found');
    }

    const title = requireNonEmptyString(req.body.title, 'Expense description');
    const amount = parsePositiveAmount(req.body.amount, 'Expense amount');
    const category = EXPENSE_CATEGORIES.includes(req.body.category)
      ? req.body.category
      : 'Food & Annadanam';
    const paidBy = cleanOptionalString(req.body.paidBy, 'Sangam Fund') || 'Sangam Fund';
    const paymentMode = EXPENSE_PAYMENT_MODES.includes(req.body.paymentMode)
      ? req.body.paymentMode
      : 'Cash';
    const spentAt = parseDateOrDefault(req.body.spentAt, new Date());
    const notes = cleanOptionalString(req.body.notes, '');

    const expense = await Expense.create({
      tripId: req.body.tripId,
      title,
      titleTa: cleanOptionalString(req.body.titleTa, ''),
      category,
      amount,
      paidBy,
      paymentMode,
      spentAt,
      notes,
    });

    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'expense ID');
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      throw new HttpError(404, 'Expense entry not found');
    }

    if (req.body.title !== undefined) {
      expense.title = requireNonEmptyString(req.body.title, 'Expense description');
    }
    if (req.body.titleTa !== undefined) {
      expense.titleTa = cleanOptionalString(req.body.titleTa, '');
    }
    if (req.body.amount !== undefined) {
      expense.amount = parsePositiveAmount(req.body.amount, 'Expense amount');
    }
    if (req.body.category !== undefined) {
      if (!EXPENSE_CATEGORIES.includes(req.body.category)) {
        throw new HttpError(400, 'Invalid expense category');
      }
      expense.category = req.body.category;
    }
    if (req.body.paidBy !== undefined) {
      expense.paidBy = cleanOptionalString(req.body.paidBy, 'Sangam Fund') || 'Sangam Fund';
    }
    if (req.body.paymentMode !== undefined) {
      if (!EXPENSE_PAYMENT_MODES.includes(req.body.paymentMode)) {
        throw new HttpError(400, 'Invalid payment mode');
      }
      expense.paymentMode = req.body.paymentMode;
    }
    if (req.body.spentAt !== undefined) {
      expense.spentAt = parseDateOrDefault(req.body.spentAt, expense.spentAt);
    }
    if (req.body.notes !== undefined) {
      expense.notes = cleanOptionalString(req.body.notes, '');
    }

    await expense.save();
    res.json({ expense });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'expense ID');
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new HttpError(404, 'Expense entry not found');
    }
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
