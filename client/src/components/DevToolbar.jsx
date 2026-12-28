import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  CloudUpload,
  Footprints,
  House,
  LocateFixed,
  MousePointerClick,
  RefreshCw,
  Satellite,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { formatCoords, formatDistance } from '../utils/geo';

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-rust-500' : 'bg-olive-500'}`}
    >
      <span
        className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[1.125rem]' : 'left-0.5'}`}
      />
    </button>
  );
}

export default function DevToolbar() {
  const {
    net,
    sync,
    poiStates,
    locationMode,
    setLocationMode,
    gps,
    playerPosition,
    teleportTo,
    teleportToStart,
    nudge,
    setSimulatedOffline,
    syncNow,
    resetProgress,
    nearestOpen,
  } = useGame();
  const [expanded, setExpanded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="relative z-[1050] shrink-0 border-t border-white/5 bg-ink text-white ">
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-limestone-400/40 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-limestone-300 uppercase">
          <Wrench className="size-3" /> Dev
        </span>

        <label className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-limestone-200">
          <Switch checked={net.simulatedOffline} onChange={setSimulatedOffline} label="Simulate offline" />
          <span className="hidden min-[380px]:inline">{net.simulatedOffline ? 'Offline' : 'Online'}</span>
        </label>

        <div className="relative min-w-0 flex-1">
          <LocateFixed className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-limestone-300" />
          <select
            value=""
            onChange={(e) => {
              if (e.target.value === '__start') teleportToStart();
              else if (e.target.value) teleportTo(e.target.value);
            }}
            className="w-full appearance-none truncate rounded-sm border-0 bg-black/30 py-1.5 pr-6 pl-7 text-xs font-bold text-white ring-1 ring-white/10 focus:ring-2 focus:ring-accent-400 focus:outline-none"
            aria-label="Teleport player"
          >
            <option value="">Teleport player…</option>
            {poiStates.map((s) => (
              <option key={s.poi.id} value={s.poi.id}>
                {s.index + 1}. {s.poi.shortName} {s.completed ? '✓' : ''}
              </option>
            ))}
            <option value="__start">↺ Back to start point</option>
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 text-limestone-300" />
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-white/10 text-limestone-200 hover:bg-white/15"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse dev tools' : 'Expand dev tools'}
        >
          <ChevronDown className={`size-4 transition ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {expanded && (
        <div className="animate-fade-in space-y-3 border-t border-white/10 px-3 pt-3 pb-3 text-xs">
          <div className="grid grid-cols-2 gap-1 rounded-sm bg-black/25 p-1">
            {[
              { id: 'demo', label: 'Demo / God mode', icon: MousePointerClick },
              { id: 'gps', label: 'Real GPS', icon: Satellite },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLocationMode(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-1.5 font-bold transition ${
                  locationMode === id ? 'bg-limestone-50 text-ink' : 'text-limestone-200 hover:bg-white/10'
                }`}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="flex items-start gap-3">
            <div className={`grid shrink-0 grid-cols-3 gap-1 ${locationMode !== 'demo' ? 'pointer-events-none opacity-40' : ''}`}>
              <span />
              <DPadButton dir="up" icon={ArrowUp} onPress={nudge} />
              <span />
              <DPadButton dir="left" icon={ArrowLeft} onPress={nudge} />
              <span className="grid size-8 place-items-center rounded-sm bg-black/25 text-limestone-300">
                <Footprints className="size-3.5" />
              </span>
              <DPadButton dir="right" icon={ArrowRight} onPress={nudge} />
              <span />
              <DPadButton dir="down" icon={ArrowDown} onPress={nudge} />
              <span />
            </div>

            <dl className="min-w-0 flex-1 space-y-1 font-mono text-[11px] leading-tight text-limestone-200">
              <div className="flex justify-between gap-2">
                <dt className="text-limestone-400">pos</dt>
                <dd className="truncate">{formatCoords(playerPosition)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-limestone-400">mode</dt>
                <dd>
                  {locationMode === 'demo'
                    ? 'demo (click map)'
                    : `gps · ${gps.status}${gps.accuracy ? ` ±${Math.round(gps.accuracy)}m` : ''}`}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-limestone-400">next</dt>
                <dd className="truncate">
                  {nearestOpen ? `${nearestOpen.poi.shortName} ${formatDistance(nearestOpen.distance)}` : 'all done'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-limestone-400">queue</dt>
                <dd>
                  {sync.pending} pending · {sync.status}
                </dd>
              </div>
            </dl>
          </div>

          {gps.error && locationMode === 'gps' && (
            <p className="rounded-sm bg-rust-500/25 px-2.5 py-2 text-rust-500 ring-1 ring-rust-500/30">{gps.error}</p>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={syncNow}
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-white/10 py-2 font-bold text-limestone-100 ring-1 ring-white/15 hover:bg-white/15"
            >
              {sync.status === 'syncing' ? <RefreshCw className="size-3.5 animate-spin" /> : <CloudUpload className="size-3.5" />}
              Sync now
            </button>
            <button
              type="button"
              onClick={teleportToStart}
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-white/10 py-2 font-bold text-limestone-200 ring-1 ring-white/10 hover:bg-white/15"
            >
              <House className="size-3.5" /> Start pt
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  setTimeout(() => setConfirmReset(false), 3000);
                  return;
                }
                setConfirmReset(false);
                await resetProgress();
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-2 font-bold ring-1 transition ${
                confirmReset
                  ? 'bg-rust-500 text-white ring-rust-500'
                  : 'bg-white/5 text-[#e8a08e] ring-rust-500/50 hover:bg-white/10'
              }`}
            >
              <Trash2 className="size-3.5" /> {confirmReset ? 'Confirm?' : 'Reset'}
            </button>
          </div>

          <p className="text-[11px] leading-snug text-limestone-300">
            Tip: in Demo mode, <strong className="text-white">click anywhere on the map</strong> to walk there. “Simulate
            offline” blocks API calls &amp; sync; map tiles still use your real connection.
          </p>
        </div>
      )}
    </div>
  );
}

function DPadButton({ dir, icon: Icon, onPress }) {
  return (
    <button
      type="button"
      onClick={() => onPress(dir)}
      className="grid size-8 place-items-center rounded-sm bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/20 active:bg-accent-500"
      aria-label={`Move player ${dir}`}
    >
      <Icon className="size-4" />
    </button>
  );
}
