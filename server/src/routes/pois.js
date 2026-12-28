import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { contentVersion, getPoi, listPois } from '../services/poiService.js';

export default function poiRoutes({ db }) {
  const router = Router();

  router.get('/', (req, res) => {
    const pois = listPois(db);
    res.set('Cache-Control', 'no-cache');
    res.json({ version: contentVersion(pois), pois });
  });

  router.get('/:id', (req, res) => {
    const poi = getPoi(db, req.params.id);
    if (!poi) throw new HttpError(404, 'POI not found');
    res.json(poi);
  });

  return router;
}
