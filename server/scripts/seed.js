// Usage: node scripts/seed.js [--demo] [--reset]
//   --reset  delete the database file first
//   --demo   (re)create the demo players and their missions
import fs from 'node:fs';
import { config } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { clearDemoData, seedDemoPlayers, seedReference } from '../src/db/seed.js';

const args = new Set(process.argv.slice(2));

if (args.has('--reset')) {
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(`${config.dbPath}${suffix}`, { force: true });
  }
  console.info(`Removed ${config.dbPath}`);
}

const db = openDatabase(config.dbPath);
const ref = seedReference(db);
console.info(`Teams: ${ref.teams}, POIs: ${ref.pois}, challenges: ${ref.challenges}`);

if (args.has('--demo')) {
  clearDemoData(db);
  const demo = seedDemoPlayers(db);
  console.info(`Demo players: ${demo.players}, missions: ${demo.missions}`);
}

db.close();
