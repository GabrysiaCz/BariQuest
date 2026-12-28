import { api } from './api';
import { getMeta, replacePois } from '../db/database';

// Pulls POI content from the server when its version hash changed.
// The bundled data/pois.js stays the offline fallback for the very first start.
export async function refreshPoisFromServer() {
  try {
    const { version, pois } = await api.get('/api/pois');
    if (!Array.isArray(pois) || pois.length === 0) return false;
    if (version === (await getMeta('poisVersion'))) return false;
    await replacePois(pois, version);
    console.info(`[content] POIs updated from server (v${version}).`);
    return true;
  } catch (error) {
    console.info('[content] Using cached POIs:', error.message);
    return false;
  }
}
