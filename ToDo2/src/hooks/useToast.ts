/**
 * Toast context and hook.
 *
 * The provider owns the toast list and auto-dismiss timers; consumers call
 * `pushToast` / `dismissToast`. Keeping the API in a context lets any layer
 * (hooks or components) surface a message without prop-drilling.
 */

import { createContext, useContext } from 'react';

export type ToastKind = 'success' | 'error';

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}

export interface ToastApi {
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

/** Access the toast API; must be used inside a `ToastProvider`. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
