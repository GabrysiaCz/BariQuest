import { Rejection } from '../lib/errors.js';
import { checkGeofence, isValidCoordinate } from '../lib/geo.js';
import { missionPoints } from '../lib/scoring.js';
import { PLAYER_ID, optionalNumber, parseTimestamp, requireInt, requireString } from '../lib/validate.js';
import { getPoi } from './poiService.js';
import { teamExists, toMissionRecord, upsertPlayer } from './playerService.js';
import { listChallenges, refreshTeamChallenges } from './challengeService.js';

const LOCATION_SOURCES = new Set(['gps', 'demo']);

function readPlayer(db, payload) {
  const playerId = requireString(payload.playerId, 'playerId', { max: 64 });
  if (!PLAYER_ID.test(playerId)) throw new Rejection('invalid_payload', 'playerId has an invalid format');
  const rawName = payload.playerName ?? payload.name;
  const name = (typeof rawName === 'string' ? rawName.trim().slice(0, 40) : '') || 'Explorer';
  const teamId = requireString(payload.team, 'team', { max: 32 });
  if (!teamExists(db, teamId)) throw new Rejection('unknown_team', `Unknown team "${teamId}"`);
  return { playerId, name, teamId };
}

// Client clocks may be ahead; timestamps beyond server time + skew are clamped.
function eventTime(value, field, ctx) {
  const ms = parseTimestamp(value, field);
  const nowMs = Date.parse(ctx.now);
  return new Date(Math.min(ms, nowMs + ctx.config.sync.maxClockSkewMs)).toISOString();
}

function readPosition(payload) {
  const raw = payload.position;
  if (raw == null) return null;
  const position = {
    lat: optionalNumber(raw.lat),
    lng: optionalNumber(raw.lng),
    accuracy: optionalNumber(raw.accuracy),
    source: LOCATION_SOURCES.has(raw.source) ? raw.source : null,
  };
  if (!isValidCoordinate(position)) throw new Rejection('invalid_payload', 'position is not a valid coordinate');
  return position;
}

function handleMissionCompleted(ctx, payload) {
  const { db, config, now } = ctx;
  const { playerId, name, teamId } = readPlayer(db, payload);
  const clientId = requireString(payload.clientId, 'clientId', { max: 64 });
  const poiId = requireString(payload.poiId, 'poiId', { max: 64 });

  // Retried batch: the item was stored before but the client never saw the response.
  const sameItem = db.prepare('SELECT * FROM mission_completions WHERE client_id = ?').get(clientId);
  if (sameItem) {
    if (sameItem.player_id !== playerId) throw new Rejection('invalid_payload', 'clientId already used');
    return { status: 'duplicate', record: toMissionRecord(sameItem) };
  }

  const poi = getPoi(db, poiId);
  if (!poi) throw new Rejection('unknown_poi', `Unknown POI "${poiId}"`);

  const total = requireInt(payload.total, 'total', { min: 1, max: 20 });
  if (total !== poi.quiz.length) throw new Rejection('quiz_mismatch', 'Quiz length does not match the server');
  const correct = requireInt(payload.correct, 'correct', { min: 0, max: total });
  const completedAt = eventTime(payload.completedAt, 'completedAt', ctx);

  const position = readPosition(payload);
  let distance = null;
  if (position) {
    const fence = checkGeofence(poi, position, config.geofence);
    distance = Math.round(fence.distance);
    if (!fence.inside) {
      throw new Rejection(
        'outside_geofence',
        `Position is ${distance} m from ${poi.shortName} (allowed ${Math.round(fence.allowed)} m)`,
      );
    }
  } else if (config.geofence.requirePosition) {
    throw new Rejection('missing_position', 'Mission completion must include the player position');
  }

  // Points are always recomputed here; the client value is informational only.
  const points = missionPoints(poi, correct);

  upsertPlayer(db, { id: playerId, name, teamId, updatedAt: completedAt }, now);
  ctx.touchedTeams.add(teamId);

  const row = {
    clientId,
    playerId,
    poiId,
    teamId,
    correct,
    total,
    points,
    completedAt,
    receivedAt: now,
    lat: position?.lat ?? null,
    lng: position?.lng ?? null,
    accuracy: position?.accuracy ?? null,
    distance,
    source: position?.source ?? null,
  };

  // Same player + POI from another device or after a reinstall: the earliest visit wins.
  const existing = db
    .prepare('SELECT * FROM mission_completions WHERE player_id = ? AND poi_id = ?')
    .get(playerId, poiId);

  if (existing) {
    if (completedAt < existing.completed_at) {
      ctx.touchedTeams.add(existing.team_id);
      db.prepare(
        `UPDATE mission_completions SET
           client_id = @clientId, player_id = @playerId, poi_id = @poiId, team_id = @teamId, correct = @correct, total = @total, points = @points,
           completed_at = @completedAt, received_at = @receivedAt, lat = @lat, lng = @lng,
           accuracy_m = @accuracy, distance_m = @distance, location_source = @source
         WHERE id = @id`,
      ).run({ ...row, id: existing.id });
      return { status: 'accepted', replaced: toMissionRecord(existing), record: missionRecord(row) };
    }
    return { status: 'conflict', resolution: 'server', record: toMissionRecord(existing) };
  }

  db.prepare(
    `INSERT INTO mission_completions
       (client_id, player_id, poi_id, team_id, correct, total, points, completed_at, received_at,
        lat, lng, accuracy_m, distance_m, location_source)
     VALUES
       (@clientId, @playerId, @poiId, @teamId, @correct, @total, @points, @completedAt, @receivedAt,
        @lat, @lng, @accuracy, @distance, @source)`,
  ).run(row);

  return { status: 'accepted', record: missionRecord(row) };
}

