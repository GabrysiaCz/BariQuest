import { openDB } from 'idb';
import { POIS, SEED_VERSION } from '../data/pois';

// Stores: pois(id), progress(poiId), badges(id), meta(key), syncQueue(id, autoIncrement)
const DB_NAME = 'bariquest-db';
const DB_VERSION = 1;

let dbPromise = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('pois')) {
          db.createObjectStore('pois', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('progress')) {
          const store = db.createObjectStore('progress', { keyPath: 'poiId' });
          store.createIndex('synced', 'synced');
        }
        if (!db.objectStoreNames.contains('badges')) {
          db.createObjectStore('badges', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          const queue = db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
          queue.createIndex('createdAt', 'createdAt');
        }
      },
      blocked() {
        console.warn('[db] Upgrade blocked by another open tab.');
      },
    });
  }
  return dbPromise;
}

export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function seedDatabase() {
  const db = await getDB();
  const current = await db.get('meta', 'seedVersion');
  if (current?.value === SEED_VERSION) return false;

  const tx = db.transaction(['pois', 'meta'], 'readwrite');
  const poiStore = tx.objectStore('pois');
  await poiStore.clear();
  await Promise.all(POIS.map((poi) => poiStore.put(poi)));
  const metaStore = tx.objectStore('meta');
  await metaStore.put({
    key: 'seedVersion',
    value: SEED_VERSION,
    seededAt: new Date().toISOString(),
  });
  await metaStore.delete('poisVersion');
  await tx.done;
  console.info(`[db] Seeded ${POIS.length} POIs (seed v${SEED_VERSION}).`);
  return true;
}

export async function getAllPois() {
  const db = await getDB();
  const pois = await db.getAll('pois');
  const order = new Map(POIS.map((p, i) => [p.id, i]));
  return pois.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
}

export async function replacePois(pois, version) {
  const db = await getDB();
  const tx = db.transaction(['pois', 'meta'], 'readwrite');
  const poiStore = tx.objectStore('pois');
  await poiStore.clear();
  await Promise.all(pois.map((poi) => poiStore.put(poi)));
  await tx.objectStore('meta').put({ key: 'poisVersion', value: version, updatedAt: new Date().toISOString() });
  await tx.done;
}

export async function getAllProgress() {
  const db = await getDB();
  return db.getAll('progress');
}

export async function getAllBadges() {
  const db = await getDB();
  const badges = await db.getAll('badges');
  return badges.sort((a, b) => a.earnedAt.localeCompare(b.earnedAt));
}

export async function getMeta(key) {
  const db = await getDB();
  const row = await db.get('meta', key);
  return row ? row.value : undefined;
}

export async function setMeta(key, value) {
  const db = await getDB();
  await db.put('meta', { key, value, updatedAt: new Date().toISOString() });
}

export async function getProfile() {
  return (await getMeta('profile')) ?? null;
}

