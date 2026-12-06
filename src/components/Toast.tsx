import { useState, useEffect } from 'react'
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'warning' | 'info'
export type Toast = { id: number; type: ToastType; message: string }

let toastId = 0
const listeners: ((t: Toast) => void)[] = []

export const showToast = (type: ToastType, message: string) => {
  const t = { id: ++toastId, type, message }
  listeners.forEach(l => l(t))
}

const icons = { success: CheckCircle2, error: XCircle, warning: AlertCircle, info: Info }
const tones = {
  success: 'bg-success-50 border-success-200 text-success-800',
  error: 'bg-danger-50 border-danger-200 text-danger-800',
  warning: 'bg-warning-50 border-warning-200 text-warning-800',
  info: 'bg-info-50 border-info-200 text-info-800',
}
const iconColors = {
  success: 'text-success-500',
  error: 'text-danger-500',
  warning: 'text-warning-500',
  info: 'text-info-500',
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const listener = (t: Toast) => {
      setToasts(prev => [...prev, t])
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 4000)
    }
    listeners.push(listener)
    return () => { const i = listeners.indexOf(listener); if (i >= 0) listeners.splice(i, 1) }
  }, [])

  return (
    <div className="fixed bottom-4 right-4 z-[100] space-y-2 max-w-sm">
      {toasts.map(t => {
        const Icon = icons[t.type]
        return (
          <div key={t.id} className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-card animate-slide-in ${tones[t.type]}`}>
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColors[t.type]}`} />
            <p className="text-sm font-medium flex-1">{t.message}</p>
            <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
