# BariQuest

Location-based serious game for the cultural heritage of Bari, Italy.
Players walk through Bari Vecchia, unlock stories and quizzes at real places, earn points and badges and compete in teams.
The app is an offline-first Progressive Web App backed by a small REST API.

```
bariquest/
├── client/              React PWA (Vite, Leaflet/OpenStreetMap, IndexedDB, Service Worker)
├── server/              Node.js + Express API, SQLite (better-sqlite3)
└── docker-compose.yml   api + nginx serving the built PWA
```

## Run locally

Requirements: Node.js 22+.

```bash
npm install            # root (concurrently)
npm run install:all    # server + client dependencies
npm run dev            # API on :3000, PWA on http://localhost:5173
```

Or separately:

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3000` (`API_PROXY_TARGET` in `client/.env`).
On first start the server creates `server/data/bariquest.db`, loads POIs, teams and challenges and adds demo players so the leaderboard is not empty.

Service Worker / offline mode only works in a production build:

```bash
cd client && npm run build && npm run preview   # http://localhost:4173, /api is proxied too
```

Geolocation requires `localhost` or HTTPS.

## Docker

```bash
docker compose up --build    # http://localhost:8080
```

`web` is nginx with the built PWA and a reverse proxy for `/api/` to `api`. The SQLite file lives in the `bariquest-data` volume.
Variables (`SEED_DEMO`, `ALLOW_RESET`, `GEOFENCE_TOLERANCE_M`, `WEB_PORT`) can be set in a `.env` file next to `docker-compose.yml`.

## Tests

```bash
cd server && npm test
```

`node:test` with an in-memory database: geofencing, sync (duplicates, conflicts, rejections, clock skew), team challenges, HTTP routes.

## Stack

| Area | Technology |
| --- | --- |
| UI | React 19, Vite 6, Tailwind CSS 4, lucide-react |
| Map | Leaflet, react-leaflet, OpenStreetMap tiles |
| Local storage | IndexedDB (`idb`) |
| PWA | vite-plugin-pwa (Workbox precache + runtime cache for map tiles) |
| API | Node.js 22, Express 5 |
| Database | SQLite (better-sqlite3, WAL) |
| DevOps | Git/GitHub, Docker Compose (nginx + API) |

## Architecture

### Offline-first sync

Every action is written to IndexedDB first. Completing a mission stores progress, badge, points and a `syncQueue` entry in one transaction; changing the profile adds a `PROFILE_UPDATED` entry.
The client sync service sends the queue to `POST /api/sync` in batches of 50 when the app is online: on start-up, after a new entry, on the `online` event and with exponential backoff (max 30 s) after errors.

The server processes each item in its own savepoint, so one bad item does not fail the batch, and answers per item:

| Status | Meaning | Client |
| --- | --- | --- |
| `accepted` | stored | removes from queue, marks progress as synced |
| `duplicate` | same `clientId` already stored (retry) | same as accepted |
| `conflict` | same player + POI already completed from another device with an earlier time | replaces local progress with the server record |
| `rejected` | validation failed (`outside_geofence`, `unknown_poi`, `quiz_mismatch`, …) | keeps progress locally, flags it as not accepted |
| `ignored` | unknown item type | removes from queue |

Conflict rules:

- missions: one per player and POI, **the earliest `completedAt` wins** (an earlier visit synced later replaces the stored one),
- profile: last writer wins on `updatedAt`,
- points are always recomputed on the server from the POI data, the value sent by the client is ignored; if it differs, the client takes the server value,
- timestamps more than 5 minutes in the future are clamped to server time.

### Geolocation events

The client tracks the player position (Geolocation API or demo mode) and computes the Haversine distance to every POI; a mission opens when `distance ≤ radius` (100 m). This works without network.

The position at completion is sent with the sync item and checked again on the server:
`distance ≤ radius + GEOFENCE_TOLERANCE_M + min(accuracy, GEOFENCE_MAX_ACCURACY_M)`.
Accepted completions update the team score and are evaluated against team challenges:

| Challenge | Rule | Bonus |
| --- | --- | --- |
| Old Town Sweep | team members together complete all 5 POIs | 150 |
| Scholars of Bari | 5 quizzes answered 3/3 | 100 |
| Pilgrims of Myra | 3 members complete San Nicola | 75 |
| Meet at the Column | 3 members complete Piazza Mercantile within 60 min | 100 |

Challenge completion time is the time of the event that satisfied it (not the sync time), so offline play counts correctly.

### Content

POIs are stored in SQLite and served by `GET /api/pois` with a version hash. The client replaces its IndexedDB copy only when the hash changes; the bundled `client/src/data/pois.js` is used on the very first start without network.

### Scoring

POI points + 25 per correct answer + 25 bonus for 3/3 (max. 1150 per player). Team score = sum of member missions + challenge bonuses.

## API

```
GET    /api/health
GET    /api/pois                      { version, pois }
GET    /api/pois/:id
POST   /api/sync                      body { items: [{ queueId, type, payload }] }
                                      →    { ok, serverTime, results: [{ queueId, status, record?, reason? }], unlockedChallenges }
