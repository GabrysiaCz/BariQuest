import Sheet from './Sheet';
import BadgeIcon from './BadgeIcon';
import { useGame } from '../context/GameContext';
import { formatDistance } from '../utils/geo';

export default function MissionsSheet({ open, onClose }) {
  const { poiStates, openMission, teleportTo, focusOn, locationMode, completedCount, pois } = useGame();

  return (
    <Sheet open={open} onClose={onClose} title="Places" subtitle={`${completedCount} of ${pois.length} visited`}>
      <ol>
        {poiStates.map((s) => {
          const { poi, status, distance, record } = s;
          return (
            <li key={poi.id} className={`border-b border-ink/15 py-3.5 ${status === 'available' ? 'border-l-4 border-l-accent-500 pl-3' : ''}`}>
              <div className="flex items-start gap-3">
                <span className="w-6 shrink-0 pt-0.5 font-display text-2xl leading-none font-semibold text-ink-soft">
                  {s.index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-tight font-semibold">{poi.name}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {poi.category} · {formatDistance(distance)} away
                  </p>
                  <p className="mt-1 text-xs">
                    {status === 'completed' && (
                      <span className="text-olive-600">
                        Visited · {record.correct}/{record.total} correct · +{record.pointsEarned} pts
                        {!record.synced && (
                          <span className="text-rust-600">{record.rejected ? ' · not accepted by server' : ' · not synced yet'}</span>
                        )}
                      </span>
                    )}
                    {status === 'available' && <span className="font-semibold text-accent-600">You are here — the questions are open</span>}
                    {status === 'locked' && <span className="text-ink-soft">Not visited · worth {poi.points}+ pts</span>}
                  </p>
                </div>
                <BadgeIcon badge={poi.badge} earned={s.completed} size="sm" />
              </div>
              <div className="mt-2.5 flex gap-4 pl-9 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openMission(poi.id);
                  }}
                  className={status === 'available' ? 'rounded-sm bg-accent-500 px-3 py-1.5 text-white' : 'text-ink underline underline-offset-2'}
                >
                  {status === 'available' ? 'Begin' : status === 'completed' ? 'Read again' : 'Read the story'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    focusOn(poi, 17);
                  }}
                  className="text-ink underline underline-offset-2"
                >
                  Show on map
                </button>
                {locationMode === 'demo' && status === 'locked' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      teleportTo(poi.id);
                    }}
                    className="text-sea-600 underline underline-offset-2"
                  >
                    Teleport
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}
