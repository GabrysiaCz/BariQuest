import Sheet from './Sheet';
import BadgeIcon from './BadgeIcon';
import Leaderboard from './Leaderboard';
import { useGame } from '../context/GameContext';
import { getLevel, getTeam } from '../config';
import { MAX_POINTS } from '../data/pois';

function formatTime(iso) {
  if (!iso) return 'never';
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function SectionTitle({ children, aside }) {
  return (
    <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
      <h3 className="font-display text-xl font-semibold">{children}</h3>
      {aside}
    </div>
  );
}

export default function ProfileDrawer({ open, onClose }) {
  const { profile, totalPoints, completedCount, pois, badges, progress, sync, net, openMission } = useGame();
  const level = getLevel(totalPoints);
  const team = getTeam(profile?.team);
  const earnedIds = new Set(badges.map((b) => b.id));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Passport"
      subtitle={`${profile?.name ?? 'Explorer'} · ${team.name}`}
      heightClass="h-[92%]"
    >
      <div className="flex items-end gap-4">
        <div className="grid size-16 shrink-0 place-items-center border border-ink bg-limestone-50 font-display text-3xl font-semibold">
          {(profile?.name ?? 'E').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="label-caps text-ink-soft">
            Level {level.index + 1} · {level.subtitle}
          </p>
          <p className="font-display text-2xl leading-tight font-semibold">{level.title}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-4xl leading-none font-semibold text-accent-600 tabular-nums">{totalPoints}</p>
          <p className="text-[11px] text-ink-soft">of {MAX_POINTS} pts</p>
        </div>
      </div>
      <div className="mt-3">
        <div className="h-1.5 bg-ink/10">
          <div className="h-full bg-accent-500 transition-all duration-700" style={{ width: `${level.progress * 100}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-ink-soft">
          {level.next ? `${level.next.min - totalPoints} pts until “${level.next.title}”` : 'Highest level reached'}
        </p>
      </div>

      <section className="mt-6">
        <SectionTitle aside={<span className="text-xs text-ink-soft">{completedCount} of {pois.length}</span>}>Stamps</SectionTitle>
        <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-4 py-2">
          {pois.map((poi) => {
            const earned = earnedIds.has(poi.badge.id);
            const record = progress[poi.id];
            return (
              <button
                key={poi.badge.id}
                type="button"
                onClick={() => {
                  onClose();
                  openMission(poi.id);
                }}
                className="flex flex-col items-center rounded-sm px-1 py-1 text-center hover:bg-ink/[0.04]"
              >
                <BadgeIcon badge={poi.badge} earned={earned} size="md" />
                <span className={`mt-1.5 font-display text-[13px] leading-tight ${earned ? 'font-semibold' : 'text-ink-soft'}`}>
                  {earned ? poi.badge.name : poi.shortName}
                </span>
                <span className="mt-0.5 text-[10px] text-ink-soft">
                  {earned ? (record?.synced ? 'synced' : record?.rejected ? 'not accepted' : 'on this phone') : 'not visited'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6">
        <Leaderboard />
      </div>

      <section className="mt-7">
        <SectionTitle>Storage &amp; sync</SectionTitle>
        <dl className="mt-2 space-y-1 text-sm">
          {[
            ['Connection', net.online ? 'online' : net.simulatedOffline ? 'offline (simulated)' : 'offline'],
            ['Waiting to sync', String(sync.pending)],
            ['Last sync', formatTime(sync.lastSyncAt)],
            ...(sync.lastError ? [['Last error', sync.lastError]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex items-end">
              <dt className="text-ink-soft">{k}</dt>
              <span className="leader" />
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Sheet>
  );
}
