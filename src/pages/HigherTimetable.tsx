import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CalendarDays, Plus, X, AlertTriangle } from 'lucide-react'

type TeachingUnit = { id: string; code: string; name: string }
type Teacher = { id: string; first_name: string; last_name: string }
type Room = { id: string; name: string }
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type TimetableEntry = {
  id: string; teaching_unit_id: string | null; teacher_id: string | null; room_id: string | null;
  program_id: string | null; level_id: string | null; day_of_week: string; start_time: string; end_time: string
}

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function HigherTimetable() {
  const { user } = useAuth()
  const [entries, setEntries] = useState<TimetableEntry[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [tRes, uRes, teRes, rRes, pRes, lRes] = await Promise.all([
      supabase.from('timetables_higher').select('*').eq('school_id', school.id).order('day_of_week'),
      supabase.from('teaching_units').select('id, code, name').eq('school_id', school.id),
      supabase.from('teachers').select('id, first_name, last_name').eq('school_id', school.id),
      supabase.from('rooms').select('id, name').eq('school_id', school.id),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id),
    ])
    setEntries(tRes.data ?? [])
    setUnits(uRes.data ?? [])
    setTeachers(teRes.data ?? [])
    setRooms(rRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const checkConflict = (e: typeof form): string | null => {
    for (const entry of entries) {
      if (entry.day_of_week !== e.day_of_week) continue
      if (e.start_time < entry.end_time && e.end_time > entry.start_time) {
        if (entry.teacher_id === e.teacher_id && e.teacher_id) return 'Cet enseignant a déjà un cours à cet horaire'
        if (entry.room_id === e.room_id && e.room_id) return 'Cette salle est déjà occupée à cet horaire'
      }
    }
    return null
  }

  const save = async () => {
    setSaving(true); setError(''); setConflict('')
    if (!schoolId) { setSaving(false); return }
    const c = checkConflict(form)
    if (c) { setConflict(c); setSaving(false); return }
    const { error: e } = await supabase.from('timetables_higher').insert({
      school_id: schoolId,
      teaching_unit_id: form.teaching_unit_id || null,
      teacher_id: form.teacher_id || null,
      room_id: form.room_id || null,
      program_id: form.program_id || null,
      level_id: form.level_id || null,
      day_of_week: form.day_of_week ?? 'Lundi',
      start_time: form.start_time ?? '08:00',
      end_time: form.end_time ?? '10:00',
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    await supabase.from('timetables_higher').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div><span className="page-kicker">Enseignement supérieur</span><h1 className="page-heading mt-1">Emploi du temps</h1><p className="text-sm text-slate-500 mt-1">Planning hebdomadaire des cours</p></div>
        <button onClick={() => { setError(''); setConflict(''); setForm({ teaching_unit_id: '', teacher_id: '', room_id: '', program_id: '', level_id: '', day_of_week: 'Lundi', start_time: '08:00', end_time: '10:00' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Créneau</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}
      {conflict && <div className="card p-3 border-warning-200 bg-warning-50 text-sm text-warning-700 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {conflict}</div>}

      {entries.length === 0 ? (
        <div className="empty-state card p-8"><CalendarDays className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun créneau créé</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.map(day => {
            const dayEntries = entries.filter(e => e.day_of_week === day)
            if (dayEntries.length === 0) return null
            return (
              <div key={day} className="card p-4">
                <p className="section-title text-sm mb-3">{day}</p>
                <div className="space-y-2">
                  {dayEntries.sort((a, b) => a.start_time.localeCompare(b.start_time)).map(e => {
                    const u = units.find(uu => uu.id === e.teaching_unit_id)
                    const t = teachers.find(tt => tt.id === e.teacher_id)
                    const r = rooms.find(rr => rr.id === e.room_id)
                    return (
                      <div key={e.id} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                        <div className="text-xs font-mono text-brand-600 font-bold mt-0.5 w-20 shrink-0">{e.start_time}—{e.end_time}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{u?.name ?? '—'}</p>
                          <p className="text-xs text-slate-400">{t ? `${t.first_name} ${t.last_name}` : '—'} {r ? `· ${r.name}` : ''}</p>
                        </div>
                        <button onClick={() => remove(e.id)} className="text-slate-300 hover:text-danger-500"><X className="w-4 h-4" /></button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouveau créneau</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">UE</label><select className="input" value={form.teaching_unit_id} onChange={e => setForm({ ...form, teaching_unit_id: e.target.value })}><option value="">—</option>{units.map(u => <option key={u.id} value={u.id}>{u.code} — {u.name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Enseignant</label><select className="input" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}><option value="">—</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}</select></div>
                <div><label className="label">Salle</label><select className="input" value={form.room_id} onChange={e => setForm({ ...form, room_id: e.target.value })}><option value="">—</option>{rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              </div>
              <div><label className="label">Jour</label><select className="input" value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>{DAYS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Début</label><input type="time" className="input" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
                <div><label className="label">Fin</label><input type="time" className="input" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
              </div>
              <button onClick={save} disabled={saving} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
