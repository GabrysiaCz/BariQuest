import { ChevronLeft, Cloud, CloudUpload, RefreshCw } from 'lucide-react';
import { useGame } from '../context/GameContext';

export default function StatusBar({ onExit, onOpenProfile }) {
  const { net, sync, totalPoints, syncNow } = useGame();
  const syncing = sync.status === 'syncing';

  return (
    <header className="paper-texture rule-double relative z-[1100] shrink-0 px-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-1.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onExit}
          className="grid size-9 shrink-0 place-items-center rounded-sm text-ink hover:bg-ink/5"
          aria-label="Back to welcome screen"
        >
          <ChevronLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1 leading-none">
          <p className="font-display text-[22px] font-semibold tracking-tight">
            Bari<span className="text-accent-500 italic">Quest</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="flex h-8 items-baseline gap-1 rounded-sm border border-ink px-2.5 pt-1.5 hover:bg-ink hover:text-limestone-50"
          aria-label={`${totalPoints} points — open profile`}
        >
          <span className="font-display text-[15px] leading-none font-semibold">{totalPoints}</span>
          <span className="text-[10px] font-semibold">pts</span>
        </button>

        <span
          className="inline-flex h-8 items-center gap-1.5 px-1.5 text-xs font-semibold text-ink-soft"
          title={net.simulatedOffline ? 'Offline (simulated from the dev toolbar)' : net.online ? 'Online' : 'Offline'}
        >
          <span className={`size-2 rounded-full ${net.online ? 'bg-olive-500' : 'bg-rust-500'}`} />
          {net.online ? 'online' : net.simulatedOffline ? 'offline (sim)' : 'offline'}
        </span>

        <button
          type="button"
          onClick={syncNow}
          className={`relative grid size-8 place-items-center rounded-sm transition ${
            sync.pending > 0 ? 'text-rust-600 hover:bg-rust-500/10' : 'text-ink-soft hover:bg-ink/5'
          }`}
          aria-label={
            syncing ? 'Syncing…' : sync.pending > 0 ? `${sync.pending} actions waiting to sync` : 'All progress synced'
          }
          title={syncing ? 'Syncing…' : sync.pending > 0 ? `${sync.pending} pending — tap to sync` : 'All synced'}
        >
          {syncing ? (
            <RefreshCw className="size-4 animate-spin" />
          ) : sync.pending > 0 ? (
            <CloudUpload className="size-4" />
          ) : (
            <Cloud className="size-4" />
          )}
          {sync.pending > 0 && (
            <span className="absolute top-0 right-0 grid h-4 min-w-4 place-items-center rounded-sm bg-rust-500 px-1 text-[10px] font-bold text-white">
              {sync.pending}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
