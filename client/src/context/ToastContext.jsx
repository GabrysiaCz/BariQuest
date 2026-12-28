import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, CloudUpload, Info, MapPin, WifiOff, X } from 'lucide-react';

const ToastContext = createContext(null);

const VARIANTS = {
  success: { icon: CircleCheck, bar: 'bg-olive-500', iconClass: 'text-olive-600' },
  info: { icon: Info, bar: 'bg-sea-500', iconClass: 'text-sea-600' },
  warning: { icon: CircleAlert, bar: 'bg-gold-500', iconClass: 'text-gold-600' },
  offline: { icon: WifiOff, bar: 'bg-rust-500', iconClass: 'text-rust-600' },
  sync: { icon: CloudUpload, bar: 'bg-sea-500', iconClass: 'text-sea-600' },
  arrival: { icon: MapPin, bar: 'bg-accent-500', iconClass: 'text-accent-600' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    ({ title, message, variant = 'info', duration = 3800 }) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((list) => [...list.slice(-2), { id, title, message, variant }]);
      if (duration > 0) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const clear = useCallback(() => setToasts([]), []);

  const value = useMemo(() => ({ show, dismiss, clear }), [show, dismiss, clear]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[1400] flex flex-col items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+6.25rem)]"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const v = VARIANTS[toast.variant] ?? VARIANTS.info;
          const Icon = v.icon;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto relative flex w-full max-w-sm animate-toast-in items-start gap-2.5 border border-ink bg-limestone-50 py-2.5 pr-1.5 pl-4 shadow-[3px_3px_0_rgb(35_32_27/0.2)]"
              role="status"
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${v.bar}`} />
              <Icon className={`mt-0.5 size-4.5 shrink-0 ${v.iconClass}`} strokeWidth={2.2} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[15px] font-semibold text-ink">{toast.title}</p>
                {toast.message && <p className="mt-0.5 text-xs leading-snug text-ink-soft">{toast.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="grid size-7 place-items-center rounded-sm text-ink-soft hover:bg-ink/5 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
