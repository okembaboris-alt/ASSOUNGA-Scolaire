import { useParentData } from '../lib/parentData'
import { Bell, CheckCheck, BellOff } from 'lucide-react'
import { formatDateTime } from '../lib/format'

const typeIcons: Record<string, any> = {
  grade: '📊',
  report: '📄',
  absence: '⏰',
  late: '🕐',
  payment: '💰',
  unpaid: '⚠️',
  convocation: '📨',
  appointment: '📅',
  announcement: '📢',
  document: '📑',
  schedule: '🗓️',
  info: '🔔',
}

export default function ParentNotifications() {
  const { notifications, markNotificationRead, markAllRead } = useParentData()

  const unread = notifications.filter(n => !n.is_read)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">{unread.length} non lue(s)</p>
        </div>
        {unread.length > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-sm flex items-center gap-2">
            <CheckCheck className="w-4 h-4" /> Marquer tout comme lu
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card p-8 text-center">
          <BellOff className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Aucune notification pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div
              key={n.id}
              className={`card p-4 flex items-start gap-3 cursor-pointer transition hover:shadow-card ${n.is_read ? 'opacity-70' : 'border-l-4 border-l-brand-500'}`}
              onClick={() => !n.is_read && markNotificationRead(n.id)}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-lg ${n.is_read ? 'bg-slate-100' : 'bg-brand-50'}`}>
                {typeIcons[n.type] ?? '🔔'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm ${n.is_read ? 'text-slate-600' : 'font-semibold text-slate-900'}`}>{n.title}</p>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0 mt-1.5" />}
                </div>
                {n.message && <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>}
                <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
