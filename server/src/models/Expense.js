import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'Travel & Bus',
  'Food & Annadanam',
  'Pooja & Offerings',
  'Accommodation',
  'Fuel & Toll',
  'Irumudi & Kit',
  'Medical & Misc',
];

export const EXPENSE_PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

const expenseSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: [true, 'Trip ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true,
      maxlength: [100, 'Description cannot exceed 100 characters'],
    },
    titleTa: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Tamil description cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Food & Annadanam',
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    paidBy: {
      type: String,
      trim: true,
      default: 'Sangam Fund',
      maxlength: [80, 'Paid by cannot exceed 80 characters'],
    },
    paymentMode: {
      type: String,
      enum: EXPENSE_PAYMENT_MODES,
      default: 'Cash',
    },
    spentAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Notes cannot exceed 300 characters'],
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.pre('validate', function roundAmount(next) {
  if (typeof this.amount === 'number' && Number.isFinite(this.amount)) {
    this.amount = Math.round(this.amount * 100) / 100;
  }
  if (!this.paidBy || !this.paidBy.trim()) {
    this.paidBy = 'Sangam Fund';
  }
  next();
});

export const Expense = mongoose.model('Expense', expenseSchema);