// Profile changes go through the sync queue like missions (server applies last-writer-wins on updatedAt).
export async function saveProfile({ name, team }) {
  const db = await getDB();
  const tx = db.transaction(['meta', 'syncQueue'], 'readwrite');
  const metaStore = tx.objectStore('meta');
  const existing = (await metaStore.get('profile'))?.value ?? null;
  const now = new Date().toISOString();
  const profile = {
    id: existing?.id ?? createId(),
    name: name?.trim() || existing?.name || 'Explorer',
    team: team || existing?.team || 'normanni',
    points: existing?.points ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await metaStore.put({ key: 'profile', value: profile, updatedAt: now });

  const changed = !existing || existing.name !== profile.name || existing.team !== profile.team;
  if (changed) {
    await tx.objectStore('syncQueue').add({
      type: 'PROFILE_UPDATED',
      createdAt: now,
      attempts: 0,
      payload: { playerId: profile.id, name: profile.name, team: profile.team, updatedAt: now },
    });
  }
  await tx.done;
  return { profile, queued: changed };
}

// Single transaction: progress + badge + profile points + syncQueue entry.
export async function completeMissionLocal({ poi, correct, total, pointsEarned, position = null }) {
  const db = await getDB();
  const tx = db.transaction(['progress', 'badges', 'meta', 'syncQueue'], 'readwrite');
  const progressStore = tx.objectStore('progress');
  const metaStore = tx.objectStore('meta');

  const existing = await progressStore.get(poi.id);
  if (existing) {
    await tx.done;
    return { alreadyCompleted: true, progress: existing };
  }

  const now = new Date().toISOString();
  const clientId = createId();

  const progress = {
    poiId: poi.id,
    completedAt: now,
    correct,
    total,
    pointsEarned,
    synced: false,
    clientId,
  };
  await progressStore.put(progress);

  const badge = {
    id: poi.badge.id,
    poiId: poi.id,
    name: poi.badge.name,
    earnedAt: now,
  };
  await tx.objectStore('badges').put(badge);

  const profileRow = await metaStore.get('profile');
  const profile = {
    ...(profileRow?.value ?? { id: createId(), name: 'Explorer', team: 'normanni', createdAt: now }),
  };
  profile.points = (profile.points ?? 0) + pointsEarned;
  profile.updatedAt = now;
  await metaStore.put({ key: 'profile', value: profile, updatedAt: now });

  const queueItem = {
    type: 'MISSION_COMPLETED',
    createdAt: now,
    attempts: 0,
    payload: {
      clientId,
      playerId: profile.id,
      playerName: profile.name,
      team: profile.team,
      poiId: poi.id,
      badgeId: poi.badge.id,
      correct,
      total,
      pointsEarned,
      completedAt: now,
      position,
    },
  };
  const queueId = await tx.objectStore('syncQueue').add(queueItem);

  await tx.done;
  return {
    alreadyCompleted: false,
    progress,
    badge,
    profile,
    queueItem: { ...queueItem, id: queueId },
  };
}

export async function getQueue() {
  const db = await getDB();
  return db.getAllFromIndex('syncQueue', 'createdAt');
}

export async function countQueue() {
  const db = await getDB();
  return db.count('syncQueue');
}

export async function addToQueue(type, payload) {
  const db = await getDB();
  return db.add('syncQueue', {
    type,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  });
}

// Applies POST /api/sync results. Items without a result stay in the queue.
//   accepted / duplicate -> synced (server record wins if points differ)
//   conflict             -> another device was first; local progress replaced by the server record
//   rejected             -> kept on this device, flagged, removed from the queue
export async function applySyncResults(queueItems, results, syncedAt) {
  const db = await getDB();
  const tx = db.transaction(['syncQueue', 'progress', 'meta'], 'readwrite');
  const queueStore = tx.objectStore('syncQueue');
  const progressStore = tx.objectStore('progress');
  const metaStore = tx.objectStore('meta');
  const byQueueId = new Map(results.map((r) => [r.queueId, r]));
  const summary = { synced: 0, missions: 0, conflicts: 0, rejected: [] };
  let pointsDelta = 0;

  for (const item of queueItems) {
    const result = byQueueId.get(item.id);
    if (!result) continue;
    await queueStore.delete(item.id);
    summary.synced += 1;
    if (item.type !== 'MISSION_COMPLETED') continue;

    summary.missions += 1;
    const local = await progressStore.get(item.payload.poiId);
    if (!local || local.clientId !== item.payload.clientId) continue;

    if (result.status === 'rejected') {
      summary.rejected.push({ poiId: local.poiId, reason: result.reason, message: result.message });
      await progressStore.put({ ...local, synced: false, rejected: true, rejectReason: result.reason });
      continue;
    }

    const server = result.record ?? {};
    const updated = { ...local, synced: true, syncedAt, rejected: false };
    if (result.status === 'conflict') {
      summary.conflicts += 1;
      Object.assign(updated, {
        clientId: server.clientId,
        correct: server.correct,
        total: server.total,
        completedAt: server.completedAt,
        resolvedConflict: true,
      });
    }
    if (Number.isInteger(server.pointsEarned) && server.pointsEarned !== local.pointsEarned) {
      pointsDelta += server.pointsEarned - local.pointsEarned;
      updated.pointsEarned = server.pointsEarned;
    }
    await progressStore.put(updated);
  }

  if (pointsDelta !== 0) {
    const row = await metaStore.get('profile');
    if (row) {
      const points = Math.max(0, (row.value.points ?? 0) + pointsDelta);
      await metaStore.put({ ...row, value: { ...row.value, points, updatedAt: syncedAt } });
    }
  }

  await tx.done;
  return summary;
}

export async function markQueueAttempt(queueItems, errorMessage) {
  const db = await getDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  for (const item of queueItems) {
    const current = await tx.store.get(item.id);
    if (current) {
      await tx.store.put({
        ...current,
        attempts: (current.attempts ?? 0) + 1,
        lastError: errorMessage,
        lastAttemptAt: new Date().toISOString(),
      });
    }
  }
  await tx.done;
}

export async function resetProgress() {
  const db = await getDB();
  const tx = db.transaction(['progress', 'badges', 'syncQueue', 'meta'], 'readwrite');
  await tx.objectStore('progress').clear();
  await tx.objectStore('badges').clear();
  await tx.objectStore('syncQueue').clear();
  const metaStore = tx.objectStore('meta');
  const profileRow = await metaStore.get('profile');
  if (profileRow) {
    await metaStore.put({
      ...profileRow,
      value: { ...profileRow.value, points: 0, updatedAt: new Date().toISOString() },
    });
  }
  await metaStore.delete('lastSyncAt');
  await metaStore.delete('leaderboardCache');
  await tx.done;
}
