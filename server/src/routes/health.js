import { Router } from 'express';

export default function healthRoutes({ db }) {
  const router = Router();
  const startedAt = new Date().toISOString();

  router.get('/', (req, res) => {
    const { pois } = db.prepare('SELECT COUNT(*) AS pois FROM pois').get();
    res.json({ ok: true, startedAt, serverTime: new Date().toISOString(), pois });
  });

  return router;
}
