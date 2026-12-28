import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  completeMissionLocal,
  getAllBadges,
  getAllPois,
  getAllProgress,
  getProfile,
  resetProgress as resetProgressDb,
  saveProfile as saveProfileDb,
  seedDatabase,
} from '../db/database';
import { syncService } from '../services/syncService';
import { network } from '../services/network';
import { api } from '../services/api';
import { refreshPoisFromServer } from '../services/contentService';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { useGeolocation } from '../hooks/useGeolocation';
import { useToast } from './ToastContext';
import { haversineDistance, offsetPosition } from '../utils/geo';
import { DEFAULT_START, NUDGE_STEP_METERS, SCORING } from '../config';

const GameContext = createContext(null);

const LS_MODE = 'bq:locationMode';
const LS_POS = 'bq:demoPosition';

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function calculateMissionPoints(poi, correct) {
  const total = poi.quiz.length;
  return (
    poi.points + correct * SCORING.pointsPerCorrectAnswer + (correct === total ? SCORING.perfectQuizBonus : 0)
  );
}

export function GameProvider({ children }) {
  const toast = useToast();
  const net = useNetworkStatus();
  const sync = useSyncStatus();

  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState(null);
  const [pois, setPois] = useState([]);
  const [progressList, setProgressList] = useState([]);
  const [badges, setBadges] = useState([]);
  const [profile, setProfile] = useState(null);

  const [locationMode, setLocationModeState] = useState(() => readLocal(LS_MODE, 'demo'));
  const [demoPosition, setDemoPosition] = useState(() => readLocal(LS_POS, DEFAULT_START));
  const gps = useGeolocation(locationMode === 'gps');
  const playerPosition = locationMode === 'gps' ? gps.position : demoPosition;

  const [mapFocus, setMapFocus] = useState(null);
  const [activeMissionId, setActiveMissionId] = useState(null);

  const reload = useCallback(async () => {
    const [poiRows, progressRows, badgeRows, profileRow] = await Promise.all([
      getAllPois(),
      getAllProgress(),
      getAllBadges(),
      getProfile(),
    ]);
    setPois(poiRows);
    setProgressList(progressRows);
    setBadges(badgeRows);
    setProfile(profileRow);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await seedDatabase();
        await reload();
        if (cancelled) return;
        setReady(true);
        await syncService.init();
        if (await refreshPoisFromServer()) {
          if (!cancelled) setPois(await getAllPois());
        }
      } catch (error) {
        console.error('[game] init failed', error);
        if (!cancelled) setInitError(error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    return syncService.onEvent(async (event) => {
      if (event.type === 'synced') {
        const [progressRows, profileRow, poiRows] = await Promise.all([getAllProgress(), getProfile(), getAllPois()]);
        setProgressList(progressRows);
        if (profileRow) setProfile(profileRow);

        const accepted = event.missions - event.rejected.length;
        if (accepted > 0) {
          toast.show({
            variant: 'sync',
            title: 'Sync complete',
            message: `${accepted} ${accepted === 1 ? 'mission' : 'missions'} uploaded to the BariQuest server.`,
          });
        }
        if (event.conflicts > 0) {
          toast.show({
            variant: 'info',
            title: 'Progress merged',
            message: 'Some missions were already completed on another device — the earlier result was kept.',
          });
        }
        event.rejected.forEach((r) => {
          const poi = poiRows.find((p) => p.id === r.poiId);
          toast.show({
            variant: 'warning',
            title: `${poi?.shortName ?? r.poiId}: not accepted`,
            message: r.reason === 'outside_geofence' ? 'The server could not confirm you were at the site.' : r.message,
          });
        });
        const team = profileRow?.team;
        event.unlocked
          .filter((u) => u.teamId === team)
          .forEach((u) =>
            toast.show({ variant: 'success', title: `Team challenge: ${u.title}`, message: `+${u.bonusPoints} pts for your team!` }),
          );
      } else if (event.type === 'error' && network.isOnline()) {
        toast.show({ variant: 'warning', title: 'Sync failed', message: `${event.message}. Retrying soon…` });
      }
    });
  }, [toast]);

  const previousOnline = useRef(net.online);
  useEffect(() => {
    if (previousOnline.current === net.online) return;
    previousOnline.current = net.online;
    if (net.online) {
      toast.show({ variant: 'success', title: 'Back online', message: 'Syncing your progress…' });
      refreshPoisFromServer().then(async (updated) => {
        if (updated) setPois(await getAllPois());
      });
    } else {
      toast.show({
        variant: 'offline',
        title: net.simulatedOffline ? 'Offline mode (simulated)' : 'You are offline',
        message: 'Keep playing — progress is saved on this device and will sync later.',
      });
    }
  }, [net.online, net.simulatedOffline, toast]);

  useEffect(() => writeLocal(LS_MODE, locationMode), [locationMode]);
  useEffect(() => writeLocal(LS_POS, demoPosition), [demoPosition]);

  const hadGpsFix = useRef(false);
  useEffect(() => {
    if (locationMode !== 'gps') {
      hadGpsFix.current = false;
      return;
    }
    if (gps.position && !hadGpsFix.current) {
      hadGpsFix.current = true;
      setMapFocus({ ...gps.position, zoom: 17, key: Date.now() });
    }
  }, [locationMode, gps.position]);

  const progress = useMemo(
    () => Object.fromEntries(progressList.map((row) => [row.poiId, row])),
    [progressList],
  );

  const poiStates = useMemo(
    () =>
      pois.map((poi, index) => {
        const distance = playerPosition ? haversineDistance(playerPosition, poi) : null;
        const inside = distance != null && distance <= poi.radius;
        const completed = Boolean(progress[poi.id]);
        return {
          poi,
          index,
          distance,
          inside,
          completed,
          record: progress[poi.id] ?? null,
          status: completed ? 'completed' : inside ? 'available' : 'locked',
        };
      }),
    [pois, playerPosition, progress],
  );

  const nearestOpen = useMemo(() => {
    const open = poiStates.filter((s) => !s.completed && s.distance != null);
    if (open.length === 0) return null;
    return open.reduce((best, s) => (s.distance < best.distance ? s : best));
  }, [poiStates]);

  const availableHere = useMemo(
    () =>
      poiStates
        .filter((s) => s.status === 'available')
        .sort((a, b) => a.distance - b.distance)[0] ?? null,
    [poiStates],
  );

  const totalPoints = profile?.points ?? 0;
  const completedCount = progressList.length;

  // null = no baseline yet; skips toasts on first evaluation after load.
  const insideRef = useRef(null);
  useEffect(() => {
    if (!ready) return;
    const nowInside = new Set(poiStates.filter((s) => s.inside).map((s) => s.poi.id));
    if (insideRef.current === null) {
      insideRef.current = nowInside;
      return;
    }
    poiStates.forEach((s) => {
      if (s.inside && !insideRef.current.has(s.poi.id)) {
        if (s.completed) {
          toast.show({ variant: 'info', title: s.poi.name, message: 'Already in your passport.' });
        } else {
          toast.show({
            variant: 'arrival',
            title: `You reached ${s.poi.shortName}`,
            message: 'Its story and questions are open — tap “Begin”.',
          });
          if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([80, 40, 80]);
        }
      }
    });
    insideRef.current = nowInside;
  }, [poiStates, ready, toast]);

  const saveProfile = useCallback(async (data) => {
    const { profile: saved, queued } = await saveProfileDb(data);
    setProfile(saved);
    if (queued) syncService.notifyQueued();
    return saved;
  }, []);

  const setLocationMode = useCallback(
    (mode) => {
      setLocationModeState(mode);
      if (mode === 'demo') {
        setMapFocus({ ...demoPosition, key: Date.now() });
      }
    },
    [demoPosition],
  );

  const movePlayer = useCallback(
    (latlng, { focus = false } = {}) => {
      if (locationMode !== 'demo') return false;
      const pos = { lat: latlng.lat, lng: latlng.lng };
      setDemoPosition(pos);
      if (focus) setMapFocus({ ...pos, zoom: 17, key: Date.now() });
      return true;
    },
    [locationMode],
  );

  const teleportTo = useCallback(
    (poiId) => {
      const target = pois.find((p) => p.id === poiId);
      if (!target) return;
      if (locationMode !== 'demo') {
        setLocationModeState('demo');
        toast.show({ variant: 'info', title: 'Switched to Demo mode', message: 'Teleport only works with the simulated position.' });
      }
      const pos = offsetPosition(target, -25, 0);
      setDemoPosition(pos);
      setMapFocus({ ...pos, zoom: 17, key: Date.now() });
    },
    [pois, locationMode, toast],
  );

  const teleportToStart = useCallback(() => {
    setLocationModeState('demo');
    setDemoPosition(DEFAULT_START);
    setMapFocus({ ...DEFAULT_START, zoom: 16, key: Date.now() });
  }, []);

  const nudge = useCallback(
    (direction) => {
      if (locationMode !== 'demo') return;
      const step = NUDGE_STEP_METERS;
      const delta = { up: [step, 0], down: [-step, 0], left: [0, -step], right: [0, step] }[direction];
      if (!delta) return;
      setDemoPosition((prev) => offsetPosition(prev, delta[0], delta[1]));
    },
    [locationMode],
  );

  const focusOn = useCallback((point, zoom) => {
    if (point) setMapFocus({ lat: point.lat, lng: point.lng, zoom, key: Date.now() });
  }, []);

  const openMission = useCallback(
    (poiId) => {
      toast.clear();
      setActiveMissionId(poiId);
    },
    [toast],
  );
  const closeMission = useCallback(() => setActiveMissionId(null), []);

  const completeMission = useCallback(
    async (poiId, correct) => {
      const poi = pois.find((p) => p.id === poiId);
      if (!poi) throw new Error(`Unknown POI ${poiId}`);
      const pointsEarned = calculateMissionPoints(poi, correct);
      // Sent with the sync item so the server can verify the geofence.
      const position = playerPosition
        ? {
            lat: playerPosition.lat,
            lng: playerPosition.lng,
            accuracy: locationMode === 'gps' ? gps.accuracy : null,
            source: locationMode,
          }
        : null;
      const result = await completeMissionLocal({ poi, correct, total: poi.quiz.length, pointsEarned, position });
      if (!result.alreadyCompleted) {
        setProgressList((list) => [...list, result.progress]);
        setBadges((list) => [...list, result.badge]);
        setProfile(result.profile);
        await syncService.notifyQueued();
      }
      return { ...result, pointsEarned, online: network.isOnline() };
    },
    [pois, playerPosition, locationMode, gps.accuracy],
  );

  const setSimulatedOffline = useCallback((value) => network.setSimulatedOffline(value), []);
  const syncNow = useCallback(async () => {
    if (!network.isOnline()) {
      toast.show({ variant: 'offline', title: 'Cannot sync while offline', message: 'Turn the connection back on first.' });
      return;
    }
    const pending = await syncService.refreshPending();
    if (pending === 0) {
      toast.show({ variant: 'success', title: 'Everything is synced', message: 'No pending actions in the queue.' });
      return;
    }
    await syncService.flush();
  }, [toast]);

  const resetProgress = useCallback(async () => {
    if (profile?.id && network.isOnline()) {
      try {
        await api.delete(`/api/players/${encodeURIComponent(profile.id)}/progress`);
      } catch (error) {
        console.warn('[game] server reset failed', error.message);
      }
    }
    await resetProgressDb();
    await reload();
    await syncService.refreshPending();
    insideRef.current = new Set();
    toast.show({ variant: 'info', title: 'Progress reset', message: 'All missions are locked again.' });
  }, [profile?.id, reload, toast]);

  const value = {
    ready,
    initError,
    pois,
    poiStates,
    progress,
    badges,
    profile,
    totalPoints,
    completedCount,
    nearestOpen,
    availableHere,
    net,
    sync,
    locationMode,
    gps,
    playerPosition,
    mapFocus,
    activeMissionId,
    saveProfile,
    setLocationMode,
    movePlayer,
    teleportTo,
    teleportToStart,
    nudge,
    focusOn,
    openMission,
    closeMission,
    completeMission,
    setSimulatedOffline,
    syncNow,
    resetProgress,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
