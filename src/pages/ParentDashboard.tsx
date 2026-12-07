import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { Link } from 'react-router-dom'
import { Users, TrendingUp, Clock, Wallet, Bell, AlertTriangle, Calendar, FileText, ArrowRight, GraduationCap } from 'lucide-react'
import { initials, formatXAF, greeting } from '../lib/format'
import { formatGrade, appreciation } from '../lib/grades'

export default function ParentDashboard() {
  const { profile } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, notifications, childAverage, CURRENT_YEAR } = useParentData()

  const selectedChild = kids.find(k => k.id === selectedChildId)
  const avg = childAverage()
  const absences = childData?.attendance.filter(a => a.status === 'absent' && !a.note?.toLowerCase().includes('justif')).length ?? 0
  const lates = childData?.attendance.filter(a => a.status === 'late').length ?? 0
  const totalPaid = childData?.payments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0) ?? 0
  const unreadNotifs = notifications.filter(n => !n.is_read)

  // Smart alerts
  const alerts: { type: 'success' | 'warning' | 'info'; icon: any; text: string }[] = []
  if (childData) {
    const unjustified = childData.attendance.filter(a => a.status === 'absent')
    if (unjustified.length > 0) {
      alerts.push({ type: 'warning', icon: AlertTriangle, text: `${unjustified.length} absence(s) non justifiée(s)` })
    }
    if (avg !== null && avg > 0) {
      alerts.push({ type: 'success', icon: TrendingUp, text: `Moyenne actuelle de ${selectedChild?.first_name}: ${formatGrade(avg)}/20` })
    }
    const recentNotifs = unreadNotifs.slice(0, 1)
    if (recentNotifs.length > 0) {
      alerts.push({ type: 'info', icon: Bell, text: recentNotifs[0].title })
    }
  }

  const kpis = [
    { label: 'Enfants', value: String(kids.length), icon: Users, color: 'bg-brand-50 text-brand-600' },
    { label: 'Moyenne', value: avg !== null && avg > 0 ? `${formatGrade(avg)}/20` : '—', icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Absences', value: String(absences), icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Payé', value: formatXAF(totalPaid), icon: Wallet, color: 'bg-sky-50 text-sky-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {greeting()}, {profile?.full_name?.split(' ')[0] ?? 'Parent'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">Bienvenue dans votre espace parent — Année {CURRENT_YEAR}</p>
      </div>

      {/* Child selector pills */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button
              key={k.id}
              onClick={() => setSelectedChildId(k.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white shadow-soft' : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-300'}`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${k.id === selectedChildId ? 'bg-white/20' : 'bg-brand-50 text-brand-600'}`}>
                {initials(k.first_name, k.last_name)}
              </div>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((kpi, i) => (
          <div key={i} className="card p-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${kpi.color}`}>
              <kpi.icon className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{kpi.label}</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 truncate">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Smart alerts */}
      {alerts.length > 0 && (
        <div className="card p-5">
          <h2 className="section-title text-sm mb-3">À retenir</h2>
          <div className="space-y-2.5">
            {alerts.map((a, i) => (
              <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${a.type === 'success' ? 'bg-emerald-50' : a.type === 'warning' ? 'bg-amber-50' : 'bg-sky-50'}`}>
                <a.icon className={`w-5 h-5 shrink-0 mt-0.5 ${a.type === 'success' ? 'text-emerald-600' : a.type === 'warning' ? 'text-amber-600' : 'text-sky-600'}`} />
                <p className="text-sm text-slate-700">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected child overview */}
      {selectedChild && (
        <div className="card p-5">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-lg font-bold shrink-0">
              {initials(selectedChild.first_name, selectedChild.last_name)}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-slate-900">{selectedChild.first_name} {selectedChild.last_name}</h2>
              <p className="text-sm text-slate-500">{selectedChild.class_name} — {selectedChild.level_name}</p>
            </div>
            <Link to="/parent/child" className="text-sm text-brand-600 font-medium hover:underline shrink-0">Voir profil</Link>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-3 rounded-xl bg-slate-50">
              <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">Moyenne</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{avg !== null && avg > 0 ? formatGrade(avg) : '—'}</p>
              {avg !== null && avg > 0 && <p className={`text-[10px] mt-0.5 ${appreciation(avg).tone}`}>{appreciation(avg).label}</p>}
            </div>
            <div className="text-center p-3 rounded-xl bg-slate-50">
              <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">Absences</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{absences}</p>
            </div>
            <div className="text-center p-3 rounded-xl bg-slate-50">
              <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">Retards</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{lates}</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: '/parent/grades', label: 'Résultats', icon: GraduationCap, color: 'bg-brand-600' },
          { to: '/parent/finance', label: 'Finances', icon: Wallet, color: 'bg-emerald-600' },
          { to: '/parent/documents', label: 'Documents', icon: FileText, color: 'bg-sky-600' },
          { to: '/parent/appointments', label: 'Rendez-vous', icon: Calendar, color: 'bg-accent-600' },
        ].map((q, i) => (
          <Link key={i} to={q.to} className="card p-4 hover:shadow-card transition group">
            <div className={`w-10 h-10 rounded-xl ${q.color} text-white flex items-center justify-center mb-2`}>
              <q.icon className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">{q.label}</p>
            <div className="flex items-center gap-1 text-xs text-slate-400 mt-1 group-hover:text-brand-600 transition">
              Accéder <ArrowRight className="w-3 h-3" />
            </div>
          </Link>
        ))}
      </div>

      {/* Recent notifications */}
      {notifications.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title text-sm">Notifications récentes</h2>
            <Link to="/parent/notifications" className="text-xs text-brand-600 font-medium hover:underline">Tout voir</Link>
          </div>
          <div className="space-y-2">
            {notifications.slice(0, 4).map(n => (
              <div key={n.id} className={`flex items-start gap-3 p-3 rounded-lg ${n.is_read ? 'bg-slate-50' : 'bg-brand-50'}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${n.is_read ? 'bg-slate-200 text-slate-400' : 'bg-brand-100 text-brand-600'}`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${n.is_read ? 'text-slate-600' : 'font-semibold text-slate-800'}`}>{n.title}</p>
                  {n.message && <p className="text-xs text-slate-400 truncate">{n.message}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