GET    /api/leaderboard?playerId=&team=
                                      →    { rows: [{ teamId, name, color, members, points, bonusPoints, rank, isPlayerTeam }],
                                             player: { syncedPoints, syncedMissions }, challenges, generatedAt }
GET    /api/teams
GET    /api/teams/:id/challenges
GET    /api/players/:id               profile + synced missions
DELETE /api/players/:id/progress      dev reset (ALLOW_RESET)
```

`MISSION_COMPLETED` payload:

```json
{
  "clientId": "uuid", "playerId": "uuid", "playerName": "Ania", "team": "svevi",
  "poiId": "basilica-san-nicola", "badgeId": "badge-pilgrim",
  "correct": 3, "total": 3, "pointsEarned": 250,
  "completedAt": "2026-11-20T10:00:00.000Z",
  "position": { "lat": 41.1302, "lng": 16.8699, "accuracy": 12, "source": "gps" }
}
```

## Data model

**SQLite (`server/src/db/migrations`)**

| Table | Content |
| --- | --- |
| `teams` | 4 teams |
| `pois` | coordinates, radius, points, story / quiz / badge as JSON |
| `players` | id generated on the device, name, current team |
| `mission_completions` | one row per player and POI: score, event time, position, distance from POI, team at the time |
| `team_challenges`, `team_challenge_completions` | challenge definitions and when each team met them |
| `sync_log` | received batches and their result counts |

Migrations are plain SQL files applied in order, tracked with `PRAGMA user_version`.

**IndexedDB (`bariquest-db`)**

| Store | Key | Content |
| --- | --- | --- |
| `pois` | `id` | POI data (bundled seed, then server content) |
| `progress` | `poiId` | completed missions, score, `synced` / `rejected` flags |
| `badges` | `id` | earned badges |
| `meta` | `key` | profile, points, last sync time, POI version, leaderboard cache |
| `syncQueue` | `id` (auto) | actions waiting for the server |

## Server configuration

See `server/.env.example`.

| Variable | Default | |
| --- | --- | --- |
| `PORT` | 3000 | |
| `DB_PATH` | `server/data/bariquest.db` | |
| `CORS_ORIGIN` | `*` | comma-separated list |
| `SEED_DEMO` | on outside production | demo players for the leaderboard |
| `ALLOW_RESET` | on outside production | enables `DELETE /api/players/:id/progress` |
| `GEOFENCE_TOLERANCE_M` | 30 | |
| `GEOFENCE_MAX_ACCURACY_M` | 75 | |
| `GEOFENCE_REQUIRE_POSITION` | false | reject completions without a position |

`npm run seed:demo` recreates the demo players, `npm run db:reset` deletes the database and seeds it again.

## Demo mode

The developer toolbar under the status bar allows testing outside Bari:

- teleport to any POI, move by clicking the map, arrow keys / WASD or the D-pad,
- switch between demo position and real GPS,
- simulate offline mode (blocks API calls and sync),
- force sync, reset progress (also on the server when `ALLOW_RESET` is on).


