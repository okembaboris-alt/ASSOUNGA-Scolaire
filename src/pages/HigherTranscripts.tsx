import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { ScrollText, Search, Printer } from 'lucide-react'

type StudentHigher = {
  id: string; matricule: string; first_name: string; last_name: string;
  program_id: string | null; level_id: string | null; photo_url: string | null
}
type GradeHigher = {
  id: string; score: number; max_score: number; coefficient: number;
  credits_earned: number; decision: string; teaching_unit_id: string
}
type TeachingUnit = { id: string; code: string; name: string; credits: number; semester: number }
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type Semester = { id: string; name: string }
type AcademicYear = { id: string; year_label: string }

const DECISIONS: Record<string, string> = {
  validated: 'Validé', not_validated: 'Non validé', pending: 'En attente',
  retake: 'Rattrapage', adjourned: 'Ajourné', deliberation: 'À délibérer',
}

export default function HigherTranscripts() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [grades, setGrades] = useState<GradeHigher[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null)
  const [selectedSemester, setSelectedSemester] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const [schoolName, setSchoolName] = useState('')

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id, name').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id); setSchoolName(school.name)
    const [sRes, pRes, lRes, uRes, semRes, yearRes] = await Promise.all([
      supabase.from('students_higher').select('*').eq('school_id', school.id).order('last_name'),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id),
      supabase.from('teaching_units').select('id, code, name, credits, semester').eq('school_id', school.id),
      supabase.from('semesters').select('id, name').eq('school_id', school.id).order('name'),
      supabase.from('academic_years').select('id, year_label').eq('school_id', school.id).order('year_label', { ascending: false }),
    ])
    setStudents(sRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setUnits(uRes.data ?? [])
    setSemesters(semRes.data ?? [])
    setAcademicYears(yearRes.data ?? [])
    const activeYear = yearRes.data?.find((y: any) => y.is_active)
    if (activeYear) setSelectedYear(activeYear.id)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  useEffect(() => {
    if (!schoolId || !selectedStudent) return
    let query = supabase.from('grades_higher').select('*').eq('school_id', schoolId).eq('student_id', selectedStudent)
    if (selectedSemester) query = query.eq('semester_id', selectedSemester)
    if (selectedYear) query = query.eq('academic_year_id', selectedYear)
    query.then(({ data }) => setGrades(data ?? []))
  }, [selectedStudent, schoolId, selectedSemester, selectedYear])

  const filtered = students.filter(s => {
    const t = `${s.first_name} ${s.last_name} ${s.matricule}`.toLowerCase()
    return t.includes(q.toLowerCase())
  })

  const student = students.find(s => s.id === selectedStudent)
  const program = programs.find(p => p.id === student?.program_id)
  const level = levels.find(l => l.id === student?.level_id)
  const totalCredits = grades.reduce((s, g) => s + g.credits_earned, 0)
  const totalPossible = grades.reduce((s, g) => {
    const u = units.find(uu => uu.id === g.teaching_unit_id)
    return s + (u?.credits ?? 0)
  }, 0)
  const weightedSum = grades.reduce((s, g) => s + g.score * g.coefficient, 0)
  const totalCoef = grades.reduce((s, g) => s + g.coefficient, 0)
  const average = totalCoef > 0 ? (weightedSum / totalCoef).toFixed(2) : '—'

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div>
        <span className="page-kicker">Enseignement supérieur</span>
        <h1 className="page-heading mt-1">Relevés de notes</h1>
        <p className="text-sm text-slate-500 mt-1">Sélectionnez un étudiant pour générer son relevé</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-9" placeholder="Rechercher un étudiant…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        {semesters.length > 0 && (
          <select className="input max-w-xs" value={selectedSemester} onChange={e => setSelectedSemester(e.target.value)}>
            <option value="">Tous semestres</option>
            {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        {academicYears.length > 0 && (
          <select className="input max-w-xs" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
            <option value="">Toutes années</option>
            {academicYears.map(y => <option key={y.id} value={y.id}>{y.year_label}</option>)}
          </select>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-4 max-h-96 overflow-y-auto">
          <p className="section-title text-sm mb-3">Étudiants</p>
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Aucun étudiant</p>
          ) : (
            <div className="space-y-1">
              {filtered.map(s => {
                const initials = `${s.first_name[0] ?? ''}${s.last_name[0] ?? ''}`.toUpperCase()
                return (
                <button key={s.id} onClick={() => setSelectedStudent(s.id)} className={`w-full text-left px-3 py-2 rounded-lg transition text-sm flex items-center gap-2.5 ${selectedStudent === s.id ? 'bg-brand-50 text-brand-700 font-medium' : 'hover:bg-slate-50 text-slate-700'}`}>
                  {s.photo_url ? (
                    <img src={s.photo_url} alt={s.first_name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold shrink-0">{initials}</div>
                  )}
                  <div className="min-w-0">
                    <p className="font-medium truncate">{s.first_name} {s.last_name}</p>
                    <p className="text-xs text-slate-400 font-mono">{s.matricule}</p>
                  </div>
                </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          {!student ? (
            <div className="empty-state card p-8">
              <ScrollText className="w-12 h-12 text-slate-300" />
              <p className="text-slate-500">Sélectionnez un étudiant pour voir son relevé</p>
            </div>
          ) : (
            <div className="card p-6" id="transcript">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="font-display font-bold text-lg text-slate-900">{schoolName}</p>
                  <p className="text-xs text-slate-500">Relevé de notes — Année académique 2026-2027</p>
                </div>
                <button onClick={() => window.print()} className="btn-ghost text-sm print:hidden"><Printer className="w-4 h-4" /> Imprimer</button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                <div className="flex items-center gap-3">
                  {student.photo_url ? (
                    <img src={student.photo_url} alt={student.first_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">{`${student.first_name[0] ?? ''}${student.last_name[0] ?? ''}`.toUpperCase()}</div>
                  )}
                  <div><p className="text-xs text-slate-400">Étudiant</p><p className="font-medium text-slate-800">{student.first_name} {student.last_name}</p></div>
                </div>
                <div><p className="text-xs text-slate-400">Matricule</p><p className="font-mono font-medium text-slate-800">{student.matricule}</p></div>
                <div><p className="text-xs text-slate-400">Filière</p><p className="font-medium text-slate-800">{program?.name ?? '—'}</p></div>
                <div><p className="text-xs text-slate-400">Niveau</p><p className="font-medium text-slate-800">{level?.name ?? '—'}</p></div>
              </div>

              {grades.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">Aucune note enregistrée</p>
              ) : (
                <>
                  <div className="table-shell overflow-x-auto mb-4">
                    <table className="w-full text-sm">
                      <thead><tr>
                        <th className="text-left px-3 py-2">UE</th>
                        <th className="text-left px-3 py-2 hidden sm:table-cell">Crédits</th>
                        <th className="text-left px-3 py-2">Note</th>
                        <th className="text-left px-3 py-2 hidden sm:table-cell">Coef.</th>
                        <th className="text-left px-3 py-2">Décision</th>
                      </tr></thead>
                      <tbody>
                        {grades.map(g => {
                          const u = units.find(uu => uu.id === g.teaching_unit_id)
                          return (
                            <tr key={g.id}>
                              <td className="px-3 py-2"><p className="font-medium text-slate-800">{u?.name ?? '—'}</p><p className="text-xs text-slate-400 font-mono">{u?.code}</p></td>
                              <td className="px-3 py-2 hidden sm:table-cell">{u?.credits ?? 0}</td>
                              <td className="px-3 py-2 font-bold text-slate-800">{g.score}/{g.max_score}</td>
                              <td className="px-3 py-2 hidden sm:table-cell">{g.coefficient}</td>
                              <td className="px-3 py-2"><span className={`badge ${g.decision === 'validated' ? 'bg-success-100 text-success-700' : g.decision === 'retake' ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'}`}>{DECISIONS[g.decision] ?? g.decision}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200">
                    <div className="text-center"><p className="text-xs text-slate-400">Moyenne</p><p className="font-display font-bold text-xl text-brand-700">{average}/20</p></div>
                    <div className="text-center"><p className="text-xs text-slate-400">Crédits obtenus</p><p className="font-display font-bold text-xl text-success-600">{totalCredits}/{totalPossible}</p></div>
                    <div className="text-center"><p className="text-xs text-slate-400">Taux de validation</p><p className="font-display font-bold text-xl text-accent-600">{totalPossible > 0 ? Math.round((totalCredits / totalPossible) * 100) : 0}%</p></div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-200 flex justify-between text-sm text-slate-500">
                    <div><p className="text-xs">Signature du responsable</p><div className="mt-8 w-40 border-t border-slate-300" /></div>
                    <div><p className="text-xs">Cachet de l'établissement</p><div className="mt-8 w-40 border-t border-slate-300" /></div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
