import { createContext } from 'react'

export type ToastKind = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  message: string
  kind: ToastKind
}

export interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void
  dismissToast: (id: number) => void
  toasts: Toast[]
}

export const ToastContext = createContext<ToastContextValue | null>(null)
