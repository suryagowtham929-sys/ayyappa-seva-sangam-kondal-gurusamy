import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Trip name is required'],
      trim: true,
      maxlength: [100, 'Trip name cannot exceed 100 characters'],
    },
    location: {
      type: String,
      trim: true,
      default: 'Sabarimala',
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    targetPerPerson: {
      type: Number,
      min: [0, 'Target amount cannot be negative'],
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Notes cannot exceed 400 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Trip = mongoose.model('Trip', tripSchema);
