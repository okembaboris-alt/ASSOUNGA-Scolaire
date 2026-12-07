import { useEffect, useState, useMemo } from 'react'
import { Loader2, Trophy, TrendingUp, Award, Users, BookOpen, Target, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase, School, Student, Grade, SchoolClass } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatGrade, weightedAverage20, appreciation } from '../lib/grades'

const PERIODS = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'Semestre 1', 'Semestre 2']

const RANK_COLORS = ['bg-gold-100 text-gold-700', 'bg-slate-200 text-slate-600', 'bg-warning-100 text-warning-700']

export default function GlobalResults() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('Trimestre 1')

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      const [st, gr, cls] = await Promise.all([
        supabase.from('students').select('*').eq('school_id', s.id).eq('status', 'active').order('last_name'),
        supabase.from('grades').select('*').eq('school_id', s.id).order('created_at', { ascending: false }),
        supabase.from('classes').select('*').eq('school_id', s.id).order('name'),
      ])
      setStudents(st.data as Student[])
      setGrades(gr.data as Grade[])
      setClasses(cls.data as SchoolClass[])
      setLoading(false)
    })()
  }, [user])

  const periodGrades = grades.filter(g => g.period_name === period)

  // Student averages for the period
  const studentResults = useMemo(() => {
    return students.map(st => {
      const sg = periodGrades.filter(g => g.student_id === st.id)
      const avg = weightedAverage20(sg)
      return { student: st, avg, count: sg.length }
    }).filter(r => r.count > 0).sort((a, b) => b.avg - a.avg)
  }, [students, periodGrades])

  // Overall stats
  const overallAvg = studentResults.length > 0
    ? studentResults.reduce((s, r) => s + r.avg, 0) / studentResults.length
    : 0
  const successRate = studentResults.length > 0
    ? Math.round((studentResults.filter(r => r.avg >= 10).length / studentResults.length) * 100)
    : 0
  const excellenceCount = studentResults.filter(r => r.avg >= 14).length
  const totalGraded = studentResults.length

  // Distribution of averages in brackets
  const distribution = [
    { label: '< 8', count: studentResults.filter(r => r.avg < 8).length, color: 'bg-danger-500' },
    { label: '8-10', count: studentResults.filter(r => r.avg >= 8 && r.avg < 10).length, color: 'bg-warning-500' },
    { label: '10-12', count: studentResults.filter(r => r.avg >= 10 && r.avg < 12).length, color: 'bg-brand-400' },
    { label: '12-14', count: studentResults.filter(r => r.avg >= 12 && r.avg < 14).length, color: 'bg-brand-500' },
    { label: '14-16', count: studentResults.filter(r => r.avg >= 16 && r.avg < 16).length, color: 'bg-success-500' },
    { label: '≥ 16', count: studentResults.filter(r => r.avg >= 16).length, color: 'bg-success-600' },
  ]
  const maxDist = Math.max(...distribution.map(d => d.count), 1)

  // Per-class averages
  const classResults = useMemo(() => {
    const classGroups: Record<string, Student[]> = {}
    students.forEach(st => {
      const key = st.class_name || 'Sans classe'
      if (!classGroups[key]) classGroups[key] = []
      classGroups[key].push(st)
    })
    return Object.entries(classGroups).map(([className, sts]) => {
      const results = sts.map(st => {
        const sg = periodGrades.filter(g => g.student_id === st.id)
        return { student: st, avg: weightedAverage20(sg), count: sg.length }
      }).filter(r => r.count > 0)
      const avg = results.length > 0 ? results.reduce((s, r) => s + r.avg, 0) / results.length : 0
      const passCount = results.filter(r => r.avg >= 10).length
      const passRate = results.length > 0 ? Math.round((passCount / results.length) * 100) : 0
      return { className, avg, passRate, studentCount: sts.length, gradedCount: results.length }
    }).sort((a, b) => b.avg - a.avg)
  }, [students, periodGrades])

  // Per-subject averages
  const subjectResults = useMemo(() => {
    const map: Record<string, { scores: { score: number; max_score: number; coefficient: number }[]; count: number }> = {}
    periodGrades.forEach(g => {
      if (!map[g.subject_name]) map[g.subject_name] = { scores: [], count: 0 }
      map[g.subject_name].scores.push({ score: g.score, max_score: g.max_score, coefficient: g.coefficient })
      map[g.subject_name].count++
    })
    return Object.entries(map).map(([subject, data]) => ({
      subject,
      avg: weightedAverage20(data.scores),
      count: data.count,
    })).sort((a, b) => b.avg - a.avg)
  }, [periodGrades])

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="page-kicker">Pédagogie</p>
          <h1 className="page-heading mt-0.5">Résultats globaux</h1>
          <p className="text-slate-500 text-sm mt-1">{school.name} · {totalGraded} élève(s) évalué(s) · {periodGrades.length} note(s)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${period === p ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'}`}>{p}</button>
          ))}
        </div>
      </div>

      {totalGraded === 0 ? (
        <div className="card p-10 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Aucune note saisie pour {period}. Ajoutez des notes dans la section « Notes & bulletins ».</p>
          <Link to="/app/grades" className="btn-primary mt-4 inline-flex"><BookOpen className="w-4 h-4" /> Saisir des notes</Link>
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="card p-4">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3"><Target className="w-5 h-5" /></div>
              <p className="text-xs text-slate-400 uppercase tracking-wide">Moyenne générale</p>
              <p className="font-display text-xl font-bold text-slate-900">{formatGrade(overallAvg)}/20</p>
              <p className="text-xs text-slate-400 mt-1">{appreciation(overallAvg).label}</p>
            </div>
            <div className="card p-4">
              <div className="w-9 h-9 rounded-xl bg-success-50 text-success-600 flex items-center justify-center mb-3"><TrendingUp className="w-5 h-5" /></div>
              <p className="text-xs text-slate-400 uppercase tracking-wide">Taux de réussite</p>
              <p className="font-display text-xl font-bold text-slate-900">{successRate}%</p>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden mt-2">
                <div className={`h-full rounded-full ${successRate >= 70 ? 'bg-success-500' : successRate >= 50 ? 'bg-warning-500' : 'bg-danger-500'}`} style={{ width: `${successRate}%` }} />
              </div>
            </div>
            <div className="card p-4">
              <div className="w-9 h-9 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center mb-3"><Award className="w-5 h-5" /></div>
              <p className="text-xs text-slate-400 uppercase tracking-wide">Mentions (≥14)</p>
              <p className="font-display text-xl font-bold text-slate-900">{excellenceCount}</p>
              <p className="text-xs text-slate-400 mt-1">Très bien et plus</p>
            </div>
            <div className="card p-4">
              <div className="w-9 h-9 rounded-xl bg-info-50 text-info-600 flex items-center justify-center mb-3"><Users className="w-5 h-5" /></div>
              <p className="text-xs text-slate-400 uppercase tracking-wide">Élèves évalués</p>
              <p className="font-display text-xl font-bold text-slate-900">{totalGraded}</p>
              <p className="text-xs text-slate-400 mt-1">sur {students.length} actifs</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Distribution chart */}
            <div className="card p-5">
              <h3 className="section-title mb-4">Répartition des moyennes</h3>
              <div className="flex items-end gap-3 h-48 border-b border-slate-100 px-2 pt-4">
                {distribution.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-xs font-semibold text-slate-600">{d.count > 0 ? d.count : ''}</span>
                    <div className="w-full max-w-8 rounded-t-md transition-all duration-500 hover:opacity-80 cursor-default" style={{ height: `${(d.count / maxDist) * 100}%`, minHeight: d.count > 0 ? '8px' : '0' }}>
                      <div className={`w-full h-full rounded-t-md ${d.color}`} />
                    </div>
                    <span className="text-[10px] text-slate-400">{d.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-3 text-center">Distribution des moyennes par tranche de notes</p>
            </div>

            {/* Top students ranking */}
            <div className="card p-5">
              <h3 className="section-title mb-4 flex items-center gap-2"><Trophy className="w-5 h-5 text-gold-600" /> Top 10 — {period}</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {studentResults.slice(0, 10).map((r, i) => {
                  const ap = appreciation(r.avg)
                  return (
                    <div key={r.student.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 hover:bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i < 3 ? RANK_COLORS[i] : 'bg-slate-50 text-slate-400'}`}>{i + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{r.student.first_name} {r.student.last_name}</p>
                          <p className="text-xs text-slate-400">{r.student.class_name || '—'} · {r.count} note(s)</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${ap.tone}`}>{formatGrade(r.avg)}/20</p>
                        <p className="text-xs text-slate-400">{ap.label}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Per-class results */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Résultats par classe</h3>
            {classResults.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Aucune donnée par classe.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {classResults.map(c => (
                  <div key={c.className} className="rounded-xl border border-slate-100 p-4 hover:shadow-card transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                        <div>
                          <p className="font-semibold text-slate-800 text-sm">{c.className}</p>
                          <p className="text-xs text-slate-400">{c.gradedCount} évalué(s) / {c.studentCount}</p>
                        </div>
                      </div>
                      <span className={`badge ${c.avg >= 12 ? 'bg-success-100 text-success-700' : c.avg >= 10 ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'}`}>
                        {formatGrade(c.avg)}/20
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <div className="flex items-center justify-between mb-1"><span className="text-xs text-slate-500">Taux de réussite</span><span className="text-xs font-semibold text-slate-700">{c.passRate}%</span></div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${c.passRate >= 70 ? 'bg-success-500' : c.passRate >= 50 ? 'bg-warning-500' : 'bg-danger-500'}`} style={{ width: `${c.passRate}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1"><span className="text-xs text-slate-500">Moyenne classe</span><span className="text-xs font-semibold text-slate-700">{appreciation(c.avg).label}</span></div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${(c.avg / 20) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Per-subject results */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Moyennes par matière</h3>
            {subjectResults.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Aucune donnée par matière.</p>
            ) : (
              <div className="space-y-3">
                {subjectResults.map(s => {
                  const pct = (s.avg / 20) * 100
                  const ap = appreciation(s.avg)
                  return (
                    <div key={s.subject} className="flex items-center gap-3">
                      <div className="flex items-center gap-2 w-40 shrink-0">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-medium text-slate-700 truncate">{s.subject}</span>
                      </div>
                      <div className="flex-1 h-7 bg-slate-50 rounded-lg overflow-hidden">
                        <div className={`h-full rounded-lg flex items-center justify-end pr-2 transition-all duration-500 ${ap.tone.includes('emerald') ? 'bg-success-500' : ap.tone.includes('brand') ? 'bg-brand-500' : ap.tone.includes('amber') ? 'bg-warning-500' : 'bg-danger-500'}`} style={{ width: `${Math.max(pct, 15)}%` }}>
                          <span className="text-xs text-white font-medium">{formatGrade(s.avg)}/20</span>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 w-16 text-right">{s.count} note(s)</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Full ranking table */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Classement général complet</h3>
              <Link to="/app/grades" className="text-sm text-brand-500 hover:underline inline-flex items-center gap-1">Gérer les notes <ChevronRight className="w-3.5 h-3.5" /></Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-400 text-xs uppercase tracking-wide">
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2.5 px-3 font-semibold">Rang</th>
                    <th className="text-left py-2.5 px-3 font-semibold">Élève</th>
                    <th className="text-left py-2.5 px-3 font-semibold hidden sm:table-cell">Classe</th>
                    <th className="text-right py-2.5 px-3 font-semibold hidden md:table-cell">Notes</th>
                    <th className="text-right py-2.5 px-3 font-semibold">Moyenne</th>
                    <th className="text-right py-2.5 px-3 font-semibold hidden sm:table-cell">Mention</th>
                  </tr>
                </thead>
                <tbody>
                  {studentResults.map((r, i) => {
                    const ap = appreciation(r.avg)
                    return (
                      <tr key={r.student.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="py-3 px-3">
                          <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-bold ${i < 3 ? RANK_COLORS[i] : 'bg-slate-50 text-slate-400'}`}>{i + 1}</span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">{r.student.first_name} {r.student.last_name}</td>
                        <td className="py-3 px-3 text-slate-500 hidden sm:table-cell">{r.student.class_name || '—'}</td>
                        <td className="py-3 px-3 text-slate-500 text-right hidden md:table-cell">{r.count}</td>
                        <td className={`py-3 px-3 text-right font-bold ${ap.tone}`}>{formatGrade(r.avg)}/20</td>
                        <td className="py-3 px-3 text-right hidden sm:table-cell"><span className={`badge ${r.avg >= 14 ? 'bg-success-100 text-success-700' : r.avg >= 10 ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'}`}>{ap.label}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
