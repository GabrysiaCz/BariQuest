import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { teamChallengeStatus } from '../services/challengeService.js';
import { teamExists } from '../services/playerService.js';

export default function teamRoutes({ db }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ teams: db.prepare('SELECT id, name, motto, color FROM teams ORDER BY rowid').all() });
  });

  router.get('/:id/challenges', (req, res) => {
    if (!teamExists(db, req.params.id)) throw new HttpError(404, 'Team not found');
    res.json({ teamId: req.params.id, challenges: teamChallengeStatus(db, req.params.id) });
  });

  return router;
}
