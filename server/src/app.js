import express from 'express';
import cors from 'cors';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.js';
import poiRoutes from './routes/pois.js';
import syncRoutes from './routes/sync.js';
import leaderboardRoutes from './routes/leaderboard.js';
import teamRoutes from './routes/teams.js';
import playerRoutes from './routes/players.js';

export function createApp({ db, config }) {
  const app = express();
  const deps = { db, config };

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
  app.use(express.json({ limit: '256kb' }));
  if (config.logRequests) app.use(requestLogger);

  app.use('/api/health', healthRoutes(deps));
  app.use('/api/pois', poiRoutes(deps));
  app.use('/api/sync', syncRoutes(deps));
  app.use('/api/leaderboard', leaderboardRoutes(deps));
  app.use('/api/teams', teamRoutes(deps));
  app.use('/api/players', playerRoutes(deps));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
