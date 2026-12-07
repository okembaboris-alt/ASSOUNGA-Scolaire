import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'
import { Users, GraduationCap, BookMarked, Wallet, BookOpen, Award, TrendingUp, CalendarRange, UserCog, Briefcase, ClipboardCheck, FileText, School } from 'lucide-react'

export default function HigherDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const [stats, setStats] = useState({
    students: 0, teachers: 0, programs: 0, units: 0, faculties: 0,
    totalCollected: 0, totalUnpaid: 0, newStudents: 0, reRegistered: 0,
    maleCount: 0, femaleCount: 0, diplomas: 0, internships: 0, theses: 0,
  retakeCount: 0,
  byLevel: [] as { name: string; count: number }[],
    byProgram: [] as { name: string; count: number }[],
  })

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
      if (!school) { setLoading(false); return }
      setSchoolId(school.id)
      const sid = school.id

      const [studentsRes, teachersRes, programsRes, unitsRes, facultiesRes, feesRes, paymentsRes, diplomasRes, internshipsRes, thesesRes, retakesRes, levelsRes] = await Promise.all([
        supabase.from('students_higher').select('id, gender, status, level_id, program_id').eq('school_id', sid),
        supabase.from('teachers').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('programs').select('id, name').eq('school_id', sid),
        supabase.from('teaching_units').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('faculties').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('fees_higher').select('amount, amount_paid').eq('school_id', sid),
        supabase.from('payments_higher').select('amount').eq('school_id', sid),
        supabase.from('diplomas').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('internships').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('theses').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('retakes').select('id', { count: 'exact', head: true }).eq('school_id', sid),
        supabase.from('levels').select('id, name').eq('school_id', sid),
      ])

      const students = studentsRes.data ?? []
      const fees = feesRes.data ?? []
      const payments = paymentsRes.data ?? []
      const programs = programsRes.data ?? []
      const levels = levelsRes.data ?? []

      const totalCollected = payments.reduce((s, p) => s + (p.amount || 0), 0)
      const totalUnpaid = fees.reduce((s, f) => s + ((f.amount || 0) - (f.amount_paid || 0)), 0)
      const maleCount = students.filter(s => s.gender === 'M').length
      const femaleCount = students.filter(s => s.gender === 'F').length
      const newStudents = students.filter(s => s.status === 'registered').length
      const reRegistered = students.filter(s => s.status === 're_registered').length

      const levelMap: Record<string, number> = {}
      students.forEach(s => {
        const lvName = levels.find(l => l.id === s.level_id)?.name ?? 'Non assigné'
        levelMap[lvName] = (levelMap[lvName] || 0) + 1
      })
      const programMap: Record<string, number> = {}
      students.forEach(s => {
        const pgName = programs.find(p => p.id === s.program_id)?.name ?? 'Non assigné'
        programMap[pgName] = (programMap[pgName] || 0) + 1
      })

      setStats({
        students: students.length,
        teachers: teachersRes.count ?? 0,
        programs: programsRes.count ?? 0,
        units: unitsRes.count ?? 0,
        faculties: facultiesRes.count ?? 0,
        totalCollected,
        totalUnpaid,
        newStudents,
        reRegistered,
        maleCount,
        femaleCount,
        diplomas: diplomasRes.count ?? 0,
        internships: internshipsRes.count ?? 0,
        theses: thesesRes.count ?? 0,
        retakeCount: retakesRes.count ?? 0,
        byLevel: Object.entries(levelMap).map(([name, count]) => ({ name, count })),
        byProgram: Object.entries(programMap).map(([name, count]) => ({ name, count })),
      })
      setLoading(false)
    })()
  }, [user])

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>
  if (!schoolId) return (
    <div className="empty-state card p-8">
      <School className="w-12 h-12 text-slate-300" />
      <p className="text-slate-500">Aucun établissement configuré. Créez votre établissement dans les paramètres.</p>
      <Link to="/app/settings" className="btn-primary">Configurer l'établissement</Link>
    </div>
  )

  const kpis = [
    { label: 'Étudiants', value: stats.students, icon: Users, color: 'text-brand-600 bg-brand-50' },
    { label: 'Enseignants', value: stats.teachers, icon: UserCog, color: 'text-accent-600 bg-accent-50' },
    { label: 'Filières', value: stats.programs, icon: BookMarked, color: 'text-info-600 bg-info-50' },
    { label: 'Unités (UE)', value: stats.units, icon: BookOpen, color: 'text-gold-600 bg-gold-50' },
    { label: 'Facultés', value: stats.faculties, icon: GraduationCap, color: 'text-success-600 bg-success-50' },
    { label: 'Diplômes', value: stats.diplomas, icon: Award, color: 'text-warning-600 bg-warning-50' },
    { label: 'Stages', value: stats.internships, icon: Briefcase, color: 'text-info-600 bg-info-50' },
    { label: 'Mémoires', value: stats.theses, icon: FileText, color: 'text-brand-600 bg-brand-50' },
  ]

  const maxLevel = Math.max(...stats.byLevel.map(l => l.count), 1)
  const maxProgram = Math.max(...stats.byProgram.map(p => p.count), 1)

  return (
    <div className="space-y-6">
      <div>
        <span className="page-kicker">Enseignement supérieur</span>
        <h1 className="page-heading mt-1">Tableau de bord supérieur</h1>
        <p className="text-sm text-slate-500 mt-1">Vue d'ensemble de votre établissement d'enseignement supérieur</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <div key={i} className="stat-card">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color} mb-3`}>
              <k.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold text-slate-900">{k.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="section-title mb-4">Étudiants par niveau</h3>
          {stats.byLevel.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Aucune donnée</p>
          ) : (
            <div className="space-y-3">
              {stats.byLevel.map((l, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">{l.name === 'N/A' ? 'Non assigné' : l.name}</span>
                    <span className="font-bold text-slate-800">{l.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${(l.count / maxLevel) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Étudiants par filière</h3>
          {stats.byProgram.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Aucune donnée</p>
          ) : (
            <div className="space-y-3">
              {stats.byProgram.map((p, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">{p.name === 'N/A' ? 'Non assigné' : p.name}</span>
                    <span className="font-bold text-slate-800">{p.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-accent-500 transition-all duration-500" style={{ width: `${(p.count / maxProgram) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5">
          <h3 className="section-title mb-4">Répartition par sexe</h3>
          <div className="flex items-center justify-center gap-8 py-4">
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-info-50 flex items-center justify-center mb-2">
                <span className="text-2xl font-display font-bold text-info-700">{stats.maleCount}</span>
              </div>
              <p className="text-xs text-slate-500">Hommes</p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-accent-50 flex items-center justify-center mb-2">
                <span className="text-2xl font-display font-bold text-accent-700">{stats.femaleCount}</span>
              </div>
              <p className="text-xs text-slate-500">Femmes</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Finances</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <span className="text-sm text-slate-600">Total encaissé</span>
              <span className="font-display font-bold text-success-600">{formatXAF(stats.totalCollected)}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <span className="text-sm text-slate-600">Impayés</span>
              <span className="font-display font-bold text-danger-600">{formatXAF(stats.totalUnpaid)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Nouveaux inscrits</span>
              <span className="font-display font-bold text-brand-700">{stats.newStudents}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Réinscrits</span>
              <span className="font-display font-bold text-accent-700">{stats.reRegistered}</span>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Actions rapides</h3>
          <div className="space-y-2">
            <Link to="/app/higher/students" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition group">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100"><Users className="w-4 h-4" /></div>
              <span className="text-sm font-medium text-slate-700">Ajouter un étudiant</span>
            </Link>
            <Link to="/app/higher/programs" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition group">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100"><BookMarked className="w-4 h-4" /></div>
              <span className="text-sm font-medium text-slate-700">Créer une filière</span>
            </Link>
            <Link to="/app/higher/units" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition group">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100"><BookOpen className="w-4 h-4" /></div>
              <span className="text-sm font-medium text-slate-700">Créer une UE</span>
            </Link>
            <Link to="/app/higher/grades" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition group">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100"><ClipboardCheck className="w-4 h-4" /></div>
              <span className="text-sm font-medium text-slate-700">Saisir des notes</span>
            </Link>
            <Link to="/app/higher/finance" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition group">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100"><Wallet className="w-4 h-4" /></div>
              <span className="text-sm font-medium text-slate-700">Enregistrer un paiement</span>
            </Link>
          </div>
        </div>
      </div>

      {stats.retakeCount > 0 && (
        <div className="card p-5 border-warning-200 bg-warning-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-warning-100 text-warning-600 flex items-center justify-center"><TrendingUp className="w-5 h-5" /></div>
            <div>
              <p className="font-display font-bold text-slate-900">{stats.retakeCount} étudiant(s) en session de rattrapage</p>
              <p className="text-sm text-slate-500">Consultez la section Notes & Résultats pour traiter les rattrapages</p>
            </div>
            <Link to="/app/higher/grades" className="btn-ghost ml-auto">Voir les notes</Link>
          </div>
        </div>
      )}
    </div>
  )
}
