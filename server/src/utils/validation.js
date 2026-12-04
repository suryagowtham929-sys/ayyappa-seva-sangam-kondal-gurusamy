import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function assertValidObjectId(id, label = 'ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `Invalid ${label}`);
  }
}

export function requireNonEmptyString(value, fieldLabel) {
  const cleaned = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    throw new HttpError(400, `${fieldLabel} is required`);
  }
  return cleaned;
}

export function cleanOptionalString(value, fallback = '') {
  if (value === undefined || value === null) return fallback;
  return String(value).trim();
}

export function parsePositiveAmount(value, fieldLabel = 'Amount') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, `${fieldLabel} must be a positive number`);
  }
  return Math.round(num * 100) / 100;
}

export function parseNonNegativeAmount(value, fieldLabel = 'Amount') {
  if (value === undefined || value === null || value === '') return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new HttpError(400, `${fieldLabel} cannot be negative`);
  }
  return Math.round(num * 100) / 100;
}

export function parseDateOrDefault(value, fallback = new Date()) {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, 'Invalid date provided');
  }
  return parsed;
}
