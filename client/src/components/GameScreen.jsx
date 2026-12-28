import { useEffect, useState } from 'react';
import { MousePointerClick } from 'lucide-react';
import StatusBar from './StatusBar';
import DevToolbar from './DevToolbar';
import MapView from './MapView';
import ProximityBanner from './ProximityBanner';
import BottomNav from './BottomNav';
import MissionsSheet from './MissionsSheet';
import ProfileDrawer from './ProfileDrawer';
import MissionModal from './MissionModal';
import { useGame } from '../context/GameContext';
import { fetchLeaderboard } from '../services/leaderboardService';

const KEY_TO_DIRECTION = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

export default function GameScreen({ onExit }) {
  const { nudge, locationMode, activeMissionId, profile, net, sync } = useGame();
  const [panel, setPanel] = useState('map');
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const onKey = (event) => {
      if (locationMode !== 'demo' || activeMissionId || panel !== 'map') return;
      const target = event.target;
      if (target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      const direction = KEY_TO_DIRECTION[event.key];
      if (!direction) return;
      event.preventDefault();
      nudge(direction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nudge, locationMode, activeMissionId, panel]);

  useEffect(() => {
    if (net.online && profile) fetchLeaderboard(profile);
  }, [net.online, profile, sync.lastSyncAt]);

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 7000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative flex h-full flex-col">
      <StatusBar onExit={onExit} onOpenProfile={() => setPanel('profile')} />
      <DevToolbar />

      <div className="relative min-h-0 flex-1">
        <MapView />

        {showHint && locationMode === 'demo' && (
          <div className="pointer-events-none absolute top-9 left-3 z-[900] max-w-[65%] animate-rise">
            <p className="inline-flex items-center gap-1.5 border border-ink bg-limestone-50/95 px-2.5 py-1.5 text-[11px] leading-snug text-ink">
              <MousePointerClick className="size-4 shrink-0 text-accent-500" />
              Demo mode: tap the map or use arrow keys to walk
            </p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[900] p-3">
          <ProximityBanner onOpenProfile={() => setPanel('profile')} />
        </div>
      </div>

      <BottomNav active={panel} onChange={setPanel} />

      <MissionsSheet open={panel === 'missions'} onClose={() => setPanel('map')} />
      <ProfileDrawer open={panel === 'profile'} onClose={() => setPanel('map')} />
      <MissionModal onOpenProfile={() => setPanel('profile')} />
    </div>
  );
}
