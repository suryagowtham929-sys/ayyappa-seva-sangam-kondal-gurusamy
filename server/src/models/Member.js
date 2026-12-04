import mongoose from 'mongoose';
import { normalizePayerKey } from './Payment.js';

const memberSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: [true, 'Trip ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Person name is required'],
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    nameTa: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Tamil name cannot exceed 100 characters'],
    },
    memberKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    allottedAmount: {
      type: Number,
      min: [0, 'Allotted amount cannot be negative'],
      default: 0,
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

memberSchema.index({ tripId: 1, memberKey: 1 }, { unique: true });

memberSchema.pre('validate', function syncMemberKey(next) {
  if (this.name) {
    this.name = this.name.trim().replace(/\s+/g, ' ');
    this.memberKey = normalizePayerKey(this.name);
  }
  if (typeof this.allottedAmount === 'number' && Number.isFinite(this.allottedAmount)) {
    this.allottedAmount = Math.round(this.allottedAmount * 100) / 100;
  }
  next();
});

export const Member = mongoose.model('Member', memberSchema);
