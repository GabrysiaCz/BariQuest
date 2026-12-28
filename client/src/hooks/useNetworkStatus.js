import { useSyncExternalStore } from 'react';
import { network } from '../services/network';

const subscribe = (callback) => network.subscribe(callback);

export function useNetworkStatus() {
  return useSyncExternalStore(subscribe, network.getSnapshot, network.getSnapshot);
}
