import { useEffect, useState } from 'react'
import {
  Clock, Loader2, CheckCircle2, XCircle, AlertCircle, UserCheck,
  CalendarDays, Filter, ShieldCheck, Timer, FileClock, Fingerprint,
  LogIn, LogOut, Eye, BookOpen,
} from 'lucide-react'
import { supabase, School, Teacher, TeacherScheduleEntry, TeacherAttendance as TAttendance } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'

const DAYS_MAP: Record<string, number> = { Dimanche: 0, Lundi: 1, Mardi: 2, Mercredi: 3, Jeudi: 4, Vendredi: 5, Samedi: 6 }
const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente', present: 'Présent', late: 'Retard', absent: 'Absent', cancelled: 'Annulé', replaced: 'Remplacé',
}
const STATUS_TONES: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-600', present: 'bg-success-100 text-success-700', late: 'bg-warning-100 text-warning-700',
  absent: 'bg-danger-100 text-danger-700', cancelled: 'bg-slate-100 text-slate-500', replaced: 'bg-info-100 text-info-700',
}
const PAYROLL_LABELS: Record<string, string> = { not_ready: 'Non prêt', ready: 'Prêt', validated: 'Validé', locked: 'Verrouillé' }
const PAYROLL_TONES: Record<string, string> = { not_ready: 'bg-slate-100 text-slate-500', ready: 'bg-info-100 text-info-700', validated: 'bg-success-100 text-success-700', locked: 'bg-danger-100 text-danger-700' }

const fmtTime = (t: string | null) => t ? new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'
const fmtMin = (m: number) => m > 0 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : '0h'
const todayStr = () => new Date().toISOString().slice(0, 10)