function missionRecord(row) {
  return {
    clientId: row.clientId,
    poiId: row.poiId,
    correct: row.correct,
    total: row.total,
    pointsEarned: row.points,
    completedAt: row.completedAt,
  };
}

function handleProfileUpdated(ctx, payload) {
  const { playerId, name, teamId } = readPlayer(ctx.db, payload);
  const updatedAt = eventTime(payload.updatedAt, 'updatedAt', ctx);
  const player = upsertPlayer(ctx.db, { id: playerId, name, teamId, updatedAt }, ctx.now);
  return { status: 'accepted', profile: { name: player.name, team: player.team_id } };
}

const HANDLERS = {
  MISSION_COMPLETED: handleMissionCompleted,
  PROFILE_UPDATED: handleProfileUpdated,
};

export function processSyncBatch(db, items, config, now = new Date().toISOString()) {
  const ctx = { db, config, now, touchedTeams: new Set() };
  const counts = { accepted: 0, duplicate: 0, conflict: 0, rejected: 0, ignored: 0 };
  let playerId = null;

  const run = db.transaction(() => {
    const results = items.map((item) => {
      const queueId = item?.queueId ?? null;
      const handler = HANDLERS[item?.type];
      if (!handler) {
        counts.ignored += 1;
        return { queueId, status: 'ignored' };
      }
      const payload = item.payload ?? {};
      if (typeof payload.playerId === 'string') playerId ??= payload.playerId;

      try {
        // Nested transaction = savepoint, so a failing item rolls back only its own writes.
        const result = db.transaction(() => handler(ctx, payload))();
        counts[result.status] += 1;
        return { queueId, ...result };
      } catch (error) {
        if (!(error instanceof Rejection)) throw error;
        counts.rejected += 1;
        return { queueId, status: 'rejected', reason: error.reason, message: error.message };
      }
    });

    const titles = new Map(listChallenges(db).map((c) => [c.id, c]));
    const unlocked = [];
    for (const teamId of ctx.touchedTeams) {
      refreshTeamChallenges(db, teamId).forEach((challengeId) => {
        const { title, bonusPoints } = titles.get(challengeId);
        unlocked.push({ teamId, challengeId, title, bonusPoints });
      });
    }

    db.prepare(
      `INSERT INTO sync_log (player_id, received_at, items, accepted, duplicates, conflicts, rejected)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(playerId, now, items.length, counts.accepted, counts.duplicate, counts.conflict, counts.rejected);

    return { results, unlocked };
  });

  const { results, unlocked } = run();
  return { ok: true, serverTime: now, results, unlockedChallenges: unlocked };
}
