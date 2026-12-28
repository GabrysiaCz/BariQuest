import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { fetchLeaderboard } from '../services/leaderboardService';

function timeAgo(iso) {
  if (!iso) return '';
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} h ago`;
}

export default function Leaderboard() {
  const { profile, net, sync, progress } = useGame();
  const [state, setState] = useState({ loading: true, result: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    const result = await fetchLeaderboard(profile);
    setState({ loading: false, result });
  }, [profile]);

  useEffect(() => {
    load();
  }, [load, net.online, sync.lastSyncAt]);

  const { loading, result } = state;
  const rows = result?.data?.rows ?? [];
  const challenges = result?.data?.challenges ?? [];
  const records = Object.values(progress);
  const sumPoints = (list) => list.reduce((sum, r) => sum + r.pointsEarned, 0);
  const synced = sumPoints(records.filter((r) => r.synced));
  const unsynced = sumPoints(records.filter((r) => !r.synced && !r.rejected));
  const rejected = sumPoints(records.filter((r) => r.rejected));

  let note = null;
  if (result?.source === 'cache') note = `Offline — showing the table from ${timeAgo(result.fetchedAt)}`;
  else if (result?.source === 'network') note = `Updated ${timeAgo(result.fetchedAt)}`;
  else if (result?.source === 'none' && !loading) note = 'Offline — the table loads the first time you are online';

  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
        <h3 className="font-display text-xl font-semibold">Team standings</h3>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sea-600 hover:underline disabled:opacity-50"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} /> refresh
        </button>
      </div>

      {note && (
        <p className={`mt-1.5 text-[11px] ${result?.source === 'network' ? 'text-ink-soft' : 'text-rust-600'}`}>{note}</p>
      )}

      <table className="mt-2 w-full text-left text-sm">
        <thead>
          <tr className="label-caps border-b border-ink/30 text-ink-soft">
            <th className="w-8 py-1.5 font-bold">#</th>
            <th className="py-1.5 font-bold">Team</th>
            <th className="py-1.5 text-right font-bold">Players</th>
            <th className="py-1.5 text-right font-bold">Points</th>
          </tr>
        </thead>
        <tbody>
          {loading && rows.length === 0
            ? Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-b border-ink/10">
                  <td colSpan={4} className="py-2.5">
                    <div className="h-3.5 animate-pulse bg-ink/10" />
                  </td>
                </tr>
              ))
            : rows.map((row) => (
                <tr
                  key={row.teamId}
                  className={`border-b border-ink/10 ${row.isPlayerTeam ? 'bg-accent-500/[0.08] font-semibold' : ''}`}
                >
                  <td className="py-2.5 font-display text-base tabular-nums text-ink-soft">{row.rank}</td>
                  <td className="py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-1.5 shrink-0" style={{ background: row.color }} />
                      <span className="truncate">{row.name}</span>
                      {row.isPlayerTeam && <span className="text-[11px] font-normal text-accent-600 italic">your team</span>}
                    </span>
                  </td>
                  <td className="py-2.5 text-right text-xs text-ink-soft tabular-nums">{row.members}</td>
                  <td className="py-2.5 text-right tabular-nums">{row.points.toLocaleString('en-US')}</td>
                </tr>
              ))}
        </tbody>
      </table>

      <p className="mt-2.5 text-xs text-ink-soft">
        Your points counted by the server: <strong className="text-ink">{synced}</strong>
        {unsynced > 0 && (
          <>
            {' '}
            · still on this phone: <strong className="text-rust-600">{unsynced}</strong>
          </>
        )}
        {rejected > 0 && (
          <>
            {' '}
            · not accepted: <strong className="text-ink-soft line-through">{rejected}</strong>
          </>
        )}
      </p>

      {challenges.length > 0 && (
        <div className="mt-5">
          <h4 className="label-caps border-b border-ink/30 pb-1.5 text-ink-soft">Team challenges</h4>
          <ul className="divide-y divide-ink/10">
            {challenges.map((c) => {
              const done = Boolean(c.completedAt);
              return (
                <li key={c.id} className="flex items-start gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${done ? 'text-olive-600' : ''}`}>{c.title}</p>
                    <p className="text-xs text-ink-soft">{c.description}</p>
                    <div className="mt-1.5 h-1 bg-ink/10">
                      <div
                        className={`h-full transition-all ${done ? 'bg-olive-500' : 'bg-accent-500'}`}
                        style={{ width: `${Math.round((c.progress / c.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs tabular-nums">
                    <span className="font-semibold">
                      {c.progress}/{c.target}
                    </span>
                    <span className={`block ${done ? 'text-olive-600' : 'text-ink-soft'}`}>
                      {done ? '✓ ' : ''}+{c.bonusPoints}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
