import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { initials, formatDate } from '../lib/format'
import { GraduationCap, Phone, MapPin, Calendar, Award, User } from 'lucide-react'

export default function ParentChildProfile() {
  const { school } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, CURRENT_YEAR } = useParentData()
  const child = kids.find(k => k.id === selectedChildId)

  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  const info = [
    { label: 'Matricule', value: child.registration_number || '—', icon: User },
    { label: 'Classe', value: child.class_name || '—', icon: GraduationCap },
    { label: 'Niveau', value: child.level_name || '—', icon: Award },
    { label: 'Date de naissance', value: child.birth_date ? formatDate(child.birth_date) : '—', icon: Calendar },
    { label: 'Année scolaire', value: CURRENT_YEAR, icon: Calendar },
    { label: 'Statut', value: child.status === 'active' ? 'Inscrit' : child.status, icon: User },
    { label: 'Établissement', value: school?.name ?? '—', icon: GraduationCap },
    { label: "Contact d'urgence", value: child.guardian_phone || '—', icon: Phone },
  ]

  return (
    <div className="space-y-5">
      {/* Child selector */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button key={k.id} onClick={() => setSelectedChildId(k.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-300'}`}>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      {/* Profile header */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <div className="w-20 h-20 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-2xl font-bold shrink-0">
            {initials(child.first_name, child.last_name)}
          </div>
          <div className="text-center sm:text-left flex-1">
            <h1 className="font-display text-xl font-bold text-slate-900">{child.first_name} {child.last_name}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{child.class_name} — {child.level_name}</p>
            <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
              <span className="badge bg-emerald-50 text-emerald-700">Inscrit</span>
              <span className="badge bg-brand-50 text-brand-700">{CURRENT_YEAR}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Info grid */}
      <div className="card p-5">
        <h2 className="section-title text-sm mb-4">Informations scolaires</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {info.map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
              <div className="w-9 h-9 rounded-lg bg-white text-slate-400 flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">{item.label}</p>
                <p className="text-sm font-medium text-slate-800 truncate">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
