import { network } from './network';
import { api, NetworkError } from './api';
import { applySyncResults, countQueue, getMeta, getQueue, markQueueAttempt, setMeta } from '../db/database';

const MAX_BACKOFF_MS = 30_000;
const BATCH_SIZE = 50;

// Drains IndexedDB syncQueue -> POST /api/sync.
// Triggers: init, notifyQueued(), network back online, retry with exponential backoff.
class SyncService {
  constructor() {
    this.state = { status: 'idle', pending: 0, lastSyncAt: null, lastError: null };
    this.listeners = new Set();
    this.eventListeners = new Set();
    this.initialized = false;
    this.flushPromise = null;
    this.retryTimer = null;
    this.failures = 0;
  }

  getSnapshot = () => this.state;

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  onEvent(listener) {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  setState(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }

  emit(event) {
    this.eventListeners.forEach((l) => l(event));
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    const lastSyncAt = (await getMeta('lastSyncAt')) ?? null;
    this.setState({ lastSyncAt });
    await this.refreshPending();

    network.subscribe((next, previous) => {
      if (next.online && !previous.online) {
        console.info('[sync] Connectivity restored — flushing queue.');
        this.failures = 0;
        this.flush();
      }
      if (!next.online) {
        this.clearRetry();
        if (this.state.status === 'error') this.setState({ status: 'idle' });
      }
    });

    this.flush();
  }

  async refreshPending() {
    const pending = await countQueue();
    this.setState({ pending });
    return pending;
  }

  async notifyQueued() {
    const pending = await this.refreshPending();
    this.emit({ type: 'queued', pending, online: network.isOnline() });
    this.flush();
  }

  clearRetry() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  scheduleRetry() {
    this.clearRetry();
    if (!network.isOnline()) return;
    const delay = Math.min(MAX_BACKOFF_MS, 2000 * 2 ** (this.failures - 1));
    this.retryTimer = setTimeout(() => this.flush(), delay);
  }

  flush() {
    if (this.flushPromise) return this.flushPromise;
    this.flushPromise = this.runFlush().finally(() => {
      this.flushPromise = null;
    });
    return this.flushPromise;
  }

  async runFlush() {
    const totals = { synced: 0, missions: 0, conflicts: 0, rejected: [], unlocked: [] };

    while (network.isOnline()) {
      const items = (await getQueue()).slice(0, BATCH_SIZE);
      if (items.length === 0) break;

      this.setState({ status: 'syncing', pending: items.length, lastError: null });
      try {
        const response = await api.post('/api/sync', {
          items: items.map((item) => ({ queueId: item.id, type: item.type, payload: item.payload })),
        });
        const summary = await applySyncResults(items, response.results ?? [], response.serverTime);
        if (summary.synced === 0) {
          throw new Error('Server did not acknowledge any queued item');
        }
        await setMeta('lastSyncAt', response.serverTime);
        totals.synced += summary.synced;
        totals.missions += summary.missions;
        totals.conflicts += summary.conflicts;
        totals.rejected.push(...summary.rejected);
        totals.unlocked.push(...(response.unlockedChallenges ?? []));
        this.failures = 0;
        this.setState({ lastSyncAt: response.serverTime });
      } catch (error) {
        this.failures += 1;
        const message = error instanceof NetworkError ? error.message : String(error?.message ?? error);
        await markQueueAttempt(items, message);
        await this.refreshPending();
        this.setState({ status: network.isOnline() ? 'error' : 'idle', lastError: message });
        this.emit({ type: 'error', message, pending: items.length });
        this.scheduleRetry();
        return { ...totals, error: message };
      }
    }

    await this.refreshPending();
    this.setState({ status: 'idle' });
    if (totals.synced > 0) {
      this.emit({ type: 'synced', count: totals.synced, at: this.state.lastSyncAt, ...totals });
    }
    return totals;
  }
}

export const syncService = new SyncService();
