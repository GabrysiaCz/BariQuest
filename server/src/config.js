import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function bool(value, fallback) {
  if (value == null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function int(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

const env = process.env.NODE_ENV ?? 'development';

export const config = {
  env,
  port: int(process.env.PORT, 3000),
  dbPath: process.env.DB_PATH ?? path.join(rootDir, 'data', 'bariquest.db'),
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  seedDemo: bool(process.env.SEED_DEMO, env !== 'production'),
  allowReset: bool(process.env.ALLOW_RESET, env !== 'production'),
  logRequests: bool(process.env.LOG_REQUESTS, env !== 'test'),
  geofence: {
    // Extra metres on top of the POI radius, plus the reported GPS accuracy (capped).
    toleranceM: int(process.env.GEOFENCE_TOLERANCE_M, 30),
    maxAccuracyM: int(process.env.GEOFENCE_MAX_ACCURACY_M, 75),
    requirePosition: bool(process.env.GEOFENCE_REQUIRE_POSITION, false),
  },
  sync: {
    maxBatchSize: int(process.env.SYNC_MAX_BATCH, 100),
    maxClockSkewMs: 5 * 60 * 1000,
  },
};
