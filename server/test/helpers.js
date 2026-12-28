import { config as baseConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { seedReference } from '../src/db/seed.js';

export const config = {
  ...baseConfig,
  logRequests: false,
  allowReset: true,
  geofence: { toleranceM: 30, maxAccuracyM: 75, requirePosition: false },
};

export function createTestDb() {
  const db = openDatabase(':memory:');
  seedReference(db);
  return db;
}

export const SAN_NICOLA = { lat: 41.13037, lng: 16.86995 };
export const MERCANTILE = { lat: 41.1288, lng: 16.87183 };

let seq = 0;

export function missionItem(overrides = {}) {
  seq += 1;
  const { position = { ...SAN_NICOLA, accuracy: 10, source: 'gps' }, ...rest } = overrides;
  return {
    queueId: seq,
    type: 'MISSION_COMPLETED',
    payload: {
      clientId: `client-${seq}`,
      playerId: 'player-0001',
      playerName: 'Ania',
      team: 'svevi',
      poiId: 'basilica-san-nicola',
      badgeId: 'badge-pilgrim',
      correct: 3,
      total: 3,
      pointsEarned: 250,
      completedAt: '2026-11-20T10:00:00.000Z',
      position,
      ...rest,
    },
  };
}
