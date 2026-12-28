import { createRequire } from 'node:module';
import { TEAMS } from '../data/teams.js';
import { CHALLENGES } from '../data/challenges.js';
import { upsertPois, listPois } from '../services/poiService.js';
import { refreshTeamChallenges, upsertChallenges } from '../services/challengeService.js';
import { missionPoints } from '../lib/scoring.js';

const require = createRequire(import.meta.url);
const POIS = require('../data/pois.json');

export function seedReference(db) {
  const upsertTeam = db.prepare(`
    INSERT INTO teams (id, name, motto, color) VALUES (@id, @name, @motto, @color)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, motto = excluded.motto, color = excluded.color
  `);
  db.transaction(() => TEAMS.forEach((t) => upsertTeam.run(t)))();
  upsertPois(db, POIS);
  upsertChallenges(db, CHALLENGES);
  return { teams: TEAMS.length, pois: POIS.length, challenges: CHALLENGES.length };
}

// Deterministic PRNG so the demo data is the same on every machine.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'Marco', 'Giulia', 'Luca', 'Chiara', 'Davide', 'Sofia', 'Antonio', 'Martina', 'Nicola', 'Elena',
  'Paolo', 'Francesca', 'Vito', 'Alessia', 'Giorgio', 'Serena', 'Michele', 'Ilaria', 'Pietro', 'Anna',
  'Kasia', 'Tomek', 'Lena', 'Jonas', 'Maria', 'Ruben', 'Ines', 'Sara', 'Filippo', 'Rosa',
  'Matteo', 'Valentina', 'Domenico', 'Teresa',
];

const TEAM_SIZES = { normanni: 5, svevi: 4, bizantini: 3, aragonesi: 4 };

function pickCorrect(rand) {
  const r = rand();
  if (r < 0.45) return 3;
  if (r < 0.8) return 2;
  if (r < 0.95) return 1;
  return 0;
}

function jitter(point, rand, maxMeters) {
  const d = rand() * maxMeters;
  const angle = rand() * Math.PI * 2;
  const dLat = (d * Math.cos(angle)) / 111_320;
  const dLng = (d * Math.sin(angle)) / (111_320 * Math.cos((point.lat * Math.PI) / 180));
  return { lat: +(point.lat + dLat).toFixed(6), lng: +(point.lng + dLng).toFixed(6) };
}

export function hasDemoData(db) {
  return Boolean(db.prepare('SELECT 1 FROM players WHERE is_demo = 1 LIMIT 1').get());
}

export function clearDemoData(db) {
  db.prepare('DELETE FROM players WHERE is_demo = 1').run();
  TEAMS.forEach((t) => refreshTeamChallenges(db, t.id));
}

// Players walk the old town in small groups, so some team challenges unlock naturally.
export function seedDemoPlayers(db, { now = Date.now(), seed = 1087 } = {}) {
  const rand = mulberry32(seed);
  const pois = listPois(db);
  const names = [...FIRST_NAMES];

  const insertPlayer = db.prepare(`
    INSERT INTO players (id, name, team_id, is_demo, created_at, updated_at, last_seen_at)
    VALUES (?, ?, ?, 1, ?, ?, ?)
  `);
  const insertCompletion = db.prepare(`
    INSERT INTO mission_completions
      (client_id, player_id, poi_id, team_id, correct, total, points, completed_at, received_at,
       lat, lng, accuracy_m, distance_m, location_source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'gps')
  `);

  let players = 0;
  let missions = 0;

  db.transaction(() => {
    for (const team of TEAMS) {
      const size = TEAM_SIZES[team.id] ?? 6;
      let member = 0;

      while (member < size) {
        const groupSize = Math.min(size - member, 1 + Math.floor(rand() * 3));
        const daysAgo = 1 + Math.floor(rand() * 13);
        const start = now - daysAgo * 86_400_000 - Math.floor(rand() * 6) * 3_600_000;
        const route = [...pois].sort(() => rand() - 0.5);
        const stops = 1 + Math.floor(rand() * 3);

        for (let g = 0; g < groupSize; g += 1) {
          member += 1;
          const id = `demo-${team.id}-${member}`;
          const name = names.splice(Math.floor(rand() * names.length), 1)[0] ?? `Player ${member}`;
          const joinedAt = new Date(start - 600_000).toISOString();
          const personalStops = Math.max(1, stops - (rand() < 0.3 ? 1 : 0));
          let t = start + Math.floor(rand() * 5) * 60_000;
          const visits = route.slice(0, personalStops).map((poi) => {
            const visit = { poi, correct: pickCorrect(rand), at: new Date(t).toISOString(), pos: jitter(poi, rand, 40) };
            t += (14 + Math.floor(rand() * 14)) * 60_000;
            return visit;
          });

          insertPlayer.run(id, name, team.id, joinedAt, joinedAt, visits.at(-1).at);
          for (const { poi, correct, at, pos } of visits) {
            insertCompletion.run(
              `seed-${id}-${poi.id}`,
              id,
              poi.id,
              team.id,
              correct,
              poi.quiz.length,
              missionPoints(poi, correct),
              at,
              at,
              pos.lat,
              pos.lng,
              Math.round(6 + rand() * 18),
            );
            missions += 1;
          }
          players += 1;
        }
      }
    }
  })();

  TEAMS.forEach((t) => refreshTeamChallenges(db, t.id));
  return { players, missions };
}
