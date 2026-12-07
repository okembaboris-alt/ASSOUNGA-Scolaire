import { useState, useEffect } from 'react'
import { useAuth } from '../lib/auth'
import { useParentData } from '../lib/parentData'
import { supabase, ParentAnnouncement } from '../lib/supabase'
import { Megaphone, Pin, Calendar } from 'lucide-react'
import { formatDateTime } from '../lib/format'

const categoryLabels: Record<string, string> = {
  general: 'Général',
  meeting: 'Réunion',
  holiday: 'Vacances',
  exam: 'Examen',
  event: 'Événement',
  schedule: 'Horaires',
  important: 'Important',
}

const categoryColors: Record<string, string> = {
  general: 'bg-slate-100 text-slate-600',
  meeting: 'bg-brand-100 text-brand-700',
  holiday: 'bg-emerald-100 text-emerald-700',
  exam: 'bg-amber-100 text-amber-700',
  event: 'bg-sky-100 text-sky-700',
  schedule: 'bg-purple-100 text-purple-700',
  important: 'bg-red-100 text-red-700',
}

export default function ParentAnnouncements() {
  const { school } = useAuth()
  const [announcements, setAnnouncements] = useState<ParentAnnouncement[]>([])

  useEffect(() => {
    if (!school) return
    ;(async () => {
      const { data } = await supabase
        .from('parent_announcements')
        .select('*')
        .eq('school_id', school.id)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
      setAnnouncements((data ?? []) as ParentAnnouncement[])
    })()
  }, [school])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">Actualités & Annonces</h1>
        <p className="text-sm text-slate-500">Les informations de l'établissement</p>
      </div>

      {announcements.length === 0 ? (
        <div className="card p-8 text-center">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Aucune annonce publiée pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map(a => (
            <div key={a.id} className="card p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="text-sm font-semibold text-slate-900">{a.title}</h2>
                    <span className={`badge text-[10px] ${categoryColors[a.category] ?? categoryColors.general}`}>
                      {categoryLabels[a.category] ?? a.category}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{a.content}</p>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDateTime(a.created_at)}</span>
                    {a.created_by_name && <span>Par {a.created_by_name}</span>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
