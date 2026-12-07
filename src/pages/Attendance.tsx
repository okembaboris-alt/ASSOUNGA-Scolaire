import { useEffect, useState } from 'react'
import { CalendarCheck, Loader2, Check, X, Clock, FileText, ChevronLeft, BarChart3, Users } from 'lucide-react'
import { supabase, School, Student, Attendance, SchoolClass } from '../lib/supabase'
import { makeAttendanceRepo, cacheAllForSchool } from '../lib/repository'
import { db } from '../lib/localdb'
import { useAuth } from '../lib/auth'
import { formatDate } from '../lib/format'

type Status = 'present' | 'absent' | 'late' | 'justified'
type LocalAttendanceRow = { student_id: string; status: string }

const statusMeta: Record<Status, { label: string; short: string; tone: string; icon: any }> = {
  present: { label: 'Présent', short: 'P', tone: 'bg-success-100 text-success-700 border-success-200', icon: Check },
  absent: { label: 'Absent', short: 'A', tone: 'bg-danger-100 text-danger-700 border-danger-200', icon: X },
  late: { label: 'Retard', short: 'R', tone: 'bg-warning-100 text-warning-700 border-warning-200', icon: Clock },
  justified: { label: 'Justifié', short: 'J', tone: 'bg-info-100 text-info-700 border-info-200', icon: FileText },
}

type ClassSummary = {
  classId: string
  className: string
  total: number
  present: number
  absent: number
  late: number
  justified: number
  unmarked: number
}

