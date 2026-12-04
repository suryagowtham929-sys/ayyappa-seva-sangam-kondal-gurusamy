import mongoose from 'mongoose';

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

export function normalizePayerKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

const paymentSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: [true, 'Trip ID is required'],
      index: true,
    },
    payerName: {
      type: String,
      required: [true, 'Payer name is required'],
      trim: true,
      maxlength: [80, 'Payer name cannot exceed 80 characters'],
    },
    payerKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    paymentMode: {
      type: String,
      enum: PAYMENT_MODES,
      default: 'Cash',
    },
    paidAt: {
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

paymentSchema.pre('validate', function syncPayerKey(next) {
  if (this.payerName) {
    this.payerName = this.payerName.trim().replace(/\s+/g, ' ');
    this.payerKey = normalizePayerKey(this.payerName);
  }
  if (typeof this.amount === 'number' && Number.isFinite(this.amount)) {
    this.amount = Math.round(this.amount * 100) / 100;
  }
  next();
});

export const Payment = mongoose.model('Payment', paymentSchema);
