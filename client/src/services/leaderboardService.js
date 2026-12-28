import { api } from './api';
import { getMeta, setMeta } from '../db/database';

// Network-first, falls back to the cached copy in IndexedDB (meta.leaderboardCache).
export async function fetchLeaderboard(profile) {
  try {
    const data = await api.get('/api/leaderboard', {
      playerId: profile?.id,
      team: profile?.team,
    });
    const entry = { data, fetchedAt: new Date().toISOString() };
    await setMeta('leaderboardCache', entry);
    return { ...entry, source: 'network' };
  } catch (error) {
    const cached = await getMeta('leaderboardCache');
    if (cached) return { ...cached, source: 'cache', error: error.message };
    return { data: null, fetchedAt: null, source: 'none', error: error.message };
  }
}
