import { CheckCircle2, Info, X, XCircle } from 'lucide-react'

import { useToast } from '../../hooks/useToast'

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast()

  return (
    <div aria-live="polite" className="fixed right-4 top-4 z-50 w-[calc(100%-2rem)] max-w-sm">
      {toasts.map((toast) => {
        const Icon = icons[toast.kind]
        return (
          <div
            key={toast.id}
            className="mb-3 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
          >
            <Icon
              className={`mt-0.5 h-5 w-5 ${
                toast.kind === 'error'
                  ? 'text-red-600'
                  : toast.kind === 'success'
                    ? 'text-teal-600'
                    : 'text-sky-600'
              }`}
            />
            <p className="flex-1 text-sm text-slate-700">{toast.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
