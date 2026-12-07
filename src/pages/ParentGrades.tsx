import { useState, useMemo } from 'react'
import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { Grade } from '../lib/supabase'
import { formatGrade, appreciation } from '../lib/grades'
import { FileText, Download } from 'lucide-react'

const PERIODS = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3']

export default function ParentGrades() {
  const { school } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, childAverage, CURRENT_YEAR } = useParentData()
  const [period, setPeriod] = useState('Trimestre 1')

  const child = kids.find(k => k.id === selectedChildId)
  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  const periodGrades = useMemo(() => {
    if (!childData) return []
    return childData.grades.filter(g => g.period_name === period && g.grade_status === 'validated')
  }, [childData, period])

  const subjectMap = useMemo(() => {
    const map = new Map<string, Grade[]>()
    periodGrades.forEach(g => {
      const arr = map.get(g.subject_name) ?? []
      arr.push(g)
      map.set(g.subject_name, arr)
    })
    return map
  }, [periodGrades])

  const subjects = Array.from(subjectMap.entries()).map(([name, grades]) => {
    const devoirs = grades.filter(g => g.assessment_type === 'devoir')
    const examen = grades.find(g => g.assessment_type === 'composition' || g.assessment_type === 'examen')
    const scores = grades.filter(g => !g.is_absent && !g.is_exempt && !g.not_graded)
    const avg = scores.length > 0 ? (scores.reduce((s, g) => s + (g.score / g.max_score) * 20, 0) / scores.length) : 0
    const coef = grades[0]?.coefficient ?? 1
    return {
      name,
      devoir1: devoirs[0],
      devoir2: devoirs[1],
      examen,
      avg: avg,
      coef,
      weighted: avg * coef,
      appreciation: appreciation(avg),
    }
  })

  const generalAvg = childAverage(period) ?? 0
  const strongSubjects = [...subjects].sort((a, b) => b.avg - a.avg).slice(0, 3)
  const weakSubjects = [...subjects].sort((a, b) => a.avg - b.avg).slice(0, 3)

  // Period averages for chart
  const periodAverages = PERIODS.map(p => childAverage(p) ?? 0).filter(a => a > 0)
  const maxAvg = Math.max(...periodAverages, 1)

  return (
    <div className="space-y-5">
      {/* Child selector */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button key={k.id} onClick={() => setSelectedChildId(k.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-300'}`}>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Notes & Résultats</h1>
          <p className="text-sm text-slate-500">{child.first_name} {child.last_name} — {CURRENT_YEAR}</p>
        </div>
      </div>

      {/* Period tabs */}
      <div className="flex bg-slate-100 rounded-xl p-1">
        {PERIODS.map(p => (
          <button key={p} onClick={() => setPeriod(p)} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${period === p ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
            {p}
          </button>
        ))}
      </div>

      {/* General average + evolution */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Moyenne générale</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{generalAvg > 0 ? `${formatGrade(generalAvg)}/20` : '—'}</p>
          {generalAvg > 0 && <p className={`text-xs mt-0.5 ${appreciation(generalAvg).tone}`}>{appreciation(generalAvg).label}</p>}
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Matière la plus forte</p>
          {strongSubjects[0] ? (
            <>
              <p className="text-sm font-bold text-slate-900 mt-1 truncate">{strongSubjects[0].name}</p>
              <p className="text-xs text-emerald-600 mt-0.5">{formatGrade(strongSubjects[0].avg)}/20</p>
            </>
          ) : <p className="text-sm text-slate-400 mt-1">—</p>}
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">À améliorer</p>
          {weakSubjects[0] ? (
            <>
              <p className="text-sm font-bold text-slate-900 mt-1 truncate">{weakSubjects[0].name}</p>
              <p className="text-xs text-amber-600 mt-0.5">{formatGrade(weakSubjects[0].avg)}/20</p>
            </>
          ) : <p className="text-sm text-slate-400 mt-1">—</p>}
        </div>
      </div>

      {/* Evolution chart */}
      {periodAverages.length > 0 && (
        <div className="card p-5">
          <h2 className="section-title text-sm mb-4">Évolution de la moyenne</h2>
          <div className="flex items-end gap-4 h-32">
            {PERIODS.map((p, i) => {
              const a = childAverage(p) ?? 0
              if (a === 0) return <div key={i} className="flex-1 flex flex-col items-center gap-2"><div className="w-full bg-slate-100 rounded-t-lg" style={{ height: '8%' }} /><p className="text-[10px] text-slate-400">{p}</p></div>
              const h = Math.max((a / 20) * 100, 5)
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <p className="text-xs font-bold text-slate-700">{formatGrade(a)}</p>
                  <div className="w-full bg-brand-500 rounded-t-lg transition-all duration-500 hover:bg-brand-600" style={{ height: `${h}%` }} />
                  <p className="text-[10px] text-slate-400 text-center">{p.replace('Trimestre ', 'T')}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Grades table */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-sm">{period} — Détail par matière</h2>
        </div>
        {subjects.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Aucune note publiée pour cette période.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="text-left px-4 py-2.5 font-semibold">Matière</th>
                  <th className="text-center px-2 py-2.5 font-semibold">Devoir 1</th>
                  <th className="text-center px-2 py-2.5 font-semibold">Devoir 2</th>
                  <th className="text-center px-2 py-2.5 font-semibold">Examen</th>
                  <th className="text-center px-2 py-2.5 font-semibold">Coef.</th>
                  <th className="text-center px-2 py-2.5 font-semibold">Moyenne</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Appréciation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {subjects.map((s, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-800">{s.name}</td>
                    <td className="text-center px-2 py-3 text-slate-600">{s.devoir1 ? formatGrade((s.devoir1.score / s.devoir1.max_score) * 20) : '—'}</td>
                    <td className="text-center px-2 py-3 text-slate-600">{s.devoir2 ? formatGrade((s.devoir2.score / s.devoir2.max_score) * 20) : '—'}</td>
                    <td className="text-center px-2 py-3 text-slate-600">{s.examen ? formatGrade((s.examen.score / s.examen.max_score) * 20) : '—'}</td>
                    <td className="text-center px-2 py-3 text-slate-400">{s.coef}</td>
                    <td className="text-center px-2 py-3"><span className="font-bold text-slate-900">{formatGrade(s.avg)}</span></td>
                    <td className="px-4 py-3"><span className={`text-xs ${s.appreciation.tone}`}>{s.appreciation.label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reports section */}
      <div className="card p-5">
        <h2 className="section-title text-sm mb-4">Bulletins scolaires</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PERIODS.map(p => (
            <div key={p} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800">Bulletin {p}</p>
                <p className="text-xs text-slate-400">Année {CURRENT_YEAR}</p>
              </div>
              <button className="text-xs text-brand-600 font-medium hover:underline flex items-center gap-1">
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
