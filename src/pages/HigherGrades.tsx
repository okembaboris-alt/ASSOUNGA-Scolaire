import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { ClipboardCheck, Save } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type TeachingUnit = { id: string; code: string; name: string; credits: number; coefficient: number; semester: number }
type GradeHigher = {
  id: string; student_id: string; teaching_unit_id: string; score: number;
  max_score: number; coefficient: number; credits_earned: number; decision: string
}
type Semester = { id: string; name: string; semester_number: number }
type AcademicYear = { id: string; year_label: string; is_active: boolean }

const DECISIONS: Record<string, string> = {
  validated: 'Validé', not_validated: 'Non validé', pending: 'En attente',
  retake: 'Rattrapage', adjourned: 'Ajourné', deliberation: 'À délibérer',
}

export default function HigherGrades() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [grades, setGrades] = useState<GradeHigher[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUnit, setSelectedUnit] = useState('')
  const [selectedSemester, setSelectedSemester] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [scoreMap, setScoreMap] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const [settings, setSettings] = useState({ pass_threshold: 10, retake_threshold: 8, grading_scale: 20 })

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [sRes, uRes, semRes, yearRes, setRes] = await Promise.all([
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('teaching_units').select('id, code, name, credits, coefficient, semester').eq('school_id', school.id).order('name'),
      supabase.from('semesters').select('id, name, semester_number').eq('school_id', school.id).order('semester_number'),
      supabase.from('academic_years').select('id, year_label, is_active').eq('school_id', school.id).order('year_label', { ascending: false }),
      supabase.from('academic_settings').select('pass_threshold, retake_threshold, grading_scale').eq('school_id', school.id).maybeSingle(),
    ])
    setStudents(sRes.data ?? [])
    setUnits(uRes.data ?? [])
    setSemesters(semRes.data ?? [])
    setAcademicYears(yearRes.data ?? [])
    if (setRes.data) setSettings(setRes.data)
    const activeYear = yearRes.data?.find(y => y.is_active)
    if (activeYear) setSelectedYear(activeYear.id)
    if (uRes.data && uRes.data.length > 0) setSelectedUnit(uRes.data[0].id)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const loadGrades = async (unitId: string) => {
    if (!schoolId || !unitId) return
    let q = supabase.from('grades_higher').select('*').eq('school_id', schoolId).eq('teaching_unit_id', unitId)
    if (selectedSemester) q = q.eq('semester_id', selectedSemester)
    if (selectedYear) q = q.eq('academic_year_id', selectedYear)
    const { data } = await q
    setGrades(data ?? [])
    const map: Record<string, string> = {}
    ;(data ?? []).forEach(g => { map[g.student_id] = String(g.score) })
    setScoreMap(map)
  }

  useEffect(() => { if (selectedUnit) loadGrades(selectedUnit) }, [selectedUnit, schoolId, selectedSemester, selectedYear])

  const computeDecision = (score: number, maxScore: number) => {
    const ratio = maxScore > 0 ? score / maxScore : 0
    const scaledScore = ratio * settings.grading_scale
    if (scaledScore >= settings.pass_threshold) return 'validated'
    if (scaledScore >= settings.retake_threshold) return 'retake'
    return 'not_validated'
  }

  const saveAll = async () => {
    setSaving(true); setError('')
    if (!schoolId || !selectedUnit) { setSaving(false); return }
    const unit = units.find(u => u.id === selectedUnit)
    if (!unit) { setSaving(false); return }
    const maxScore = settings.grading_scale

    for (const student of students) {
      const scoreStr = scoreMap[student.id]
      if (scoreStr === undefined || scoreStr === '') continue
      const score = parseFloat(scoreStr)
      if (isNaN(score)) continue
      const decision = computeDecision(score, maxScore)
      const credits = decision === 'validated' ? unit.credits : 0
      const existing = grades.find(g => g.student_id === student.id && g.teaching_unit_id === selectedUnit)
      const payload = {
        score, max_score: maxScore, coefficient: unit.coefficient, credits_earned: credits, decision,
        semester_id: selectedSemester || null, academic_year_id: selectedYear || null,
      }
      if (existing) {
        await supabase.from('grades_higher').update(payload).eq('id', existing.id)
      } else {
        await supabase.from('grades_higher').insert({
          school_id: schoolId, student_id: student.id, teaching_unit_id: selectedUnit, ...payload,
        })
      }
    }
    await loadGrades(selectedUnit)
    setSaving(false)
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div>
        <span className="page-kicker">Enseignement supérieur</span>
        <h1 className="page-heading mt-1">Notes & Résultats</h1>
        <p className="text-sm text-slate-500 mt-1">Saisie des notes par unité d'enseignement</p>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {units.length === 0 ? (
        <div className="empty-state card p-8">
          <ClipboardCheck className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">Aucune UE créée. Créez d'abord des unités d'enseignement.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <select className="input max-w-xs" value={selectedUnit} onChange={e => setSelectedUnit(e.target.value)}>
              {units.map(u => <option key={u.id} value={u.id}>{u.code} — {u.name} ({u.credits} ECTS)</option>)}
            </select>
            {semesters.length > 0 && (
              <select className="input max-w-xs" value={selectedSemester} onChange={e => setSelectedSemester(e.target.value)}>
                <option value="">Tous semestres</option>
                {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
            {academicYears.length > 0 && (
              <select className="input max-w-xs" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                <option value="">Toutes années</option>
                {academicYears.map(y => <option key={y.id} value={y.id}>{y.year_label}{y.is_active ? ' (active)' : ''}</option>)}
              </select>
            )}
            <button onClick={saveAll} disabled={saving} className="btn-primary"><Save className="w-4 h-4" /> {saving ? 'Enregistrement…' : 'Enregistrer les notes'}</button>
          </div>

          <p className="text-xs text-slate-400">Barème: /{settings.grading_scale} · Seuil réussite: {settings.pass_threshold} · Seuil rattrapage: {settings.retake_threshold}</p>

          {students.length === 0 ? (
            <div className="empty-state card p-8"><p className="text-slate-500">Aucun étudiant inscrit</p></div>
          ) : (
            <div className="table-shell overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left px-4 py-3">Matricule</th>
                    <th className="text-left px-4 py-3">Étudiant</th>
                    <th className="text-left px-4 py-3">Note /{settings.grading_scale}</th>
                    <th className="text-left px-4 py-3 hidden sm:table-cell">Crédits</th>
                    <th className="text-left px-4 py-3 hidden md:table-cell">Décision</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => {
                    const grade = grades.find(g => g.student_id === s.id)
                    return (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.matricule}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{s.first_name} {s.last_name}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number" step="0.25" min="0" max={settings.grading_scale}
                            className="input w-20 py-1.5 text-sm"
                            value={scoreMap[s.id] ?? ''}
                            onChange={e => setScoreMap({ ...scoreMap, [s.id]: e.target.value })}
                            placeholder="—"
                          />
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          {grade ? <span className="badge bg-brand-100 text-brand-700">{grade.credits_earned} ECTS</span> : '—'}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          {grade ? <span className={`badge ${grade.decision === 'validated' ? 'bg-success-100 text-success-700' : grade.decision === 'retake' ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'}`}>{DECISIONS[grade.decision] ?? grade.decision}</span> : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
