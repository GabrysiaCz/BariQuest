// online = navigator.onLine && !simulatedOffline (dev toolbar toggle)
const STORAGE_KEY = 'bq:simulatedOffline';

function readSimulated() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function browserOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

let simulatedOffline = readSimulated();
let snapshot = buildSnapshot();
const listeners = new Set();

function buildSnapshot() {
  const real = browserOnline();
  return {
    online: real && !simulatedOffline,
    browserOnline: real,
    simulatedOffline,
    changedAt: Date.now(),
  };
}

function emit() {
  const previous = snapshot;
  const next = buildSnapshot();
  if (
    previous.online === next.online &&
    previous.browserOnline === next.browserOnline &&
    previous.simulatedOffline === next.simulatedOffline
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((listener) => listener(next, previous));
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', emit);
  window.addEventListener('offline', emit);
}

export const network = {
  isOnline() {
    return browserOnline() && !simulatedOffline;
  },
  getSnapshot() {
    return snapshot;
  },
  setSimulatedOffline(value) {
    simulatedOffline = Boolean(value);
    try {
      localStorage.setItem(STORAGE_KEY, simulatedOffline ? '1' : '0');
    } catch {
      /* storage unavailable — keep in memory */
    }
    emit();
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
