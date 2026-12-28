import { config } from './config.js';
import { openDatabase } from './db/connection.js';
import { hasDemoData, seedDemoPlayers, seedReference } from './db/seed.js';
import { createApp } from './app.js';

const db = openDatabase(config.dbPath);

// Reference data (teams, POIs, challenges) is upserted on every start.
const seeded = seedReference(db);
console.info(`[db] ${config.dbPath}: ${seeded.pois} POIs, ${seeded.teams} teams, ${seeded.challenges} challenges`);

if (config.seedDemo && !hasDemoData(db)) {
  const demo = seedDemoPlayers(db);
  console.info(`[db] demo data: ${demo.players} players, ${demo.missions} missions`);
}

const app = createApp({ db, config });
const server = app.listen(config.port, () => {
  console.info(`[api] BariQuest API listening on http://localhost:${config.port} (${config.env})`);
});

function shutdown(signal) {
  console.info(`[api] ${signal} received, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
