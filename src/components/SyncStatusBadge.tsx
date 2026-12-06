import { useEffect, useState } from 'react'
import { Wifi, WifiOff, AlertTriangle, Loader2 } from 'lucide-react'
import { onSyncStatus, syncNow, type SyncStatus } from '../lib/repository'

const STATUS_META: Record<SyncStatus, { label: string; cls: string; icon: typeof Wifi }> = {
  synced: { label: 'En ligne — Synchronisé', cls: 'bg-success-50 text-success-700 border-success-200', icon: Wifi },
  offline: { label: 'Hors ligne — Sauvegarde locale', cls: 'bg-warning-50 text-warning-700 border-warning-200', icon: WifiOff },
  syncing: { label: 'Synchronisation en cours…', cls: 'bg-brand-50 text-brand-700 border-brand-200', icon: Loader2 },
  error: { label: 'Problème de synchronisation', cls: 'bg-danger-50 text-danger-700 border-danger-200', icon: AlertTriangle },
}

export default function SyncStatusBadge() {
  const [status, setStatus] = useState<SyncStatus>('synced')
  const [pending, setPending] = useState(0)

  useEffect(() => onSyncStatus((s, p) => { setStatus(s); setPending(p) }), [])

  useEffect(() => {
    const goOnline = () => { void syncNow() }
    window.addEventListener('online', goOnline)
    return () => window.removeEventListener('online', goOnline)
  }, [])

  const meta = STATUS_META[status]
  const Icon = meta.icon

  return (
    <div className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${meta.cls}`}>
      <Icon className={`w-3.5 h-3.5 ${status === 'syncing' ? 'animate-spin' : ''}`} />
      <span>{meta.label}</span>
      {pending > 0 && status !== 'syncing' && (
        <span className="rounded-full bg-white/70 px-1.5 text-[10px] font-bold">{pending} en attente</span>
      )}
      {(status === 'error' || (pending > 0 && status === 'synced')) && (
        <button onClick={() => void syncNow()} className="ml-1 underline underline-offset-2 hover:opacity-80" title="Forcer la synchronisation">
          Réessayer
        </button>
      )}
    </div>
  )
}