export default function TeacherAttendancePage() {
  const { user, profile } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [entries, setEntries] = useState<TeacherScheduleEntry[]>([])
  const [attendance, setAttendance] = useState<TAttendance[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [filterStatus, setFilterStatus] = useState('')
  const [filterTeacher, setFilterTeacher] = useState('')
  const [error, setError] = useState('')
  const [showObs, setShowObs] = useState<TAttendance | null>(null)
  const [obsText, setObsText] = useState('')
  const [showLate, setShowLate] = useState<TAttendance | null>(null)
  const [actualStart, setActualStart] = useState('')
  const [actualEnd, setActualEnd] = useState('')

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [tc, en, att] = await Promise.all([
      supabase.from('teachers').select('*').eq('school_id', s.id).eq('status', 'active').order('last_name'),
      supabase.from('teacher_schedule_entries').select('*').eq('school_id', s.id).eq('status', 'scheduled').order('start_time'),
      supabase.from('teacher_attendance').select('*').eq('school_id', s.id).eq('attendance_date', selectedDate),
    ])
    setTeachers(tc.data as Teacher[])
    setEntries(en.data as TeacherScheduleEntry[])
    setAttendance(att.data as TAttendance[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user, selectedDate])

  const teacherName = (id: string | null) => {
    if (!id) return '—'
    const t = teachers.find(x => x.id === id)
    return t ? `${t.first_name} ${t.last_name}` : '—'
  }

  const todayDow = () => {
    const d = new Date(selectedDate + 'T00:00:00')
    return Object.entries(DAYS_MAP).find(([, n]) => n === d.getDay())?.[0] ?? 'Lundi'
  }

  const todaysEntries = entries.filter(e => e.day_of_week === todayDow())
  const attForEntry = (entryId: string) => attendance.find(a => a.schedule_entry_id === entryId)

  const filteredEntries = todaysEntries.filter(e => {
    if (filterTeacher && e.teacher_id !== filterTeacher) return false
    if (filterStatus) {
      const att = attForEntry(e.id)
      if (filterStatus === 'pending' && att) return false
      if (filterStatus !== 'pending' && (!att || att.check_in_status !== filterStatus)) return false
    }
    return true
  })

  const stats = {
    total: todaysEntries.length,
    present: attendance.filter(a => a.check_in_status === 'present').length,
    late: attendance.filter(a => a.check_in_status === 'late').length,
    absent: attendance.filter(a => a.check_in_status === 'absent').length,
    pending: todaysEntries.length - attendance.length,
    validated: attendance.filter(a => a.validated_at).length,
  }

  const checkIn = async (entry: TeacherScheduleEntry) => {
    if (!school) return
    setError('')
    const now = new Date()
    const [eh, em] = entry.start_time.split(':').map(Number)
    const courseStart = new Date(selectedDate + 'T00:00:00')
    courseStart.setHours(eh, em, 0, 0)
    const lateMin = Math.max(0, Math.round((now.getTime() - courseStart.getTime()) / 60000))
    const status = lateMin > 0 ? 'late' : 'present'
    const { error: er } = await supabase.from('teacher_attendance').insert({
      school_id: school.id, schedule_entry_id: entry.id, teacher_id: entry.teacher_id,
      attendance_date: selectedDate, check_in_at: now.toISOString(),
      check_in_status: status, late_minutes: lateMin,
    })
    if (er) { setError(er.message); return }
    await supabase.from('teacher_audit_log').insert({
      school_id: school.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'check_in', entity_type: 'teacher_attendance', entity_id: entry.id,
      new_value: { status, late_minutes: lateMin, check_in_at: now.toISOString() } as Record<string, unknown>,
    })
    load()
  }

  const validatePresence = async (att: TAttendance) => {
    setError('')
    const { error: er } = await supabase.from('teacher_attendance').update({
      validator_id: user!.id, validated_at: new Date().toISOString(),
      actual_duration_min: att.actual_duration_min ?? null,
    }).eq('id', att.id)
    if (er) { setError(er.message); return }
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'validate_presence', entity_type: 'teacher_attendance', entity_id: att.id,
    })
    load()
  }

  const markAbsent = async (entry: TeacherScheduleEntry) => {
    if (!school) return
    const existing = attForEntry(entry.id)
    if (existing) {
      const { error: er } = await supabase.from('teacher_attendance').update({ check_in_status: 'absent' }).eq('id', existing.id)
      if (er) { setError(er.message); return }
    } else {
      const { error: er } = await supabase.from('teacher_attendance').insert({
        school_id: school.id, schedule_entry_id: entry.id, teacher_id: entry.teacher_id,
        attendance_date: selectedDate, check_in_status: 'absent',
      })
      if (er) { setError(er.message); return }
    }
    await supabase.from('teacher_audit_log').insert({
      school_id: school.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'mark_absent', entity_type: 'teacher_attendance', entity_id: entry.id,
    })
    load()
  }

  const saveEarlyDeparture = async () => {
    if (!showLate) return
    const [sh, sm] = showLate.actual_start_time?.split(':').map(Number) ?? [0, 0]
    const [eh, em] = actualEnd.split(':').map(Number)
    const dur = (eh * 60 + em) - (sh * 60 + sm)
    await supabase.from('teacher_attendance').update({
      actual_end_time: actualEnd, actual_duration_min: dur > 0 ? dur : null,
    }).eq('id', showLate.id)
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'early_departure', entity_type: 'teacher_attendance', entity_id: showLate.id,
      new_value: { actual_end_time: actualEnd, actual_duration_min: dur } as Record<string, unknown>,
    })
    setShowLate(null); load()
  }

  const saveObservation = async () => {
    if (!showObs) return
    await supabase.from('teacher_attendance').update({ observation: obsText }).eq('id', showObs.id)
    setShowObs(null); setObsText(''); load()
  }

  const markPayrollReady = async (att: TAttendance) => {
    await supabase.from('teacher_attendance').update({ payroll_status: 'ready' }).eq('id', att.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="page-kicker">Ressources humaines</span>
          <h1 className="page-heading mt-0.5">Pointage & Validation</h1>
          <p className="text-slate-500 text-sm mt-1">Contrôle de présence des enseignants · {school.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" className="input w-auto" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
        </div>
      </div>

      {/* Dashboard stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><CalendarDays className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Cours prévus</p><p className="font-display text-lg font-bold text-slate-900">{stats.total}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-success-50 text-success-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Présents</p><p className="font-display text-lg font-bold text-slate-900">{stats.present}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-warning-50 text-warning-600 flex items-center justify-center"><Timer className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">En retard</p><p className="font-display text-lg font-bold text-slate-900">{stats.late}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-danger-50 text-danger-600 flex items-center justify-center"><XCircle className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Absents</p><p className="font-display text-lg font-bold text-slate-900">{stats.absent}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center"><FileClock className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">En attente</p><p className="font-display text-lg font-bold text-slate-900">{stats.pending}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-lg bg-info-50 text-info-600 flex items-center justify-center"><ShieldCheck className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Validés</p><p className="font-display text-lg font-bold text-slate-900">{stats.validated}</p></div>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select className="input w-auto" value={filterTeacher} onChange={e => setFilterTeacher(e.target.value)}>
          <option value="">Tous les enseignants</option>
          {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
        </select>
        <select className="input w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="pending">En attente de pointage</option>
          <option value="present">Présent</option>
          <option value="late">Retard</option>
          <option value="absent">Absent</option>
        </select>
      </div>

      {/* Course list */}
      {filteredEntries.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <CalendarDays className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Aucun cours programmé pour le {todayDow()} {selectedDate}.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map(entry => {
            const att = attForEntry(entry.id)
            const courseStart = `${selectedDate}T${entry.start_time}:00`
            const isPast = new Date(courseStart) < new Date()
            return (
              <div key={entry.id} className={`card p-4 ${att?.check_in_status === 'absent' ? 'border-danger-200' : att?.validated_at ? 'border-success-200' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{entry.subject_name} — {entry.class_name}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />{entry.start_time.slice(0, 5)} – {entry.end_time.slice(0, 5)}
                        <span className="text-slate-300">·</span>
                        <span>{Math.floor(entry.planned_duration_min / 60)}h{String(entry.planned_duration_min % 60).padStart(2, '0')}</span>
                        {entry.room && <><span className="text-slate-300">·</span><span>{entry.room}</span></>}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">Professeur : {teacherName(entry.teacher_id)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {att ? (
                      <>
                        <span className={`badge ${STATUS_TONES[att.check_in_status]}`}>{STATUS_LABELS[att.check_in_status]}</span>
                        {att.late_minutes > 0 && <span className="text-xs text-warning-600 font-medium">Retard : {fmtMin(att.late_minutes)}</span>}
                        {att.check_in_at && <span className="text-xs text-slate-400">Pointé à {fmtTime(att.check_in_at)}</span>}
                        {att.validated_at && <span className="text-xs text-success-600 font-medium">Validé à {fmtTime(att.validated_at)}</span>}
                        <span className={`badge ${PAYROLL_TONES[att.payroll_status]}`}>{PAYROLL_LABELS[att.payroll_status]}</span>
                      </>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-500">Non pointé</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                  {!att && isPast && (
                    <button onClick={() => checkIn(entry)} className="btn-primary text-sm py-2"><Fingerprint className="w-4 h-4" /> Signaler ma présence</button>
                  )}
                  {!att && !isPast && (
                    <span className="text-xs text-slate-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Pointage disponible à l'heure du cours</span>
                  )}
                  {att && !att.validated_at && att.check_in_status !== 'absent' && (
                    <button onClick={() => validatePresence(att)} className="btn-primary text-sm py-2"><ShieldCheck className="w-4 h-4" /> Valider la présence</button>
                  )}
                  {att && att.check_in_status === 'late' && !att.actual_end_time && (
                    <button onClick={() => { setShowLate(att); setActualStart(att.actual_start_time ?? entry.start_time.slice(0, 5)); setActualEnd(entry.end_time.slice(0, 5)) }} className="btn-ghost text-sm py-2"><LogOut className="w-4 h-4" /> Départ anticipé</button>
                  )}
                  {att && (
                    <button onClick={() => { setShowObs(att); setObsText(att.observation) }} className="btn-ghost text-sm py-2"><Eye className="w-4 h-4" /> Observation</button>
                  )}
                  {!att && (
                    <button onClick={() => markAbsent(entry)} className="btn-ghost text-sm py-2 text-danger-600"><XCircle className="w-4 h-4" /> Marquer absent</button>
                  )}
                  {att && att.payroll_status === 'not_ready' && att.validated_at && (
                    <button onClick={() => markPayrollReady(att)} className="btn-ghost text-sm py-2 text-info-600"><CheckCircle2 className="w-4 h-4" /> Prêt pour paie</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Observation modal */}
      {showObs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Observation</h3>
              <button onClick={() => setShowObs(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600">Professeur : {teacherName(showObs.teacher_id)}</p>
              <div><label className="label">Observation</label><textarea className="input min-h-[80px]" value={obsText} onChange={e => setObsText(e.target.value)} placeholder="Anomalie, remarque…" /></div>
              <button onClick={saveObservation} className="btn-primary w-full">Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* Early departure modal */}
      {showLate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Départ anticipé</h3>
              <button onClick={() => setShowLate(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="p-5 space-y-3">
              <div><label className="label">Début réel</label><input type="time" className="input" value={actualStart} onChange={e => setActualStart(e.target.value)} /></div>
              <div><label className="label">Fin réelle</label><input type="time" className="input" value={actualEnd} onChange={e => setActualEnd(e.target.value)} /></div>
              <button onClick={saveEarlyDeparture} className="btn-primary w-full">Enregistrer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
