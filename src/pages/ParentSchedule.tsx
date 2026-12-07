import { useState, useEffect } from 'react'
import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { Calendar, Clock, MapPin, User } from 'lucide-react'

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function ParentSchedule() {
  const { school } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, CURRENT_YEAR } = useParentData()
  const [view, setView] = useState<'week' | 'day'>('week')
  const [selectedDay, setSelectedDay] = useState('Lundi')
  const [schedule, setSchedule] = useState<any[]>([])

  const child = kids.find(k => k.id === selectedChildId)
  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  useEffect(() => {
    if (!school || !child) return
    ;(async () => {
      const { data } = await supabase
        .from('schedule_entries')
        .select('*')
        .eq('school_id', school.id)
        .eq('academic_year', CURRENT_YEAR)
        .eq('class_name', child.class_name)
        .order('start_time', { ascending: true })
      setSchedule(data ?? [])
    })()
  }, [school, child, CURRENT_YEAR])

  const daySchedule = (day: string) => schedule.filter(s => s.day_of_week === day)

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

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Emploi du temps</h1>
          <p className="text-sm text-slate-500">{child.first_name} {child.last_name} — {child.class_name}</p>
        </div>
        <div className="flex bg-slate-100 rounded-xl p-1">
          <button onClick={() => setView('week')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${view === 'week' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Semaine</button>
          <button onClick={() => setView('day')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${view === 'day' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Journée</button>
        </div>
      </div>

      {schedule.length === 0 ? (
        <div className="card p-8 text-center">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">L'emploi du temps n'a pas encore été publié.</p>
        </div>
      ) : view === 'week' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DAYS.map(day => {
            const courses = daySchedule(day)
            if (courses.length === 0) return null
            return (
              <div key={day} className="card overflow-hidden">
                <div className="px-4 py-2.5 bg-brand-50 border-b border-brand-100">
                  <p className="text-sm font-bold text-brand-800">{day}</p>
                </div>
                <div className="divide-y divide-slate-50">
                  {courses.map(c => (
                    <div key={c.id} className="p-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                        <Clock className="w-3.5 h-3.5" />
                        {c.start_time?.slice(0, 5)} — {c.end_time?.slice(0, 5)}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{c.subject_name}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        {c.teacher_name && <span className="flex items-center gap-1"><User className="w-3 h-3" /> {c.teacher_name}</span>}
                        {c.room && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.room}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Day selector */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {DAYS.map(d => (
              <button key={d} onClick={() => setSelectedDay(d)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${d === selectedDay ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                {d.slice(0, 3)}
              </button>
            ))}
          </div>
          <div className="card overflow-hidden">
            {daySchedule(selectedDay).length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">Aucun cours ce jour.</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {daySchedule(selectedDay).map(c => (
                  <div key={c.id} className="flex items-center gap-4 p-4">
                    <div className="text-center shrink-0">
                      <p className="text-sm font-bold text-brand-600">{c.start_time?.slice(0, 5)}</p>
                      <p className="text-[10px] text-slate-400">{c.end_time?.slice(0, 5)}</p>
                    </div>
                    <div className="w-px h-10 bg-slate-200" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800">{c.subject_name}</p>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                        {c.teacher_name && <span>{c.teacher_name}</span>}
                        {c.room && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.room}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
