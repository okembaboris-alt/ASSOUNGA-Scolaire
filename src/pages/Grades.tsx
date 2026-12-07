import { useEffect, useState, useMemo } from 'react'
import { Plus, Search, Pencil, Trash2, X, ClipboardList, Loader2, FileText, Lock, Calculator, Check, Users, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase, School, Student, Grade, Subject, SchoolClass, ClassSubject, PedagogicalSettings, GradeHistory } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatGrade, appreciation, gradePoints20, devoirAverage20, compositionScore20, subjectAverage20, generalAverage20, type GradeRow, type FormulaConfig } from '../lib/grades'

const DEFAULT_PERIODS = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'Semestre 1', 'Semestre 2']
const CURRENT_YEAR = '2026-2027'

type EvalRow = {
  id?: string
  assessment_name: string
  assessment_type: string
  score: string
  max_score: string
  is_absent: boolean
  is_exempt: boolean
  not_graded: boolean
  grade_status: 'draft' | 'validated'
  existing?: Grade
}

const emptyEval = (name: string, type: string, maxScore: string): EvalRow => ({
  assessment_name: name,
  assessment_type: type,
  score: '',
  max_score: maxScore,
  is_absent: false,
  is_exempt: false,
  not_graded: false,
  grade_status: 'draft',
})

