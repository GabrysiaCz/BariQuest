import { teamChallengeStatus } from './challengeService.js';

export function getLeaderboard(db, { playerId, teamId } = {}) {
  const teams = db
    .prepare(
      `SELECT
         t.id, t.name, t.color,
         (SELECT COUNT(*) FROM players p WHERE p.team_id = t.id) AS members,
         (SELECT COALESCE(SUM(m.points), 0) FROM mission_completions m WHERE m.team_id = t.id) AS mission_points,
         (SELECT COALESCE(SUM(c.bonus_points), 0)
            FROM team_challenge_completions tc
            JOIN team_challenges c ON c.id = tc.challenge_id
           WHERE tc.team_id = t.id) AS bonus_points
       FROM teams t`,
    )
    .all();

  const player = playerId
    ? db
        .prepare(
          `SELECT p.team_id, COUNT(m.id) AS missions, COALESCE(SUM(m.points), 0) AS points
           FROM players p LEFT JOIN mission_completions m ON m.player_id = p.id
           WHERE p.id = ? GROUP BY p.id`,
        )
        .get(playerId)
    : null;

  // The client may have switched team offline; its local choice wins for highlighting.
  const playerTeam = teams.some((t) => t.id === teamId) ? teamId : (player?.team_id ?? null);

  const rows = teams
    .map((t) => ({
      teamId: t.id,
      name: t.name,
      color: t.color,
      members: t.members,
      points: t.mission_points + t.bonus_points,
      bonusPoints: t.bonus_points,
      isPlayerTeam: t.id === playerTeam,
    }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .map((row, i) => ({ ...row, rank: i + 1 }));

  return {
    rows,
    player: {
      syncedPoints: player?.points ?? 0,
      syncedMissions: player?.missions ?? 0,
    },
    challenges: playerTeam ? teamChallengeStatus(db, playerTeam) : [],
    generatedAt: new Date().toISOString(),
  };
}
