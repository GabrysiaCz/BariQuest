import { useEffect, useState } from 'react';

const INITIAL = { position: null, accuracy: null, error: null, status: 'off', updatedAt: null };

const ERROR_MESSAGES = {
  1: 'Location permission denied. Allow location access or switch to Demo mode.',
  2: 'Position unavailable. Check that location services are on.',
  3: 'Timed out while waiting for a GPS fix.',
};

export function useGeolocation(enabled) {
  const [state, setState] = useState(INITIAL);

  useEffect(() => {
    if (!enabled) {
      setState(INITIAL);
      return undefined;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState({ ...INITIAL, status: 'unsupported', error: 'Geolocation is not supported by this browser.' });
      return undefined;
    }

    setState((s) => ({ ...s, status: 'locating', error: null }));

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          error: null,
          status: 'tracking',
          updatedAt: pos.timestamp,
        });
      },
      (err) => {
        setState((s) => ({
          ...s,
          status: s.position ? 'tracking' : 'error',
          error: ERROR_MESSAGES[err.code] ?? err.message,
        }));
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled]);

  return state;
}
