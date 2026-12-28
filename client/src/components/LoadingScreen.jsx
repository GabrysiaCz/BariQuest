import { Compass, TriangleAlert } from 'lucide-react';

export default function LoadingScreen({ error }) {
  return (
    <div className="paper-texture flex h-full flex-col items-center justify-center gap-5 p-8 text-center">
      {error ? (
        <>
          <span className="grid size-14 place-items-center border border-rust-500 text-rust-600">
            <TriangleAlert className="size-8" />
          </span>
          <p className="max-w-xs text-sm text-ink">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-sm bg-ink px-5 py-2.5 text-sm font-bold text-limestone-50"
          >
            Try again
          </button>
        </>
      ) : (
        <>
          <span className="grid size-14 place-items-center rounded-full border-2 border-ink text-accent-500">
            <Compass className="size-9 animate-spin [animation-duration:3s]" />
          </span>
          <div>
            <p className="font-display text-3xl font-semibold">Bari<span className="text-accent-500 italic">Quest</span></p>
            <p className="mt-1 text-sm text-ink-soft italic font-display">Preparing the map of Bari Vecchia…</p>
          </div>
        </>
      )}
    </div>
  );
}
