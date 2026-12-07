import { useEffect, useState, FormEvent } from 'react'
import {
  Plus, X, CalendarDays, Loader2, Trash2, Pencil, Clock,
  User, MapPin, BookOpen, Layers, Search, Filter, Users, XCircle,
  UserCheck, AlertCircle,
} from 'lucide-react'
import { supabase, School, Teacher, TeacherScheduleEntry, TeacherAuditLog, SchoolClass, Subject } from '../lib/supabase'
import { useAuth } from '../lib/auth'

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const
const TIME_SLOTS = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']

const LESSON_TYPES: Record<string, string> = {
  course: 'Cours', tp: 'TP', td: 'TD', exam: 'Examen', supervised_study: 'Étude dirigée',
}
const LESSON_COLORS: Record<string, string> = {
  course: 'bg-brand-600 text-white', tp: 'bg-info-600 text-white', td: 'bg-accent-600 text-white',
  exam: 'bg-danger-600 text-white', supervised_study: 'bg-warning-600 text-white',
}
const STATUS_LABELS: Record<string, string> = { scheduled: 'Programmé', cancelled: 'Annulé', replaced: 'Remplacé' }
const STATUS_TONES: Record<string, string> = { scheduled: 'bg-brand-100 text-brand-700', cancelled: 'bg-danger-100 text-danger-700', replaced: 'bg-info-100 text-info-700' }
const CANCEL_REASONS = ['Fermeture établissement', 'Activité scolaire', 'Absence des élèves', 'Décision direction', 'Problème technique', 'Autre']

const calcDuration = (start: string, end: string): number => {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return (eh * 60 + em) - (sh * 60 + sm)
}

type ViewMode = 'class' | 'teacher'

