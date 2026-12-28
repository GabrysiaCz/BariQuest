import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { processSyncBatch } from '../src/services/syncService.js';
import { getLeaderboard } from '../src/services/leaderboardService.js';
import { MERCANTILE, config, createTestDb, missionItem } from './helpers.js';

let db;
const sync = (items, now = '2026-11-20T12:00:00.000Z') => processSyncBatch(db, items, config, now);
const countMissions = () => db.prepare('SELECT COUNT(*) AS n FROM mission_completions').get().n;

beforeEach(() => {
  db = createTestDb();
});

describe('POST /api/sync: missions', () => {
  test('accepts a new mission and registers the player', () => {
    const item = missionItem();
    const res = sync([item]);
    assert.equal(res.ok, true);
    assert.equal(res.results[0].status, 'accepted');
    assert.equal(res.results[0].queueId, item.queueId);
    assert.equal(countMissions(), 1);

    const player = db.prepare('SELECT * FROM players WHERE id = ?').get('player-0001');
    assert.equal(player.team_id, 'svevi');
  });

  test('retrying the same item is idempotent', () => {
    const item = missionItem();
    sync([item]);
    const res = sync([item]);
    assert.equal(res.results[0].status, 'duplicate');
    assert.equal(countMissions(), 1);
  });

  test('points are recomputed on the server', () => {
    const res = sync([missionItem({ correct: 1, pointsEarned: 9999 })]);
    // 150 + 1 * 25, no perfect bonus
    assert.equal(res.results[0].record.pointsEarned, 175);
  });

  test('second device, later visit: server keeps the earlier one', () => {
    sync([missionItem({ completedAt: '2026-11-20T10:00:00.000Z', correct: 3 })]);
    const res = sync([missionItem({ completedAt: '2026-11-20T11:00:00.000Z', correct: 1 })]);
    assert.equal(res.results[0].status, 'conflict');
    assert.equal(res.results[0].record.correct, 3);
    assert.equal(countMissions(), 1);
  });

  test('second device, earlier visit: client record replaces the server one', () => {
    sync([missionItem({ completedAt: '2026-11-20T11:00:00.000Z', correct: 3 })]);
    const res = sync([missionItem({ completedAt: '2026-11-20T09:30:00.000Z', correct: 2 })]);
    assert.equal(res.results[0].status, 'accepted');
    assert.equal(res.results[0].replaced.correct, 3);
    const row = db.prepare('SELECT correct, completed_at FROM mission_completions').get();
    assert.equal(row.correct, 2);
    assert.equal(row.completed_at, '2026-11-20T09:30:00.000Z');
  });

  test('rejects a completion outside the geofence', () => {
    const res = sync([missionItem({ position: { lat: 41.1225, lng: 16.8735, accuracy: 8, source: 'gps' } })]);
    assert.equal(res.results[0].status, 'rejected');
    assert.equal(res.results[0].reason, 'outside_geofence');
    assert.equal(countMissions(), 0);
  });

  test('a rejected item does not block the rest of the batch', () => {
    const res = sync([
      missionItem({ poiId: 'does-not-exist' }),
      missionItem({ correct: 4 }),
      missionItem({ team: 'templari' }),
      missionItem(),
    ]);
    assert.deepEqual(
      res.results.map((r) => r.reason ?? r.status),
      ['unknown_poi', 'invalid_payload', 'unknown_team', 'accepted'],
    );
    assert.equal(countMissions(), 1);
  });

  test('future timestamps are clamped to server time + skew', () => {
    const now = '2026-11-20T12:00:00.000Z';
    const res = sync([missionItem({ completedAt: '2030-01-01T00:00:00.000Z' })], now);
    assert.equal(res.results[0].record.completedAt, '2026-11-20T12:05:00.000Z');
  });

  test('unknown item types are ignored', () => {
    const res = sync([{ queueId: 1, type: 'SOMETHING_ELSE', payload: {} }]);
    assert.equal(res.results[0].status, 'ignored');
  });
});

describe('POST /api/sync: profile', () => {
  const profile = (name, team, updatedAt) => ({
    queueId: 1,
    type: 'PROFILE_UPDATED',
    payload: { playerId: 'player-0001', name, team, updatedAt },
  });

  test('last writer wins on updatedAt', () => {
    sync([profile('Ania', 'svevi', '2026-11-20T10:00:00.000Z')]);
    sync([profile('Ania K.', 'normanni', '2026-11-20T11:00:00.000Z')]);
    sync([profile('Old name', 'bizantini', '2026-11-20T09:00:00.000Z')]);
    const player = db.prepare('SELECT name, team_id FROM players').get();
    assert.deepEqual({ ...player }, { name: 'Ania K.', team_id: 'normanni' });
  });
});

describe('team challenges', () => {
  test('three members at Piazza Mercantile within an hour unlock "Meet at the Column"', () => {
    const at = (min) => new Date(Date.parse('2026-11-20T18:00:00.000Z') + min * 60_000).toISOString();
    const visit = (playerId, minutes) =>
      missionItem({
        playerId,
        poiId: 'piazza-mercantile',
        completedAt: at(minutes),
        position: { ...MERCANTILE, accuracy: 12, source: 'gps' },
      });

    const now = '2026-11-21T08:00:00.000Z';
    let res = sync([visit('player-aaaa', 0), visit('player-bbbb', 20)], now);
    assert.deepEqual(res.unlockedChallenges, []);

    res = sync([visit('player-cccc', 95)], now);
    assert.deepEqual(res.unlockedChallenges, [], 'third visit is outside the window of the first');

    res = sync([visit('player-dddd', 45)], now);
    assert.deepEqual(res.unlockedChallenges, [
      { teamId: 'svevi', challengeId: 'meet-at-the-column', title: 'Meet at the Column', bonusPoints: 100 },
    ]);

    const board = getLeaderboard(db, { teamId: 'svevi' });
    const svevi = board.rows.find((r) => r.teamId === 'svevi');
    assert.equal(svevi.bonusPoints, 100);
    assert.equal(svevi.rank, 1);
    const challenge = board.challenges.find((c) => c.id === 'meet-at-the-column');
    assert.equal(challenge.completedAt, at(45));
  });
});

describe('GET /api/leaderboard', () => {
  test('returns the four teams with the player summary', () => {
    sync([missionItem(), missionItem({ poiId: 'piazza-mercantile', position: { ...MERCANTILE, accuracy: 5 } })]);
    const board = getLeaderboard(db, { playerId: 'player-0001', teamId: 'svevi' });
    assert.equal(board.rows.length, 4);
    assert.deepEqual(
      board.rows.map((r) => r.rank),
      [1, 2, 3, 4],
    );
    assert.equal(board.rows[0].teamId, 'svevi');
    assert.equal(board.rows[0].isPlayerTeam, true);
    assert.equal(board.player.syncedMissions, 2);
    assert.equal(board.player.syncedPoints, 250 + 200);
  });
});
