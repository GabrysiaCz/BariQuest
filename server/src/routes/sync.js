import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { processSyncBatch } from '../services/syncService.js';

export default function syncRoutes({ db, config }) {
  const router = Router();

  // body: { items: [{ queueId, type, payload }] }
  router.post('/', (req, res) => {
    const items = req.body?.items;
    if (!Array.isArray(items)) throw new HttpError(400, '"items" must be an array');
    if (items.length > config.sync.maxBatchSize) {
      throw new HttpError(413, `At most ${config.sync.maxBatchSize} items per request`);
    }
    res.json(processSyncBatch(db, items, config));
  });

  return router;
}
