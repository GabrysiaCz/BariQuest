import { HttpError } from '../lib/errors.js';

export function teamExists(db, teamId) {
  return Boolean(db.prepare('SELECT 1 FROM teams WHERE id = ?').get(teamId));
}

export function getPlayerRow(db, id) {
  return db.prepare('SELECT * FROM players WHERE id = ?').get(id);
}

// Name/team are last-writer-wins on updatedAt, so an old queued item cannot overwrite a newer profile.
export function upsertPlayer(db, { id, name, teamId, updatedAt }, now) {
  const existing = getPlayerRow(db, id);
  if (!existing) {
    db.prepare(
      `INSERT INTO players (id, name, team_id, created_at, updated_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, name, teamId, updatedAt, updatedAt, now);
    return getPlayerRow(db, id);
  }

  if (updatedAt > existing.updated_at) {
    db.prepare('UPDATE players SET name = ?, team_id = ?, updated_at = ?, last_seen_at = ? WHERE id = ?').run(
      name,
      teamId,
      updatedAt,
      now,
      id,
    );
  } else {
    db.prepare('UPDATE players SET last_seen_at = ? WHERE id = ?').run(now, id);
  }
  return getPlayerRow(db, id);
}

export function getPlayerSummary(db, id) {
  const player = getPlayerRow(db, id);
  if (!player) throw new HttpError(404, 'Player not found');

  const missions = db
    .prepare(
      `SELECT client_id, poi_id, correct, total, points, completed_at
       FROM mission_completions WHERE player_id = ? ORDER BY completed_at`,
    )
    .all(id)
    .map(toMissionRecord);

  return {
    id: player.id,
    name: player.name,
    team: player.team_id,
    createdAt: player.created_at,
    lastSeenAt: player.last_seen_at,
    points: missions.reduce((sum, m) => sum + m.pointsEarned, 0),
    missions,
  };
}

export function toMissionRecord(row) {
  return {
    clientId: row.client_id,
    poiId: row.poi_id,
    correct: row.correct,
    total: row.total,
    pointsEarned: row.points,
    completedAt: row.completed_at,
  };
}

// Returns the team ids whose challenge state must be recomputed.
export function deletePlayerProgress(db, id) {
  const teams = db
    .prepare('SELECT DISTINCT team_id FROM mission_completions WHERE player_id = ?')
    .all(id)
    .map((r) => r.team_id);
  const info = db.prepare('DELETE FROM mission_completions WHERE player_id = ?').run(id);
  return { deleted: info.changes, teams };
}
