import { Map as MapIcon, ScrollText, UserRound } from 'lucide-react';
import { useGame } from '../context/GameContext';

const TABS = [
  { id: 'map', label: 'Map', icon: MapIcon },
  { id: 'missions', label: 'Places', icon: ScrollText },
  { id: 'profile', label: 'Passport', icon: UserRound },
];

export default function BottomNav({ active, onChange }) {
  const { completedCount, pois, availableHere } = useGame();

  return (
    <nav className="paper-texture relative z-[1100] shrink-0 border-t border-ink pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-3 divide-x divide-ink/15">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex w-full items-center justify-center gap-2 py-3 text-[13px] transition ${
                  isActive ? 'font-bold text-ink' : 'font-medium text-ink-soft hover:text-ink'
                }`}
              >
                {isActive && <span className="absolute inset-x-5 top-0 h-[3px] bg-accent-500" />}
                <Icon className="size-4.5" strokeWidth={isActive ? 2.2 : 1.8} />
                {label}
                {id === 'missions' && (
                  <span
                    className={`rounded-sm px-1 text-[10px] leading-4 font-bold tabular-nums ${
                      availableHere ? 'bg-accent-500 text-white' : 'bg-ink/10 text-ink-soft'
                    }`}
                  >
                    {completedCount}/{pois.length}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
