import { createContext, useContext } from 'react'

type ToastKind = 'info' | 'success' | 'error'

export type ToastInput = {
  kind?: ToastKind
  message: string
}

export type ToastContextValue = {
  push: (input: ToastInput) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
