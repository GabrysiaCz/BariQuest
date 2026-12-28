import { Router } from 'express';
import { getLeaderboard } from '../services/leaderboardService.js';

export default function leaderboardRoutes({ db }) {
  const router = Router();

  router.get('/', (req, res) => {
    const playerId = typeof req.query.playerId === 'string' ? req.query.playerId : undefined;
    const teamId = typeof req.query.team === 'string' ? req.query.team : undefined;
    res.set('Cache-Control', 'no-store');
    res.json(getLeaderboard(db, { playerId, teamId }));
  });

  return router;
}
