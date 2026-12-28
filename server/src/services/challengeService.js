function toChallenge(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    kind: row.kind,
    target: row.target,
    poiId: row.poi_id,
    windowMin: row.window_min,
    bonusPoints: row.bonus_points,
  };
}

export function listChallenges(db) {
  return db.prepare('SELECT * FROM team_challenges ORDER BY position, id').all().map(toChallenge);
}

export function upsertChallenges(db, challenges) {
  const stmt = db.prepare(`
    INSERT INTO team_challenges (id, position, title, description, kind, target, poi_id, window_min, bonus_points)
    VALUES (@id, @position, @title, @description, @kind, @target, @poiId, @windowMin, @bonusPoints)
    ON CONFLICT(id) DO UPDATE SET
      position = excluded.position,
      title = excluded.title,
      description = excluded.description,
      kind = excluded.kind,
      target = excluded.target,
      poi_id = excluded.poi_id,
      window_min = excluded.window_min,
      bonus_points = excluded.bonus_points
  `);
  db.transaction(() => {
    challenges.forEach((c, index) =>
      stmt.run({ poiId: null, windowMin: null, ...c, position: index + 1 }),
    );
  })();
}

// Returns { progress, completedAt } where completedAt is the event time that satisfied the goal.
export function evaluate(challenge, completions) {
  const { kind, target } = challenge;

  if (kind === 'distinct_pois') {
    const seen = new Set();
    let completedAt = null;
    for (const c of completions) {
      seen.add(c.poi_id);
      if (!completedAt && seen.size >= target) completedAt = c.completed_at;
    }
    return { progress: Math.min(seen.size, target), completedAt };
  }

  if (kind === 'perfect_quizzes') {
    const perfect = completions.filter((c) => c.correct === c.total);
    return {
      progress: Math.min(perfect.length, target),
      completedAt: perfect.length >= target ? perfect[target - 1].completed_at : null,
    };
  }

  const atPoi = completions.filter((c) => c.poi_id === challenge.poiId);

  if (kind === 'poi_visits') {
    return {
      progress: Math.min(atPoi.length, target),
      completedAt: atPoi.length >= target ? atPoi[target - 1].completed_at : null,
    };
  }

  if (kind === 'gathering') {
    // Sliding window over completions at the same POI (one per player, enforced by the schema).
    const windowMs = (challenge.windowMin ?? 60) * 60_000;
    const times = atPoi.map((c) => Date.parse(c.completed_at));
    let best = 0;
    let completedAt = null;
    let start = 0;
    for (let end = 0; end < times.length; end += 1) {
      while (times[end] - times[start] > windowMs) start += 1;
      const size = end - start + 1;
      best = Math.max(best, size);
      if (!completedAt && size >= target) completedAt = atPoi[end].completed_at;
    }
    return { progress: Math.min(best, target), completedAt };
  }

  return { progress: 0, completedAt: null };
}

function teamCompletions(db, teamId) {
  return db
    .prepare(
      `SELECT poi_id, correct, total, completed_at FROM mission_completions
       WHERE team_id = ? ORDER BY completed_at, id`,
    )
    .all(teamId);
}

// Brings team_challenge_completions in line with the current completions; returns newly met challenge ids.
export function refreshTeamChallenges(db, teamId) {
  const completions = teamCompletions(db, teamId);
  const stored = new Map(
    db
      .prepare('SELECT challenge_id, completed_at FROM team_challenge_completions WHERE team_id = ?')
      .all(teamId)
      .map((r) => [r.challenge_id, r.completed_at]),
  );
  const insert = db.prepare(
    `INSERT INTO team_challenge_completions (team_id, challenge_id, completed_at) VALUES (?, ?, ?)
     ON CONFLICT(team_id, challenge_id) DO UPDATE SET completed_at = excluded.completed_at`,
  );
  const remove = db.prepare('DELETE FROM team_challenge_completions WHERE team_id = ? AND challenge_id = ?');

  const unlocked = [];
  for (const challenge of listChallenges(db)) {
    const { completedAt } = evaluate(challenge, completions);
    const previous = stored.get(challenge.id);
    if (completedAt && previous !== completedAt) {
      insert.run(teamId, challenge.id, completedAt);
      if (!previous) unlocked.push(challenge.id);
    } else if (!completedAt && previous) {
      remove.run(teamId, challenge.id);
    }
  }
  return unlocked;
}

export function teamChallengeStatus(db, teamId) {
  const completions = teamCompletions(db, teamId);
  return listChallenges(db).map((challenge) => {
    const { progress, completedAt } = evaluate(challenge, completions);
    return {
      id: challenge.id,
      title: challenge.title,
      description: challenge.description,
      target: challenge.target,
      progress,
      bonusPoints: challenge.bonusPoints,
      completedAt,
    };
  });
}
