import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkGeofence, haversineDistance, isValidCoordinate } from '../src/lib/geo.js';

const basilica = { lat: 41.13037, lng: 16.86995, radius: 100 };
const fence = { toleranceM: 30, maxAccuracyM: 75 };

test('haversine: basilica to castle is roughly 460 m', () => {
  const castle = { lat: 41.12808, lng: 16.86584 };
  const d = haversineDistance(basilica, castle);
  assert.ok(d > 420 && d < 500, `got ${d}`);
});

test('haversine: same point is 0', () => {
  assert.equal(haversineDistance(basilica, basilica), 0);
});

test('geofence: point 25 m south is inside', () => {
  const p = { lat: basilica.lat - 25 / 111_320, lng: basilica.lng, accuracy: 10 };
  assert.equal(checkGeofence(basilica, p, fence).inside, true);
});

test('geofence: accuracy extends the fence only up to the cap', () => {
  const p = { lat: basilica.lat - 180 / 111_320, lng: basilica.lng };
  assert.equal(checkGeofence(basilica, { ...p, accuracy: 10 }, fence).inside, false);
  assert.equal(checkGeofence(basilica, { ...p, accuracy: 60 }, fence).inside, true);
  assert.equal(checkGeofence(basilica, { ...p, accuracy: 5000 }, fence).allowed, 100 + 30 + 75);
});

test('isValidCoordinate', () => {
  assert.equal(isValidCoordinate({ lat: 41.1, lng: 16.8 }), true);
  assert.equal(isValidCoordinate({ lat: 91, lng: 16.8 }), false);
  assert.equal(isValidCoordinate({ lat: null, lng: 16.8 }), false);
  assert.equal(isValidCoordinate(null), false);
});
