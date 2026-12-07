import { useEffect, useState, FormEvent } from 'react'
import { Plus, X, CalendarDays, Loader2, Trash2, Printer, Pencil } from 'lucide-react'
import { supabase, School, Teacher, ScheduleSlot } from '../lib/supabase'
import { useAuth } from '../lib/auth'

const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const
const timeSlots = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']

const empty: Omit<ScheduleSlot, 'id' | 'school_id' | 'created_at'> = {
  class_name: '', subject_name: '', teacher_id: null, day_of_week: 'Lundi', start_time: '08:00', end_time: '10:00', room: '',
}

export default function Schedule() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [slots, setSlots] = useState<ScheduleSlot[]>([])
  const [classes, setClasses] = useState<string[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<ScheduleSlot | null>(null)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [tc, sl, st] = await Promise.all([
      supabase.from('teachers').select('*').eq('school_id', s.id).eq('status', 'active').order('last_name'),
      supabase.from('schedule_slots').select('*').eq('school_id', s.id).order('start_time'),
      supabase.from('students').select('class_name').eq('school_id', s.id),
    ])
    setTeachers(tc.data as Teacher[])
    setSlots(sl.data as ScheduleSlot[])
    const cls = Array.from(new Set((st.data ?? []).map(x => x.class_name).filter(Boolean))).sort()
    setClasses(cls)
    if (cls[0]) setSelectedClass(cls[0])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const teacherName = (id: string | null) => {
    if (!id) return null
    const t = teachers.find(x => x.id === id)
    return t ? `${t.first_name[0]}. ${t.last_name}` : null
  }

  const classSlots = slots.filter(s => s.class_name === selectedClass)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    if (editing) {
      const { error: updError } = await supabase.from('schedule_slots').update({ ...form }).eq('id', editing.id)
      if (updError) { setError(updError.message); setSaving(false); return }
    } else {
      const { error: insError } = await supabase.from('schedule_slots').insert({ ...form, school_id: school.id })
      if (insError) { setError(insError.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); setForm(empty); setEditing(null); load()
  }

  const openEdit = (s: ScheduleSlot) => {
    setEditing(s)
    setForm({ class_name: s.class_name, subject_name: s.subject_name, teacher_id: s.teacher_id, day_of_week: s.day_of_week, start_time: s.start_time, end_time: s.end_time, room: s.room })
    setShowForm(true)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce créneau ?')) return
    await supabase.from('schedule_slots').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Emploi du temps</h1>
          <p className="text-slate-500 text-sm">{school.name}</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select className="input w-auto" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {classes.length === 0 ? <option value="">— Aucune classe —</option> : classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button onClick={() => { setEditing(null); setForm({ ...empty, class_name: selectedClass }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Créneau</button>
          <button onClick={() => window.print()} className="btn-ghost"><Printer className="w-4 h-4" /> Imprimer</button>
        </div>
      </div>

      {!selectedClass && classes.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <CalendarDays className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Ajoutez d'abord des élèves avec une classe pour générer un emploi du temps.
        </div>
      ) : (
        <div className="card overflow-x-auto print:shadow-none print:border-0">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-brand-50 text-brand-700 text-xs uppercase">
              <tr>
                <th className="text-left px-3 py-3 font-semibold w-20">Horaire</th>
                {days.map(d => <th key={d} className="text-left px-3 py-3 font-semibold">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {timeSlots.slice(0, -1).map((hour, i) => {
                const next = timeSlots[i + 1]
                return (
                  <tr key={hour} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-xs text-slate-400 font-medium whitespace-nowrap">{hour}–{next}</td>
                    {days.map(day => {
                      const slot = classSlots.find(s => s.day_of_week === day && s.start_time === hour)
                      return (
                        <td key={day} className="px-2 py-2 align-top">
                          {slot ? (
                            <div className="rounded-lg bg-brand-600 text-white p-2.5 group relative">
                              <p className="font-semibold text-sm">{slot.subject_name}</p>
                              {teacherName(slot.teacher_id) && <p className="text-xs text-brand-100 mt-0.5">{teacherName(slot.teacher_id)}</p>}
                              <p className="text-xs text-brand-200 mt-0.5">{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} {slot.room && `· ${slot.room}`}</p>
                              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition flex gap-1 print:hidden">
                                <button onClick={() => openEdit(slot)} className="text-white/80 hover:text-white"><Pencil className="w-3.5 h-3.5" /></button>
                                <button onClick={() => remove(slot.id)} className="text-white/80 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full min-h-[3rem] rounded-lg bg-slate-50 border border-dashed border-slate-200 hover:bg-slate-100 transition cursor-pointer print:hidden"
                              onClick={() => { setForm({ ...empty, class_name: selectedClass, day_of_week: day, start_time: hour, end_time: next }); setShowForm(true) }} />
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><CalendarDays className="w-5 h-5 text-brand-600" /> {editing ? 'Modifier le créneau' : 'Nouveau créneau'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-xl px-3 py-2 sm:col-span-2">{error}</div>}
              <div><label className="label">Classe *</label><input className="input" required value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} placeholder="6ème A" /></div>
              <div><label className="label">Matière *</label><input className="input" required value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value })} placeholder="Mathématiques" /></div>
              <div className="sm:col-span-2"><label className="label">Enseignant</label>
                <select className="input" value={form.teacher_id ?? ''} onChange={e => setForm({ ...form, teacher_id: e.target.value || null })}>
                  <option value="">— Non assigné —</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name} — {t.subjects || 'sans matière'}</option>)}
                </select>
              </div>
              <div><label className="label">Jour</label><select className="input" value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value as any })}>
                {days.map(d => <option key={d}>{d}</option>)}<option value="Dimanche">Dimanche</option>
              </select></div>
              <div><label className="label">Salle</label><input className="input" value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} placeholder="Salle 12" /></div>
              <div><label className="label">Début</label><select className="input" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })}>
                {timeSlots.slice(0, -1).map(t => <option key={t} value={t}>{t}</option>)}
              </select></div>
              <div><label className="label">Fin</label><select className="input" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })}>
                {timeSlots.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
              </select></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? 'Modifier' : 'Ajouter'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