export default function GradesPage() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([])
  const [pedagoSettings, setPedagoSettings] = useState<PedagogicalSettings | null>(null)
  const [history, setHistory] = useState<GradeHistory[]>([])
  const [q, setQ] = useState('')
  const [period, setPeriod] = useState('Trimestre 1')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)

  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [evalRows, setEvalRows] = useState<EvalRow[]>([])
  const [showHistory, setShowHistory] = useState(false)

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [st, gr, sub, cls, cs, ps] = await Promise.all([
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('grades').select('*').eq('school_id', s.id).order('created_at', { ascending: false }),
      supabase.from('subjects').select('*').eq('school_id', s.id).order('name'),
      supabase.from('classes').select('*').eq('school_id', s.id).order('name'),
      supabase.from('class_subjects').select('*').eq('school_id', s.id).eq('academic_year', CURRENT_YEAR),
      supabase.from('pedagogical_settings').select('*').eq('school_id', s.id).eq('academic_year', CURRENT_YEAR).is('class_name', null).is('level_name', null).maybeSingle(),
    ])
    setStudents(st.data as Student[])
    setGrades(gr.data as Grade[])
    setSubjects(sub.data as Subject[])
    setClasses(cls.data as SchoolClass[])
    setClassSubjects(cs.data as ClassSubject[] ?? [])
    setPedagoSettings(ps.data as PedagogicalSettings | null)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const formulaConfig: FormulaConfig = useMemo(() => ({
    formula_type: pedagoSettings?.formula_type ?? 'simple',
    devoir_pct: pedagoSettings?.devoir_pct ?? 40,
    composition_pct: pedagoSettings?.composition_pct ?? 60,
    absence_behavior: pedagoSettings?.absence_behavior ?? 'skip',
  }), [pedagoSettings])

  const evaluationTypes = pedagoSettings?.evaluation_types ?? ['Devoir 1', 'Devoir 2', 'Devoir 3', 'Devoir 4', 'Composition']
  const defaultMax = String(pedagoSettings?.default_max_score ?? 20)

  const selectedStudent = students.find(s => s.id === selectedStudentId)
  const selectedClass = selectedStudent ? classes.find(c => c.name === selectedStudent.class_name) : null
  const availableSubjects = selectedClass
    ? classSubjects.filter(cs => cs.class_id === selectedClass.id).map(cs => subjects.find(s => s.id === cs.subject_id)).filter(Boolean) as Subject[]
    : []
  const selectedSubject = subjects.find(s => s.id === selectedSubjectId)
  const currentCoef = (() => {
    if (!selectedSubject || !selectedClass) return null
    const cs = classSubjects.find(cs => cs.class_id === selectedClass.id && cs.subject_id === selectedSubject.id)
    return cs ? Number(cs.coefficient) : null
  })()

  const studentGradesForPeriod = (studentId: string, subjName: string) =>
    grades.filter(g => g.student_id === studentId && g.subject_name === subjName && g.period_name === period && g.academic_year === CURRENT_YEAR)

  useEffect(() => {
    if (!selectedStudentId || !selectedSubject) { setEvalRows([]); return }
    const existing = studentGradesForPeriod(selectedStudentId, selectedSubject.name)
    const rows: EvalRow[] = evaluationTypes.map(et => {
      const match = existing.find(g => g.assessment_name === et)
      if (match) {
        return {
          id: match.id,
          assessment_name: match.assessment_name,
          assessment_type: match.assessment_type || (match.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'),
          score: String(match.score),
          max_score: String(match.max_score),
          is_absent: match.is_absent,
          is_exempt: match.is_exempt,
          not_graded: match.not_graded,
          grade_status: match.grade_status || (match.validated ? 'validated' : 'draft'),
          existing: match,
        }
      }
      return emptyEval(et, et.toLowerCase().includes('composition') ? 'composition' : 'devoir', defaultMax)
    })
    setEvalRows(rows)
  }, [selectedStudentId, selectedSubjectId, period, grades])

  const updateRow = (idx: number, patch: Partial<EvalRow>) => {
    setEvalRows(prev => prev.map((r, i) => i === idx ? { ...r, ...patch } : r))
  }

  const addRow = () => {
    const n = evalRows.filter(r => r.assessment_type === 'devoir').length + 1
    setEvalRows(prev => [...prev, emptyEval(`Devoir ${n}`, 'devoir', defaultMax)])
  }

  const removeRow = (idx: number) => {
    setEvalRows(prev => prev.filter((_, i) => i !== idx))
  }

  const gradeRowsForCalc: GradeRow[] = evalRows
    .filter(r => r.score !== '' || r.is_absent || r.is_exempt || r.not_graded)
    .map(r => ({
      score: parseFloat(r.score) || 0,
      max_score: parseFloat(r.max_score) || 20,
      coefficient: currentCoef ?? 1,
      assessment_type: r.assessment_type,
      is_absent: r.is_absent,
      is_exempt: r.is_exempt,
      not_graded: r.not_graded,
    }))

  const devAvg = devoirAverage20(gradeRowsForCalc, formulaConfig.absence_behavior)
  const compScore = compositionScore20(gradeRowsForCalc)
  const subjAvg = subjectAverage20(gradeRowsForCalc, formulaConfig)
  const pointsPonderes = subjAvg * (currentCoef ?? 0)

  const studentName = (id: string) => {
    const s = students.find(x => x.id === id)
    return s ? `${s.first_name} ${s.last_name}` : '—'
  }

  const getCoefForStudent = (studentId: string, subjectName: string): number => {
    const student = students.find(s => s.id === studentId)
    if (!student) return 1
    const cls = classes.find(c => c.name === student.class_name)
    if (!cls) return 1
    const subj = subjects.find(s => s.name === subjectName)
    if (!subj) return 1
    const cs = classSubjects.find(cs => cs.class_id === cls.id && cs.subject_id === subj.id)
    return cs ? Number(cs.coefficient) : 1
  }

  const filtered = grades.filter(g =>
    g.period_name === period &&
    g.academic_year === CURRENT_YEAR &&
    `${g.subject_name} ${g.assessment_name} ${studentName(g.student_id)}`.toLowerCase().includes(q.toLowerCase())
  )

  const classRanking = useMemo(() => {
    const subjectGroups = new Map<string, { student: Student; subjects: { avg: number; coef: number }[] }>()
    students.forEach(st => {
      const sg = grades.filter(g => g.student_id === st.id && g.period_name === period && g.academic_year === CURRENT_YEAR)
      if (sg.length === 0) return
      const subjMap = new Map<string, GradeRow[]>()
      sg.forEach(g => {
        const rows = subjMap.get(g.subject_name) ?? []
        rows.push({
          score: g.score, max_score: g.max_score, coefficient: g.coefficient,
          assessment_type: g.assessment_type || (g.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'),
          is_absent: g.is_absent, is_exempt: g.is_exempt, not_graded: g.not_graded,
        })
        subjMap.set(g.subject_name, rows)
      })
      const subjAvgs = Array.from(subjMap.entries()).map(([name, rows]) => ({
        avg: subjectAverage20(rows, formulaConfig),
        coef: getCoefForStudent(st.id, name),
      }))
      subjectGroups.set(st.id, { student: st, subjects: subjAvgs })
    })
    return Array.from(subjectGroups.values())
      .map(({ student, subjects }) => ({ student, avg: generalAverage20(subjects), count: subjects.length }))
      .filter(a => a.count > 0)
      .sort((a, b) => b.avg - a.avg)
  }, [grades, students, period, formulaConfig])

  const loadHistory = async (gradeId: string) => {
    const { data } = await supabase.from('grade_history').select('*').eq('grade_id', gradeId).order('created_at', { ascending: false })
    setHistory(data as GradeHistory[])
  }

  const save = async () => {
    if (!school || !selectedStudent || !selectedSubject) return
    setSaving(true); setError('')
    const subjName = selectedSubject.name
    const teacherName = profile?.full_name ?? ''
    for (const row of evalRows) {
      if (row.score === '' && !row.is_absent && !row.is_exempt && !row.not_graded) {
        if (row.id) {
          await supabase.from('grades').delete().eq('id', row.id)
        }
        continue
      }
      const scoreVal = parseFloat(row.score) || 0
      const maxVal = parseFloat(row.max_score) || 20
      if (!row.is_absent && !row.is_exempt && !row.not_graded && scoreVal > maxVal) {
        setError(`${row.assessment_name}: la note ne peut pas dépasser le barème (${maxVal})`)
        setSaving(false); return
      }
      if (scoreVal < 0) {
        setError(`${row.assessment_name}: la note ne peut pas être négative`)
        setSaving(false); return
      }
      const payload = {
        school_id: school.id,
        student_id: selectedStudentId,
        subject_name: subjName,
        assessment_name: row.assessment_name,
        assessment_type: row.assessment_type,
        period_name: period,
        academic_year: CURRENT_YEAR,
        score: scoreVal,
        max_score: maxVal,
        coefficient: currentCoef ?? 1,
        teacher_name: teacherName,
        validated: row.grade_status === 'validated',
        grade_status: row.grade_status,
        is_absent: row.is_absent,
        is_exempt: row.is_exempt,
        not_graded: row.not_graded,
      }
      if (row.id && row.existing) {
        const wasValidated = row.existing.grade_status === 'validated' || row.existing.validated
        if (wasValidated && (scoreVal !== row.existing.score || maxVal !== row.existing.max_score)) {
          await supabase.from('grade_history').insert({
            school_id: school.id,
            grade_id: row.id,
            old_score: row.existing.score,
            new_score: scoreVal,
            old_max_score: row.existing.max_score,
            new_max_score: maxVal,
            modified_by: teacherName,
            modification_reason: row.existing.modification_reason ?? '',
          })
        }
        const { error: updErr } = await supabase.from('grades').update({ ...payload, updated_at: new Date().toISOString(), modified_by: teacherName }).eq('id', row.id)
        if (updErr) { setError(updErr.message); setSaving(false); return }
      } else {
        const { error: insErr } = await supabase.from('grades').insert(payload)
        if (insErr) { setError(insErr.message); setSaving(false); return }
      }
    }
    setSaving(false); setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 2500)
    await load()
  }

  const removeGrade = async (g: Grade) => {
    if (!confirm(`Supprimer la note ${g.subject_name} — ${g.assessment_name} ?`)) return
    const { error: delErr } = await supabase.from('grades').delete().eq('id', g.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Notes & bulletins</h1>
          <p className="text-slate-500 text-sm">{grades.filter(g => g.academic_year === CURRENT_YEAR).length} note(s) · {school.name} · {CURRENT_YEAR}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => nav('/app/reports')} className="btn-ghost"><FileText className="w-4 h-4" /> Bulletins</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {DEFAULT_PERIODS.map(p => (
          <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${period === p ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'}`}>{p}</button>
        ))}
      </div>

      {/* Saisie des notes */}
      <div className="card p-5">
        <h3 className="section-title mb-4 flex items-center gap-2"><Calculator className="w-5 h-5 text-brand-600" /> Saisir les notes — {period}</h3>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="label">Élève *</label>
            <select className="input" value={selectedStudentId} onChange={e => { setSelectedStudentId(e.target.value); setSelectedSubjectId('') }}>
              <option value="">— Choisir un élève —</option>
              {students.filter(s => s.status === 'active').map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Matière *</label>
            <select className="input" value={selectedSubjectId} onChange={e => setSelectedSubjectId(e.target.value)} disabled={!selectedStudentId}>
              <option value="">— Choisir —</option>
              {availableSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {selectedStudentId && availableSubjects.length === 0 && <p className="text-xs text-warning-600 mt-1">Aucune matière pour cette classe. Allez dans Classes → Matières.</p>}
          </div>
          <div>
            <label className="label">Coefficient</label>
            <div className="flex items-center gap-2">
              <input type="number" className="input flex-1 bg-slate-50" value={currentCoef ?? ''} readOnly />
              <span className="badge bg-brand-100 text-brand-700 flex items-center gap-1 whitespace-nowrap"><Lock className="w-3 h-3" /> Auto</span>
            </div>
          </div>
        </div>

        {selectedStudentId && selectedSubjectId && (
          <>
            <div className="bg-slate-50 rounded-xl p-4 mb-4 border border-slate-100">
              <div className="flex items-center gap-2 mb-3 text-sm text-slate-500">
                <Users className="w-4 h-4" />
                <span className="font-medium">{selectedStudent?.first_name} {selectedStudent?.last_name}</span>
                <span className="text-slate-300">·</span>
                <span>{selectedClass?.name}</span>
                <span className="text-slate-300">·</span>
                <span>{selectedSubject?.name}</span>
                <span className="text-slate-300">·</span>
                <span>{period}</span>
              </div>
              <div className="space-y-2">
                {evalRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white rounded-lg p-2.5 border border-slate-100">
                    <div className="col-span-3 sm:col-span-3">
                      <input className="input text-sm" value={row.assessment_name} onChange={e => updateRow(idx, { assessment_name: e.target.value, assessment_type: e.target.value.toLowerCase().includes('composition') ? 'composition' : 'devoir' })} />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input type="number" step="0.25" className="input text-sm" placeholder="Note" value={row.is_absent || row.is_exempt || row.not_graded ? '' : row.score} disabled={row.is_absent || row.is_exempt || row.not_graded}
                        onChange={e => updateRow(idx, { score: e.target.value })} />
                    </div>
                    <div className="col-span-2 sm:col-span-1 text-center text-sm text-slate-400">/ {row.max_score}</div>
                    <div className="col-span-4 sm:col-span-3 flex gap-1">
                      <button type="button" onClick={() => updateRow(idx, { is_absent: !row.is_absent, is_exempt: false, not_graded: false, score: '' })} className={`px-2 py-1 rounded text-xs font-medium ${row.is_absent ? 'bg-danger-100 text-danger-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>Abs.</button>
                      <button type="button" onClick={() => updateRow(idx, { is_exempt: !row.is_exempt, is_absent: false, not_graded: false, score: '' })} className={`px-2 py-1 rounded text-xs font-medium ${row.is_exempt ? 'bg-info-100 text-info-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>Disp.</button>
                      <button type="button" onClick={() => updateRow(idx, { not_graded: !row.not_graded, is_absent: false, is_exempt: false, score: '' })} className={`px-2 py-1 rounded text-xs font-medium ${row.not_graded ? 'bg-warning-100 text-warning-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>N.N.</button>
                    </div>
                    <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1">
                      <select className="input text-xs flex-1" value={row.grade_status} onChange={e => updateRow(idx, { grade_status: e.target.value as 'draft' | 'validated' })}>
                        <option value="draft">Brouillon</option>
                        <option value="validated">Validée</option>
                      </select>
                      <button type="button" onClick={() => removeRow(idx)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    {row.id && row.grade_status === 'validated' && (
                      <div className="col-span-12">
                        <button type="button" onClick={() => { loadHistory(row.id!); setShowHistory(true) }} className="text-xs text-brand-500 hover:underline">Voir l'historique des modifications</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button onClick={addRow} className="btn-ghost mt-3 text-sm"><Plus className="w-3.5 h-3.5" /> Ajouter un devoir</button>
            </div>

            {/* Calculs automatiques */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="rounded-xl bg-brand-50 p-3 text-center">
                <p className="text-xs text-brand-600 font-medium">Moyenne des devoirs</p>
                <p className="font-display text-xl font-bold text-brand-700">{formatGrade(devAvg)}/20</p>
              </div>
              <div className="rounded-xl bg-info-50 p-3 text-center">
                <p className="text-xs text-info-600 font-medium">Composition</p>
                <p className="font-display text-xl font-bold text-info-700">{compScore !== null ? `${formatGrade(compScore)}/20` : '—'}</p>
              </div>
              <div className="rounded-xl bg-success-50 p-3 text-center">
                <p className="text-xs text-success-600 font-medium">Moyenne matière</p>
                <p className="font-display text-xl font-bold text-success-700">{formatGrade(subjAvg)}/20</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {formulaConfig.formula_type === 'simple' ? '(Devoirs + Comp) / 2' : `Devoirs ${formulaConfig.devoir_pct}% · Comp ${formulaConfig.composition_pct}%`}
                </p>
              </div>
              <div className="rounded-xl bg-warning-50 p-3 text-center">
                <p className="text-xs text-warning-600 font-medium">Points pondérés</p>
                <p className="font-display text-xl font-bold text-warning-700">{formatGrade(pointsPonderes)}</p>
                <p className="text-xs text-slate-400 mt-0.5">Coef. {currentCoef ?? 0}</p>
              </div>
            </div>

            {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 mb-4">{error}</div>}
            {savedFlash && <div className="text-sm text-success-700 bg-success-50 border border-success-200 rounded-lg px-3 py-2 mb-4 flex items-center gap-2"><Check className="w-4 h-4" /> Notes enregistrées avec succès.</div>}

            <div className="flex justify-end">
              <button onClick={save} disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Enregistrer les notes</button>
            </div>
          </>
        )}

        {!selectedStudentId && (
          <div className="text-center py-8 text-slate-400">
            <ClipboardList className="w-10 h-10 text-slate-200 mx-auto mb-2" />
            <p className="text-sm">Sélectionnez un élève pour saisir ses notes.</p>
          </div>
        )}
        {selectedStudentId && !selectedSubjectId && (
          <div className="text-center py-8 text-slate-400">
            <p className="text-sm">Sélectionnez une matière pour continuer.</p>
          </div>
        )}
      </div>

      {/* Tableau des notes saisies */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Notes enregistrées — {period}</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-9 w-56" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Élève</th>
                <th className="text-left px-4 py-3 font-semibold">Matière</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Évaluation</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Type</th>
                <th className="text-right px-4 py-3 font-semibold">Note</th>
                <th className="text-right px-4 py-3 font-semibold hidden md:table-cell">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-10">Aucune note pour {period}.</td></tr>
              ) : filtered.map(g => {
                const avg20 = gradePoints20(g.score, g.max_score)
                const statusLabel = g.is_absent ? 'Absent' : g.is_exempt ? 'Dispensé' : g.not_graded ? 'Non noté' : g.grade_status === 'validated' ? 'Validée' : 'Brouillon'
                const statusTone = g.is_absent ? 'bg-danger-100 text-danger-700' : g.is_exempt ? 'bg-info-100 text-info-700' : g.not_graded ? 'bg-warning-100 text-warning-700' : g.grade_status === 'validated' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-600'
                return (
                  <tr key={g.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-800">{studentName(g.student_id)}</td>
                    <td className="px-4 py-3 text-slate-600">{g.subject_name}</td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{g.assessment_name}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{g.assessment_type === 'composition' ? 'Composition' : 'Devoir'}</td>
                    <td className="px-4 py-3 text-right">
                      {g.is_absent || g.is_exempt || g.not_graded ? (
                        <span className="text-slate-400 italic">{statusLabel}</span>
                      ) : (
                        <span className={`font-semibold ${appreciation(avg20).tone}`}>{formatGrade(g.score)}/{g.max_score}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right hidden md:table-cell">
                      <span className={`badge ${statusTone}`}>{statusLabel}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => { setSelectedStudentId(g.student_id); const subj = subjects.find(s => s.name === g.subject_name); if (subj) setSelectedSubjectId(subj.id) }} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => removeGrade(g)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Classement */}
      <div className="card p-5">
        <h3 className="section-title mb-4 flex items-center gap-2"><ClipboardList className="w-5 h-5 text-brand-600" /> Classement — {period}</h3>
        {classRanking.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">Aucune moyenne calculée.</p>
        ) : (
          <div className="space-y-2">
            {classRanking.map((a, i) => {
              const ap = appreciation(a.avg)
              return (
                <div key={a.student.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 hover:bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-gold-100 text-gold-700' : i === 1 ? 'bg-slate-200 text-slate-600' : i === 2 ? 'bg-warning-100 text-warning-700' : 'bg-slate-50 text-slate-400'}`}>{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{a.student.first_name} {a.student.last_name}</p>
                      <p className="text-xs text-slate-400">{a.student.class_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${ap.tone}`}>{formatGrade(a.avg)}/20</p>
                    <p className="text-xs text-slate-400">{ap.label}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <button onClick={() => nav('/app/reports')} className="btn-ghost w-full mt-4"><FileText className="w-4 h-4" /> Générer un bulletin</button>
      </div>

      {/* Historique des modifications */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setShowHistory(false)}>
          <div className="card w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">Historique des modifications</h3>
              <button onClick={() => setShowHistory(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5">
              {history.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">Aucune modification enregistrée.</p>
              ) : (
                <div className="space-y-3">
                  {history.map(h => (
                    <div key={h.id} className="rounded-lg border border-slate-100 p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-slate-700">{h.old_score ?? '—'} → {h.new_score ?? '—'}</span>
                        <span className="text-xs text-slate-400">{new Date(h.created_at).toLocaleString('fr-FR')}</span>
                      </div>
                      <p className="text-xs text-slate-500">Par {h.modified_by || '—'}{h.modification_reason ? ` · ${h.modification_reason}` : ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
