import { Rejection } from './errors.js';

export function requireString(value, field, { max = 200, min = 1 } = {}) {
  if (typeof value !== 'string') throw new Rejection('invalid_payload', `${field} must be a string`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new Rejection('invalid_payload', `${field} must be ${min}-${max} characters`);
  }
  return trimmed;
}

export function requireInt(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Rejection('invalid_payload', `${field} must be an integer between ${min} and ${max}`);
  }
  return value;
}

export function parseTimestamp(value, field) {
  const ms = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  if (Number.isNaN(ms)) throw new Rejection('invalid_timestamp', `${field} is not a valid ISO date`);
  return ms;
}

export function optionalNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export const PLAYER_ID = /^[A-Za-z0-9_-]{6,64}$/;
