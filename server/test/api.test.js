import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { config, createTestDb, missionItem } from './helpers.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp({ db: createTestDb(), config });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

async function call(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

test('GET /api/health', async () => {
  const res = await call('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.pois, 5);
});

test('GET /api/pois returns content and a version hash', async () => {
  const res = await call('GET', '/api/pois');
  assert.equal(res.status, 200);
  assert.equal(res.body.pois.length, 5);
  assert.match(res.body.version, /^[0-9a-f]{12}$/);
  assert.equal(res.body.pois[0].id, 'basilica-san-nicola');
  assert.equal(res.body.pois[0].quiz.length, 3);
});

test('GET /api/pois/:id 404', async () => {
  const res = await call('GET', '/api/pois/nope');
  assert.equal(res.status, 404);
});

test('POST /api/sync validates the body', async () => {
  assert.equal((await call('POST', '/api/sync', { foo: 1 })).status, 400);
  const tooMany = Array.from({ length: config.sync.maxBatchSize + 1 }, () => missionItem());
  assert.equal((await call('POST', '/api/sync', { items: tooMany })).status, 413);
});

test('sync, leaderboard, player, reset', async () => {
  const item = missionItem({ playerId: 'player-http', team: 'bizantini' });
  const sync = await call('POST', '/api/sync', { items: [item] });
  assert.equal(sync.status, 200);
  assert.equal(sync.body.results[0].status, 'accepted');

  const board = await call('GET', '/api/leaderboard?playerId=player-http&team=bizantini');
  assert.equal(board.status, 200);
  assert.equal(board.body.player.syncedMissions, 1);
  assert.equal(board.body.rows.find((r) => r.isPlayerTeam).teamId, 'bizantini');
  assert.equal(board.body.challenges.length, 4);

  const player = await call('GET', '/api/players/player-http');
  assert.equal(player.body.points, 250);

  const reset = await call('DELETE', '/api/players/player-http/progress');
  assert.equal(reset.body.deleted, 1);
  const after = await call('GET', '/api/players/player-http');
  assert.equal(after.body.missions.length, 0);
});

test('unknown route returns JSON 404', async () => {
  const res = await call('GET', '/api/unknown');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'not_found');
});
