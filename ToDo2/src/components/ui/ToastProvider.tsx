/**
 * ToastProvider: owns the toast list, auto-dismiss timers, and the viewport
 * that renders toasts with Framer Motion (respecting reduced motion).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ToastContext } from '../../hooks/useToast';
import type { Toast, ToastKind } from '../../hooks/useToast';
import { AlertIcon, CheckIcon, CloseIcon } from './icons';

let toastSequence = 0;

/** How long each kind of toast stays on screen before auto-dismissing. */
const AUTO_DISMISS_MS: Record<ToastKind, number> = {
  success: 3500,
  error: 5000,
};

const MAX_TOASTS = 3;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, message: string) => {
      const id = `toast-${++toastSequence}`;
      setToasts((prev) => {
        const next = [...prev, { id, kind, message }];
        // Drop the oldest toasts beyond the cap and clear their timers.
        const dropped = next.slice(0, Math.max(0, next.length - MAX_TOASTS));
        for (const toast of dropped) {
          const timer = timers.current.get(toast.id);
          if (timer !== undefined) {
            clearTimeout(timer);
            timers.current.delete(toast.id);
          }
        }
        return next.slice(-MAX_TOASTS);
      });
      const timer = setTimeout(() => dismissToast(id), AUTO_DISMISS_MS[kind]);
      timers.current.set(id, timer);
    },
    [dismissToast],
  );

  // Clear any pending timers when the provider unmounts.
  useEffect(() => {
    const timersRef = timers.current;
    return () => {
      for (const timer of timersRef.values()) {
        clearTimeout(timer);
      }
      timersRef.clear();
    };
  }, []);

  const api = useMemo(
    () => ({ pushToast, dismissToast }),
    [pushToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-label="الإشعارات"
      aria-live="polite"
      role="region"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:items-end"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            role="status"
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border bg-zinc-900 px-4 py-3 text-sm shadow-lg ${
              toast.kind === 'success'
                ? 'border-emerald-500/40 text-zinc-100'
                : 'border-rose-500/40 text-zinc-100'
            }`}
          >
            <span className="shrink-0" aria-hidden="true">
              {toast.kind === 'success' ? (
                <CheckIcon className="h-5 w-5 text-emerald-400" />
              ) : (
                <AlertIcon className="h-5 w-5 text-rose-400" />
              )}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="إغلاق"
              className="shrink-0 rounded-md p-1 text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:ring-violet-500"
            >
              <CloseIcon />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}


