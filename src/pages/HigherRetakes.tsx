import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { RefreshCw, Save } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type TeachingUnit = { id: string; code: string; name: string; credits: number }
type Retake = {
  id: string; student_id: string; teaching_unit_id: string; original_score: number;
  retake_score: number | null; final_score: number | null; decision: string
}

const DECISIONS: Record<string, string> = {
  validated: 'Validé', not_validated: 'Non validé', pending: 'En attente', adjourned: 'Ajourné',
}

export default function HigherRetakes() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [retakes, setRetakes] = useState<Retake[]>([])
  const [grades, setGrades] = useState<{ student_id: string; teaching_unit_id: string; score: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [sRes, uRes, rRes, gRes] = await Promise.all([
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('teaching_units').select('id, code, name, credits').eq('school_id', school.id).order('name'),
      supabase.from('retakes').select('*').eq('school_id', school.id),
      supabase.from('grades_higher').select('student_id, teaching_unit_id, score, decision').eq('school_id', school.id),
    ])
    setStudents(sRes.data ?? [])
    setUnits(uRes.data ?? [])
    setRetakes(rRes.data ?? [])
    setGrades((gRes.data ?? []).filter(g => g.decision === 'retake'))
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const retakeMap: Record<string, string> = {}
  retakes.forEach(r => { retakeMap[`${r.student_id}_${r.teaching_unit_id}`] = r.retake_score !== null ? String(r.retake_score) : '' })

  const [scoreInputs, setScoreInputs] = useState<Record<string, string>>({})

  useEffect(() => { setScoreInputs(retakeMap) }, [retakes])

  const saveAll = async () => {
    setSaving(true)
    if (!schoolId) { setSaving(false); return }
    for (const grade of grades) {
      const key = `${grade.student_id}_${grade.teaching_unit_id}`
      const scoreStr = scoreInputs[key]
      if (scoreStr === undefined || scoreStr === '') continue
      const retakeScore = parseFloat(scoreStr)
      if (isNaN(retakeScore)) continue
      const finalScore = Math.max(grade.score, retakeScore)
      const decision = finalScore >= 10 ? 'validated' : 'not_validated'
      const existing = retakes.find(r => r.student_id === grade.student_id && r.teaching_unit_id === grade.teaching_unit_id)
      if (existing) {
        await supabase.from('retakes').update({ retake_score: retakeScore, final_score: finalScore, decision }).eq('id', existing.id)
      } else {
        await supabase.from('retakes').insert({
          school_id: schoolId, student_id: grade.student_id, teaching_unit_id: grade.teaching_unit_id,
          original_score: grade.score, retake_score: retakeScore, final_score: finalScore, decision,
        })
      }
      await supabase.from('grades_higher').update({ score: finalScore, decision }).eq('student_id', grade.student_id).eq('teaching_unit_id', grade.teaching_unit_id)
    }
    await load()
    setSaving(false)
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Session de rattrapage</h1>
          <p className="text-sm text-slate-500 mt-1">{grades.length} étudiant(s) concerné(s) par le rattrapage</p>
        </div>
        {grades.length > 0 && <button onClick={saveAll} disabled={saving} className="btn-primary"><Save className="w-4 h-4" /> {saving ? 'Enregistrement…' : 'Enregistrer les notes de rattrapage'}</button>}
      </div>

      {grades.length === 0 ? (
        <div className="empty-state card p-8">
          <RefreshCw className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">Aucun étudiant en rattrapage. Les étudiants avec une note entre 8 et 10/20 sont automatiquement concernés.</p>
        </div>
      ) : (
        <div className="table-shell overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="text-left px-4 py-3">Matricule</th>
              <th className="text-left px-4 py-3">Étudiant</th>
              <th className="text-left px-4 py-3 hidden sm:table-cell">UE</th>
              <th className="text-left px-4 py-3">Note initiale</th>
              <th className="text-left px-4 py-3">Note rattrapage</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Note finale</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Décision</th>
            </tr></thead>
            <tbody>
              {grades.map((g, i) => {
                const s = students.find(st => st.id === g.student_id)
                const u = units.find(uu => uu.id === g.teaching_unit_id)
                const key = `${g.student_id}_${g.teaching_unit_id}`
                const retake = retakes.find(r => r.student_id === g.student_id && r.teaching_unit_id === g.teaching_unit_id)
                return (
                  <tr key={i}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s?.matricule ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{s ? `${s.first_name} ${s.last_name}` : '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{u ? `${u.code} — ${u.name}` : '—'}</td>
                    <td className="px-4 py-3 text-danger-600 font-bold">{g.score}/20</td>
                    <td className="px-4 py-3">
                      <input type="number" step="0.25" min="0" max="20" className="input w-20 py-1.5 text-sm" value={scoreInputs[key] ?? ''} onChange={e => setScoreInputs({ ...scoreInputs, [key]: e.target.value })} placeholder="—" />
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800 hidden md:table-cell">{retake?.final_score ?? '—'}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {retake ? <span className={`badge ${retake.decision === 'validated' ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'}`}>{DECISIONS[retake.decision] ?? retake.decision}</span> : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
