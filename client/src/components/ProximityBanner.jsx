import { ArrowUp } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { bearing, compassDirection, formatDistance } from '../utils/geo';
import BadgeIcon from './BadgeIcon';

const CARD = 'pointer-events-auto border border-ink bg-limestone-50 shadow-[3px_3px_0_rgb(35_32_27/0.25)]';

export default function ProximityBanner({ onOpenProfile }) {
  const { availableHere, nearestOpen, playerPosition, openMission, teleportTo, locationMode, pois, completedCount, gps } =
    useGame();

  if (availableHere) {
    const { poi, distance } = availableHere;
    return (
      <div className={`${CARD} flex animate-rise items-stretch border-l-[6px] border-l-accent-500`}>
        <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3">
          <BadgeIcon badge={poi.badge} earned={false} size="sm" />
          <div className="min-w-0">
            <p className="label-caps text-accent-600">You are here · {formatDistance(distance)}</p>
            <p className="truncate font-display text-lg leading-tight font-semibold">{poi.name}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openMission(poi.id)}
          className="shrink-0 bg-accent-500 px-4 font-display text-[15px] font-semibold text-white hover:bg-accent-600"
        >
          Begin
        </button>
      </div>
    );
  }

  if (completedCount === pois.length && pois.length > 0) {
    return (
      <button type="button" onClick={onOpenProfile} className={`${CARD} block w-full p-3 text-left`}>
        <p className="label-caps text-olive-600">Quest complete</p>
        <p className="font-display text-lg font-semibold">Every stamp collected. Have a look at your passport →</p>
      </button>
    );
  }

  if (!playerPosition) {
    return <div className={`${CARD} p-3 text-sm text-ink-soft`}>{gps.error ?? 'Waiting for your GPS position…'}</div>;
  }

  if (!nearestOpen) return null;

  const { poi, distance } = nearestOpen;
  const deg = bearing(playerPosition, poi);

  return (
    <div className={`${CARD} flex items-center gap-3 p-2.5 pl-3`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-ink" title={`Heading ${Math.round(deg)}°`}>
        <ArrowUp className="size-5 text-accent-500" strokeWidth={2.4} style={{ transform: `rotate(${deg}deg)` }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="label-caps text-ink-soft">Next place</p>
        <p className="truncate font-display text-[17px] leading-tight font-semibold">
          {poi.shortName}{' '}
          <span className="font-sans text-sm font-normal text-ink-soft">
            {formatDistance(distance)} {compassDirection(deg)}
          </span>
        </p>
        <p className="text-[11px] text-ink-soft">
          Walk within {poi.radius} m to open it{locationMode === 'demo' ? ' — tap the map to move' : ''}
        </p>
      </div>
      {locationMode === 'demo' && (
        <button
          type="button"
          onClick={() => teleportTo(poi.id)}
          className="shrink-0 rounded-sm border border-ink px-3 py-2 text-xs font-bold hover:bg-ink hover:text-limestone-50"
        >
          Teleport
        </button>
      )}
    </div>
  );
}
