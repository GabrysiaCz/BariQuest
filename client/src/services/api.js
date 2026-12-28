// REST client for the BariQuest server (see server/src/routes).
// Offline (real or simulated), timeouts and fetch failures -> NetworkError, so the sync queue keeps the data.
import { network } from './network';
import { API_TIMEOUT_MS, API_URL } from '../config';

export class NetworkError extends Error {
  constructor(message = 'Network unavailable') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

function buildUrl(path, query) {
  const url = new URL(`${API_URL}${path}`, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value != null && value !== '') url.searchParams.set(key, value);
    });
  }
  return url;
}

async function request(method, path, { query, body } = {}) {
  if (!network.isOnline()) {
    throw new NetworkError('You are offline');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch (error) {
    throw new NetworkError(error.name === 'AbortError' ? 'Server did not respond in time' : 'Cannot reach the server');
  } finally {
    clearTimeout(timer);
  }

  // Simulated offline toggled while the request was in flight.
  if (!network.isOnline()) {
    throw new NetworkError('Connection lost during request');
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    // 502/503/504 from the reverse proxy = backend down, treat like offline.
    if ([502, 503, 504].includes(response.status)) {
      throw new NetworkError(`Server unavailable (${response.status})`);
    }
    throw new ApiError(response.status, data?.error ?? `HTTP ${response.status}`, data);
  }
  return data;
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body) => request('POST', path, { body }),
  delete: (path) => request('DELETE', path),
};
