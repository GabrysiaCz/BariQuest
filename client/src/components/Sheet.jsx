import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Sheet({ open, onClose, title, subtitle, children, heightClass = 'max-h-[88%]' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-[1200] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in cursor-default bg-ink/40"
      />
      <div
        className={`paper-texture relative flex animate-sheet-up flex-col overflow-hidden border-t-2 border-ink shadow-[0_-10px_30px_-12px_rgb(35_32_27/0.45)] ${heightClass}`}
      >
        <div className="rule-double mx-5 flex shrink-0 items-end gap-3 pt-4 pb-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[26px] leading-none font-semibold">{title}</h2>
            {subtitle && <p className="mt-1.5 text-xs text-ink-soft">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1.5 grid size-9 place-items-center rounded-sm text-ink hover:bg-ink/5"
            aria-label="Close panel"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] scrollbar-thin">
          {children}
        </div>
      </div>
    </div>
  );
}