export default function TeacherSchedule() {
  const { user, profile } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [entries, setEntries] = useState<TeacherScheduleEntry[]>([])
  const [classes, setClasses] = useState<string[]>([])
  const [subjects, setSubjects] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<TeacherScheduleEntry | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('class')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [showCancel, setShowCancel] = useState<TeacherScheduleEntry | null>(null)
  const [showReplace, setShowReplace] = useState<TeacherScheduleEntry | null>(null)
  const [replaceTeacher, setReplaceTeacher] = useState('')
  const [replaceReason, setReplaceReason] = useState('')

  const emptyForm = {
    academic_year: '2026-2027', period_label: 'Trimestre 1', day_of_week: 'Lundi' as string,
    start_time: '08:00', end_time: '10:00', class_name: '', subject_name: '',
    teacher_id: '' as string, room: '', lesson_type: 'course' as string, notes: '',
  }
  const [form, setForm] = useState(emptyForm)

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [tc, en, clsData, subjData, stData] = await Promise.all([
      supabase.from('teachers').select('*').eq('school_id', s.id).eq('status', 'active').order('last_name'),
      supabase.from('teacher_schedule_entries').select('*').eq('school_id', s.id).order('start_time'),
      supabase.from('classes').select('name').eq('school_id', s.id).order('name'),
      supabase.from('subjects').select('name').eq('school_id', s.id).order('name'),
      supabase.from('students').select('class_name').eq('school_id', s.id),
    ])
    setTeachers(tc.data as Teacher[])
    setEntries(en.data as TeacherScheduleEntry[])
    const classNames = Array.from(new Set([
      ...((clsData.data as SchoolClass[] | null) ?? []).map(c => c.name),
      ...((stData.data ?? []) as { class_name: string }[]).map(x => x.class_name).filter(Boolean),
    ])).sort()
    setClasses(classNames)
    setSubjects(((subjData.data as Subject[] | null) ?? []).map(s => s.name))
    if (classNames[0] && !selectedClass) setSelectedClass(classNames[0])
    if (tc.data?.[0] && !selectedTeacher) setSelectedTeacher(tc.data[0].id)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const teacherName = (id: string | null) => {
    if (!id) return null
    const t = teachers.find(x => x.id === id)
    return t ? `${t.first_name} ${t.last_name}` : null
  }

  const filteredEntries = entries.filter(e => {
    if (e.status === 'cancelled' && !filterSubject) return true
    if (filterSubject && !e.subject_name.toLowerCase().includes(filterSubject.toLowerCase())) return false
    return true
  })

  const displayEntries = viewMode === 'class'
    ? filteredEntries.filter(e => e.class_name === selectedClass)
    : filteredEntries.filter(e => e.teacher_id === selectedTeacher)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const duration = calcDuration(form.start_time, form.end_time)
    if (duration <= 0) { setError('L\'heure de fin doit être après l\'heure de début'); setSaving(false); return }
    const payload = {
      ...form, teacher_id: form.teacher_id || null,
      planned_duration_min: duration, school_id: school.id,
    }
    if (editing) {
      const { error: er } = await supabase.from('teacher_schedule_entries').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
      await logAudit('update_schedule', editing.id, editing, payload)
    } else {
      const { error: er } = await supabase.from('teacher_schedule_entries').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); setForm(emptyForm); setEditing(null); load()
  }

  const logAudit = async (action: string, entityId: string, oldVal: unknown, newVal: unknown) => {
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action, entity_type: 'teacher_schedule', entity_id: entityId,
      old_value: oldVal as Record<string, unknown>, new_value: newVal as Record<string, unknown>,
    })
  }

  const openEdit = (e: TeacherScheduleEntry) => {
    setEditing(e)
    setForm({
      academic_year: e.academic_year, period_label: e.period_label, day_of_week: e.day_of_week,
      start_time: e.start_time.slice(0, 5), end_time: e.end_time.slice(0, 5),
      class_name: e.class_name, subject_name: e.subject_name,
      teacher_id: e.teacher_id ?? '', room: e.room, lesson_type: e.lesson_type, notes: e.notes,
    })
    setShowForm(true)
  }

  const remove = async (e: TeacherScheduleEntry) => {
    if (!confirm(`Supprimer le cours de ${e.subject_name} (${e.day_of_week} ${e.start_time}) ?`)) return
    await supabase.from('teacher_schedule_entries').delete().eq('id', e.id)
    await logAudit('delete_schedule', e.id, e, null)
    load()
  }

  const cancelCourse = async (reason: string) => {
    if (!showCancel) return
    await supabase.from('teacher_schedule_entries').update({ status: 'cancelled', cancel_reason: reason, updated_at: new Date().toISOString() }).eq('id', showCancel.id)
    await logAudit('cancel_course', showCancel.id, showCancel, { status: 'cancelled', cancel_reason: reason })
    setShowCancel(null); load()
  }

  const doReplace = async () => {
    if (!showReplace || !replaceTeacher) return
    await supabase.from('teacher_schedule_entries').update({ status: 'replaced', updated_at: new Date().toISOString() }).eq('id', showReplace.id)
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'replace_teacher', entity_type: 'teacher_schedule', entity_id: showReplace.id,
      old_value: { teacher_id: showReplace.teacher_id } as Record<string, unknown>,
      new_value: { replacement_teacher_id: replaceTeacher, reason: replaceReason } as Record<string, unknown>,
      reason: replaceReason,
    })
    setShowReplace(null); setReplaceTeacher(''); setReplaceReason(''); load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="page-kicker">Ressources humaines</span>
          <h1 className="page-heading mt-0.5">Emploi du temps enseignants</h1>
          <p className="text-slate-500 text-sm mt-1">{entries.length} cours programmés · {teachers.length} enseignant(s) · {school.name}</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ ...emptyForm, class_name: selectedClass, teacher_id: selectedTeacher }); setShowForm(true) }} className="btn-primary">
          <Plus className="w-4 h-4" /> Programmer un cours
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex bg-slate-100 rounded-xl p-1">
          <button onClick={() => setViewMode('class')} className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition ${viewMode === 'class' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
            <Layers className="w-4 h-4 inline mr-1.5" />Par classe
          </button>
          <button onClick={() => setViewMode('teacher')} className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition ${viewMode === 'teacher' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
            <User className="w-4 h-4 inline mr-1.5" />Par professeur
          </button>
        </div>
        {viewMode === 'class' ? (
          <select className="input w-auto" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {classes.length === 0 ? <option value="">— Aucune classe —</option> : classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        ) : (
          <select className="input w-auto" value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)}>
            {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
          </select>
        )}
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Filtrer par matière…" value={filterSubject} onChange={e => setFilterSubject(e.target.value)} />
        </div>
      </div>

      {displayEntries.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <CalendarDays className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Aucun cours programmé {viewMode === 'class' ? `pour ${selectedClass}` : 'pour cet enseignant'}.
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Jour</th>
                <th className="text-left px-4 py-3 font-semibold">Horaire</th>
                <th className="text-left px-4 py-3 font-semibold">Durée</th>
                <th className="text-left px-4 py-3 font-semibold">Matière</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Classe</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Enseignant</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Salle</th>
                <th className="text-left px-4 py-3 font-semibold">Type</th>
                <th className="text-left px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {DAYS.flatMap(day => displayEntries.filter(e => e.day_of_week === day)).map(e => (
                <tr key={e.id} className="border-t border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="px-4 py-3 font-medium text-slate-700">{e.day_of_week}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{e.start_time.slice(0, 5)} – {e.end_time.slice(0, 5)}</td>
                  <td className="px-4 py-3"><span className="inline-flex items-center gap-1 text-slate-600"><Clock className="w-3.5 h-3.5 text-slate-400" />{Math.floor(e.planned_duration_min / 60)}h{String(e.planned_duration_min % 60).padStart(2, '0')}</span></td>
                  <td className="px-4 py-3 font-medium text-slate-800">{e.subject_name}</td>
                  <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{e.class_name}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{teacherName(e.teacher_id) ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{e.room || '—'}</td>
                  <td className="px-4 py-3"><span className={`badge ${LESSON_COLORS[e.lesson_type] ?? 'bg-slate-100 text-slate-600'}`}>{LESSON_TYPES[e.lesson_type] ?? e.lesson_type}</span></td>
                  <td className="px-4 py-3"><span className={`badge ${STATUS_TONES[e.status]}`}>{STATUS_LABELS[e.status]}</span></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button onClick={() => openEdit(e)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Modifier"><Pencil className="w-4 h-4" /></button>
                      {e.status === 'scheduled' && <button onClick={() => setShowReplace(e)} className="p-1.5 rounded-lg hover:bg-info-50 text-info-600" title="Remplacer"><UserCheck className="w-4 h-4" /></button>}
                      {e.status === 'scheduled' && <button onClick={() => setShowCancel(e)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600" title="Annuler"><XCircle className="w-4 h-4" /></button>}
                      <button onClick={() => remove(e)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Weekly grid view */}
      {displayEntries.length > 0 && (
        <div className="card overflow-x-auto">
          <h3 className="section-title p-4 pb-2">Vue hebdomadaire</h3>
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-brand-50 text-brand-700 text-xs uppercase">
              <tr>
                <th className="text-left px-3 py-3 font-semibold w-20">Horaire</th>
                {DAYS.map(d => <th key={d} className="text-left px-3 py-3 font-semibold">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {TIME_SLOTS.slice(0, -1).map((hour, i) => {
                const next = TIME_SLOTS[i + 1]
                return (
                  <tr key={hour} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-xs text-slate-400 font-medium whitespace-nowrap">{hour}–{next}</td>
                    {DAYS.map(day => {
                      const slot = displayEntries.find(e => e.day_of_week === day && e.start_time.slice(0, 5) === hour)
                      return (
                        <td key={day} className="px-2 py-2 align-top">
                          {slot ? (
                            <div className={`rounded-lg p-2.5 group relative ${slot.status === 'cancelled' ? 'bg-danger-50 border border-danger-200' : LESSON_COLORS[slot.lesson_type] ?? 'bg-brand-600 text-white'}`}>
                              <p className="font-semibold text-sm">{slot.subject_name}</p>
                              <p className="text-xs mt-0.5 opacity-90">{slot.class_name}</p>
                              {teacherName(slot.teacher_id) && <p className="text-xs mt-0.5 opacity-75">{teacherName(slot.teacher_id)}</p>}
                              {slot.room && <p className="text-xs mt-0.5 opacity-75">{slot.room}</p>}
                              {slot.status === 'cancelled' && <p className="text-xs text-danger-600 font-medium mt-1">Annulé</p>}
                              {slot.status === 'replaced' && <p className="text-xs text-info-600 font-medium mt-1">Remplacé</p>}
                            </div>
                          ) : (
                            <div className="h-full min-h-[2.5rem] rounded-lg bg-slate-50 border border-dashed border-slate-200 hover:bg-slate-100 transition cursor-pointer"
                              onClick={() => { setForm({ ...emptyForm, day_of_week: day, start_time: hour, end_time: next, class_name: selectedClass, teacher_id: selectedTeacher }); setShowForm(true) }} />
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

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><CalendarDays className="w-5 h-5 text-brand-600" /> {editing ? 'Modifier le cours' : 'Programmer un cours'}</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 flex-1 mx-4">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              <div><label className="label">Année scolaire</label><input className="input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} /></div>
              <div><label className="label">Période</label><select className="input" value={form.period_label} onChange={e => setForm({ ...form, period_label: e.target.value })}><option>Trimestre 1</option><option>Trimestre 2</option><option>Trimestre 3</option><option>Semestre 1</option><option>Semestre 2</option></select></div>
              <div><label className="label">Jour *</label><select className="input" value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>{DAYS.map(d => <option key={d}>{d}</option>)}<option value="Dimanche">Dimanche</option></select></div>
              <div><label className="label">Type de cours</label><select className="input" value={form.lesson_type} onChange={e => setForm({ ...form, lesson_type: e.target.value })}>{Object.entries(LESSON_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label className="label">Heure de début *</label><select className="input" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })}>{TIME_SLOTS.slice(0, -1).map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div><label className="label">Heure de fin *</label><select className="input" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })}>{TIME_SLOTS.slice(1).map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 sm:col-span-2"><Clock className="w-3.5 h-3.5" /> Durée calculée : {Math.floor(calcDuration(form.start_time, form.end_time) / 60)}h{String(calcDuration(form.start_time, form.end_time) % 60).padStart(2, '0')}</div>
              <div><label className="label">Classe *</label><input className="input" required value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} placeholder="3e A" list="class-list" /><datalist id="class-list">{classes.map(c => <option key={c} value={c} />)}</datalist></div>
              <div><label className="label">Matière *</label><input className="input" required value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value })} placeholder="Mathématiques" list="subject-list" /><datalist id="subject-list">{subjects.map(s => <option key={s} value={s} />)}</datalist></div>
              <div className="sm:col-span-2"><label className="label">Enseignant</label><select className="input" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}><option value="">— Non assigné —</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name} — {t.subjects || 'sans matière'}</option>)}</select></div>
              <div><label className="label">Salle</label><input className="input" value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} placeholder="B12" /></div>
              <div><label className="label">Notes</label><input className="input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? 'Modifier' : 'Programmer'}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {showCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><XCircle className="w-5 h-5 text-danger-600" /> Annuler le cours</h3>
              <button onClick={() => setShowCancel(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600">{showCancel.subject_name} — {showCancel.class_name} — {showCancel.day_of_week} {showCancel.start_time.slice(0, 5)}</p>
              <div><label className="label">Motif d'annulation</label><select className="input" id="cancel-reason-select">{CANCEL_REASONS.map(r => <option key={r}>{r}</option>)}</select></div>
              <button onClick={() => cancelCourse((document.getElementById('cancel-reason-select') as HTMLSelectElement).value)} className="btn-primary w-full">Confirmer l'annulation</button>
            </div>
          </div>
        </div>
      )}

      {/* Replace modal */}
      {showReplace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><UserCheck className="w-5 h-5 text-info-600" /> Remplacer l'enseignant</h3>
              <button onClick={() => setShowReplace(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600">Professeur initial : <span className="font-semibold">{teacherName(showReplace.teacher_id) ?? '—'}</span></p>
              <p className="text-sm text-slate-600">Cours : {showReplace.subject_name} — {showReplace.class_name}</p>
              <div><label className="label">Remplaçant *</label><select className="input" value={replaceTeacher} onChange={e => setReplaceTeacher(e.target.value)}><option value="">— Choisir —</option>{teachers.filter(t => t.id !== showReplace.teacher_id).map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}</select></div>
              <div><label className="label">Motif</label><input className="input" value={replaceReason} onChange={e => setReplaceReason(e.target.value)} placeholder="Absence, maladie…" /></div>
              <button onClick={doReplace} disabled={!replaceTeacher} className="btn-primary w-full">Confirmer le remplacement</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