export default function AttendancePage() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [records, setRecords] = useState<Record<string, Status>>({})
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [selectedClass, setSelectedClass] = useState<string | null>(null)
  const [view, setView] = useState<'overview' | 'register'>('overview')
  const [summaries, setSummaries] = useState<ClassSummary[]>([])

  const load = async (d: string) => {
    if (!school) return
    const rows = await makeAttendanceRepo().listForDate(school.id, d)
    const map: Record<string, Status> = {}
    ;(rows as LocalAttendanceRow[]).forEach(a => { map[a.student_id] = a.status as Status })
    setRecords(map)
  }

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      await cacheAllForSchool(s.id)
      const cls = await db.classes.where('school_id').equals(s.id).toArray()
      setClasses(cls as SchoolClass[])
      const st = await db.students.where('school_id').equals(s.id).toArray()
      setStudents((st as Student[]).filter(x => x.status === 'active').sort((a, b) => a.last_name.localeCompare(b.last_name)))
      await load(date)
      setLoading(false)
    })()
  }, [user])

  useEffect(() => { if (school) load(date) }, [date, school])

  useEffect(() => {
    if (!school) return
    const classGroups: Record<string, Student[]> = {}
    students.forEach(st => {
      const key = st.class_name || 'Sans classe'
      if (!classGroups[key]) classGroups[key] = []
      classGroups[key].push(st)
    })
    const result: ClassSummary[] = Object.entries(classGroups).map(([className, sts]) => {
      let present = 0, absent = 0, late = 0, justified = 0
      sts.forEach(st => {
        const s = records[st.id]
        if (s === 'present') present++
        else if (s === 'absent') absent++
        else if (s === 'late') late++
        else if (s === 'justified') justified++
      })
      const marked = present + absent + late + justified
      return {
        classId: className,
        className,
        total: sts.length,
        present, absent, late, justified,
        unmarked: sts.length - marked,
      }
    }).sort((a, b) => a.className.localeCompare(b.className))
    setSummaries(result)
  }, [students, records])

  const setStatus = (id: string, s: Status) => setRecords(r => ({ ...r, [id]: s }))

  const markAll = (s: Status) => {
    const map: Record<string, Status> = { ...records }
    classStudents.forEach(st => { map[st.id] = s })
    setRecords(map)
  }

  const save = async () => {
    if (!school) return
    setSaving(true); setSaved(false)
    try {
      await makeAttendanceRepo().replaceForDate(school.id, date, classStudents.map(s => s.id), records)
      setError(''); setSaving(false); setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err: any) {
      setError(err?.message ?? "Erreur lors de l'enregistrement des présences.")
      setSaving(false)
    }
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const classStudents = selectedClass
    ? students.filter(s => (s.class_name || 'Sans classe') === selectedClass)
    : []

  if (view === 'register' && selectedClass) {
    const present = classStudents.filter(s => (records[s.id] ?? 'present') === 'present').length
    const absent = classStudents.filter(s => records[s.id] === 'absent').length
    const late = classStudents.filter(s => records[s.id] === 'late').length

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => { setView('overview'); setSelectedClass(null) }} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{selectedClass}</h1>
              <p className="text-slate-500 text-sm">{formatDate(date)} · {classStudents.length} élève(s)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input type="date" className="input w-auto" value={date} onChange={e => setDate(e.target.value)} />
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarCheck className="w-4 h-4" />} Enregistrer</button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="card p-3 text-center"><p className="text-xs text-slate-400">Présents</p><p className="font-display text-lg font-bold text-success-600">{present}</p></div>
          <div className="card p-3 text-center"><p className="text-xs text-slate-400">Absents</p><p className="font-display text-lg font-bold text-danger-600">{absent}</p></div>
          <div className="card p-3 text-center"><p className="text-xs text-slate-400">Retards</p><p className="font-display text-lg font-bold text-warning-600">{late}</p></div>
        </div>

        <div className="flex gap-2">
          <button onClick={() => markAll('present')} className="btn-ghost text-xs">Tout présent</button>
          <button onClick={() => markAll('absent')} className="btn-ghost text-xs">Tout absent</button>
        </div>

        {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
        {saved && <div className="text-sm text-success-700 bg-success-50 border border-success-200 rounded-lg px-3 py-2">Présences enregistrées avec succès.</div>}

        <div className="card divide-y divide-slate-50">
          {classStudents.length === 0 ? (
            <p className="text-center text-slate-400 py-10">Aucun élève actif dans cette classe.</p>
          ) : classStudents.map(s => {
            const cur = records[s.id] ?? 'present'
            return (
              <div key={s.id} className="flex items-center justify-between p-3 sm:p-4">
                <div>
                  <p className="font-medium text-slate-800">{s.first_name} {s.last_name}</p>
                  <p className="text-xs text-slate-400">{s.registration_number}</p>
                </div>
                <div className="flex gap-1.5">
                  {(Object.keys(statusMeta) as Status[]).map(st => {
                    const M = statusMeta[st]
                    const active = cur === st
                    return (
                      <button key={st} onClick={() => setStatus(s.id, st)}
                        className={`badge border ${active ? M.tone : 'bg-white text-slate-400 border-slate-200'} hover:opacity-80 transition`}>
                        <M.icon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{M.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Présences</h1>
          <p className="text-slate-500 text-sm">{formatDate(date)} · {summaries.length} classe(s) · {students.length} élève(s) actif(s)</p>
        </div>
        <input type="date" className="input w-auto" value={date} onChange={e => setDate(e.target.value)} />
      </div>

      {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}

      {summaries.length === 0 ? (
        <div className="card p-10 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Aucune classe trouvée. Ajoutez des classes et des élèves pour commencer l'appel.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {summaries.map(c => {
            const rate = c.total > 0 ? Math.round((c.present / c.total) * 100) : 0
            const hasData = c.present + c.absent + c.late + c.justified > 0
            return (
              <div key={c.classId} className="card p-5 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><Users className="w-6 h-6" /></div>
                    <div>
                      <p className="font-display font-semibold text-slate-800">{c.className}</p>
                      <p className="text-xs text-slate-400">{c.total} élève(s)</p>
                    </div>
                  </div>
                  {hasData && (
                    <span className={`badge ${rate >= 90 ? 'bg-success-100 text-success-700' : rate >= 70 ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'}`}>
                      {rate}%
                    </span>
                  )}
                </div>

                {hasData ? (
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    <div className="text-center"><p className="text-xs text-slate-400">P</p><p className="text-sm font-bold text-success-600">{c.present}</p></div>
                    <div className="text-center"><p className="text-xs text-slate-400">A</p><p className="text-sm font-bold text-danger-600">{c.absent}</p></div>
                    <div className="text-center"><p className="text-xs text-slate-400">R</p><p className="text-sm font-bold text-warning-600">{c.late}</p></div>
                    <div className="text-center"><p className="text-xs text-slate-400">J</p><p className="text-sm font-bold text-info-600">{c.justified}</p></div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mb-4">Aucun enregistrement pour cette date.</p>
                )}

                <div className="flex gap-2">
                  <button onClick={() => { setSelectedClass(c.classId); setView('register') }} className="btn-primary flex-1 text-sm">
                    <CalendarCheck className="w-4 h-4" /> Faire l'appel
                  </button>
                  {hasData && (
                    <button onClick={() => { setSelectedClass(c.classId); setView('register') }} className="btn-ghost text-sm" title="Voir les résultats">
                      <BarChart3 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
