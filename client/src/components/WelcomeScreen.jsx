import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, MapPin, Medal, ShieldCheck, WifiOff } from 'lucide-react';
import BariSkyline from './BariSkyline';
import { useGame } from '../context/GameContext';
import { TEAMS, getLevel } from '../config';

export default function WelcomeScreen({ onStart }) {
  const { profile, saveProfile, pois, completedCount, totalPoints, net } = useGame();
  const [name, setName] = useState(profile?.name ?? '');
  const [team, setTeam] = useState(profile?.team ?? TEAMS[0].id);
  const [editing, setEditing] = useState(!profile);
  const [busy, setBusy] = useState(false);

  const returning = Boolean(profile) && !editing;
  const level = getLevel(totalPoints);
  const questionCount = pois.reduce((sum, p) => sum + p.quiz.length, 0);

  async function handleStart(event) {
    event?.preventDefault();
    setBusy(true);
    try {
      if (!returning) await saveProfile({ name, team });
      onStart();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="paper-texture flex h-full flex-col overflow-y-auto scrollbar-thin">
      <header className="relative shrink-0 overflow-hidden">
        <BariSkyline className="block aspect-[400/232] w-full" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.9rem)]">
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-white/80 px-2.5 py-1 text-[11px] font-bold tracking-wide text-ink uppercase shadow-sm backdrop-blur">
            <Compass className="size-3.5 text-accent-500" /> Serious game · Bari, IT
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-white/80 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur">
            <span className={`size-1.5 rounded-full ${net.online ? 'bg-olive-500' : 'bg-gold-500'}`} />
            {net.online ? 'Online' : 'Offline'}
          </span>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-b from-transparent to-paper" />
      </header>

      <main className="relative -mt-6 flex flex-1 flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="text-center">
          <h1 className="font-display text-[3.3rem] leading-none font-semibold tracking-tight text-ink">
            Bari<span className="text-accent-500 italic">Quest</span>
          </h1>
          <p className="mx-auto mt-3 max-w-[20rem] text-[15px] leading-relaxed text-ink-soft">
            Walk the alleys of <strong className="font-bold text-ink">Bari Vecchia</strong>, unlock the stories hidden in its
            stones and collect a stamp for every place you visit.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            { icon: MapPin, value: pois.length, label: 'Places' },
            { icon: BookOpen, value: questionCount, label: 'Questions' },
            { icon: Medal, value: pois.length, label: 'Stamps' },
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="rounded-md border border-limestone-300 bg-white/70 px-2 py-3 text-center">
              <Icon className="mx-auto size-4.5 text-accent-500" />
              <p className="mt-1 font-display text-xl font-semibold text-ink">{value}</p>
              <p className="text-[10px] font-bold tracking-wider text-ink-soft uppercase">{label}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleStart}
          className="mt-5 rounded-md border border-limestone-300 bg-white p-5 shadow-[0_10px_30px_-18px_rgb(21_50_74/0.45)]"
        >
          {returning ? (
            <div className="flex items-center gap-4">
              <div className="grid size-14 shrink-0 place-items-center rounded-md bg-ink font-display text-2xl font-semibold text-white">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-wider text-ink-soft uppercase">Welcome back</p>
                <p className="truncate font-display text-xl font-semibold text-ink">{profile.name}</p>
                <p className="text-xs text-ink-soft">
                  {level.title} · {totalPoints} pts · {completedCount}/{pois.length} places
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-sm px-2 py-1 text-xs font-bold text-accent-600 hover:bg-accent-500/10"
              >
                Edit
              </button>
            </div>
          ) : (
            <>
              <label htmlFor="explorer-name" className="text-[11px] font-bold tracking-wider text-ink-soft uppercase">
                Explorer name
              </label>
              <input
                id="explorer-name"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 24))}
                placeholder="e.g. Giulia"
                autoComplete="nickname"
                className="mt-1.5 w-full rounded-sm border border-limestone-300 bg-limestone-100 px-3.5 py-2.5 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-soft/60 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/25 focus:outline-none"
              />

              <p className="mt-4 text-[11px] font-bold tracking-wider text-ink-soft uppercase">Join a team</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {TEAMS.map((t) => {
                  const active = t.id === team;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTeam(t.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-sm border px-3 py-2.5 text-left transition ${
                        active ? 'border-ink bg-ink text-white' : 'border-limestone-300 bg-limestone-50 text-ink hover:border-accent-400'
                      }`}
                    >
                      <span className="h-6 w-1 shrink-0" style={{ background: t.color }} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{t.name}</span>
                        <span className={`block truncate text-[11px] ${active ? 'text-white/70' : 'text-ink-soft'}`}>{t.motto}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="group mt-5 flex w-full items-center justify-center gap-2 rounded-sm bg-accent-500 py-3.5 font-display text-lg font-semibold text-white shadow-[0_8px_20px_-10px_rgb(27_127_142/0.8)] transition hover:bg-accent-600 active:translate-y-px disabled:opacity-70"
          >
            {returning ? 'Continue Quest' : 'Start Quest'}
            <ArrowRight className="size-5 transition group-hover:translate-x-1" />
          </button>
        </form>

        <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-semibold text-ink-soft">
          <li className="inline-flex items-center gap-1">
            <WifiOff className="size-3.5" /> Plays offline
          </li>
          <li className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> GPS or demo mode
          </li>
          <li className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3.5" /> Progress stays on your device
          </li>
        </ul>
      </main>
    </div>
  );
}
