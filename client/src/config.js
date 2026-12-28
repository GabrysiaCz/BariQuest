export const BARI_CENTER = { lat: 41.1271, lng: 16.8695 };

export const DEFAULT_START = { lat: 41.12545, lng: 16.8697 };

export const MAP_ZOOM = { initial: 16, min: 13, max: 19 };

export const SCORING = {
  pointsPerCorrectAnswer: 25,
  perfectQuizBonus: 25,
};

export const NUDGE_STEP_METERS = 20;

// Empty = same origin (Vite proxy in dev, nginx in Docker).
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const API_TIMEOUT_MS = 10_000;

export const LEVELS = [
  { min: 0, title: 'Visitatore', subtitle: 'Visitor' },
  { min: 250, title: 'Esploratore', subtitle: 'Explorer' },
  { min: 500, title: 'Cronista', subtitle: 'Chronicler' },
  { min: 800, title: 'Custode', subtitle: 'Guardian' },
  { min: 1050, title: 'Maestro di Bari', subtitle: 'Master of Bari' },
];

export const TEAMS = [
  { id: 'normanni', name: 'I Normanni', motto: 'Builders of castles', color: '#1d4e6b' },
  { id: 'svevi', name: 'Gli Svevi', motto: 'Stupor mundi', color: '#c05a3c' },
  { id: 'bizantini', name: 'I Bizantini', motto: 'Gold & mosaics', color: '#db9a26' },
  { id: 'aragonesi', name: 'Gli Aragonesi', motto: 'Renaissance hearts', color: '#2f6b5a' },
];

export function getLevel(points) {
  let index = 0;
  LEVELS.forEach((level, i) => {
    if (points >= level.min) index = i;
  });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const progress = next ? (points - current.min) / (next.min - current.min) : 1;
  return { ...current, index, next, progress: Math.max(0, Math.min(1, progress)) };
}

export function getTeam(teamId) {
  return TEAMS.find((t) => t.id === teamId) ?? TEAMS[0];
}
