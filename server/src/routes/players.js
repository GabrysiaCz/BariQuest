import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { deletePlayerProgress, getPlayerSummary } from '../services/playerService.js';
import { refreshTeamChallenges } from '../services/challengeService.js';

export default function playerRoutes({ db, config }) {
  const router = Router();

  router.get('/:id', (req, res) => {
    res.json(getPlayerSummary(db, req.params.id));
  });

  // Used by the dev toolbar "Reset" button; disabled in production unless ALLOW_RESET=true.
  router.delete('/:id/progress', (req, res) => {
    if (!config.allowReset) throw new HttpError(403, 'Progress reset is disabled on this server');
    const result = db.transaction(() => {
      const { deleted, teams } = deletePlayerProgress(db, req.params.id);
      teams.forEach((teamId) => refreshTeamChallenges(db, teamId));
      return { deleted };
    })();
    res.json({ ok: true, ...result });
  });

  return router;
}
