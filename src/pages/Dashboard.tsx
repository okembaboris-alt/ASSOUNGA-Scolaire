import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, Wallet, CalendarCheck, TrendingUp, ArrowRight, Plus,
  GraduationCap, FileText, Bus, Utensils, Receipt, Building2,
  IdCard, UserCog, ClipboardList, AlertTriangle, Clock, UserPlus,
  Megaphone, CheckCircle2, Camera, Upload, Loader2, Images,
} from 'lucide-react'
import { supabase, School, Student, Payment, Enrollment, Teacher, Attendance as AttRecord } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate, formatNumber, formatPercent, greeting, initials } from '../lib/format'
import { getLogoUrl } from '../lib/logo'
import StatCard from '../components/StatCard'

export default function Dashboard() {
  const { user, profile } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [counts, setCounts] = useState({ students: 0, enrollments: 0, pending: 0, payments: 0, attendance: 0, revenue: 0, teachers: 0, unpaid: 0 })
  const [recentPayments, setRecentPayments] = useState<Payment[]>([])
  const [recentEnrollments, setRecentEnrollments] = useState<Enrollment[]>([])
  const [allEnrollments, setAllEnrollments] = useState<Pick<Enrollment, 'created_at'>[]>([])
  const [loading, setLoading] = useState(true)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [revenueFilter, setRevenueFilter] = useState<'today' | 'week' | 'month' | 'year'>('month')
  const [allPayments, setAllPayments] = useState<Payment[]>([])
  const [allStudents, setAllStudents] = useState<Student[]>([])
  const [todayAttendance, setTodayAttendance] = useState<AttRecord[]>([])
  const [photoClass, setPhotoClass] = useState<string>('')
  const [uploadingId, setUploadingId] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).order('created_at').maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      if ((s as School).logo_path) setLogoUrl(await getLogoUrl((s as School).logo_path))

      const [st, enr, pay, att, pen, tch, attRows, stRows] = await Promise.all([
        supabase.from('students').select('id, gender, level_name', { count: 'exact' }).eq('school_id', s.id).eq('status', 'active'),
        supabase.from('enrollments').select('id, created_at', { count: 'exact' }).eq('school_id', s.id),
        supabase.from('payments').select('amount, paid_at, status').eq('school_id', s.id),
        supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('school_id', s.id).eq('attendance_date', new Date().toISOString().slice(0, 10)),
        supabase.from('enrollments').select('id', { count: 'exact', head: true }).eq('school_id', s.id).eq('status', 'pending'),
        supabase.from('teachers').select('id', { count: 'exact', head: true }).eq('school_id', s.id),
        supabase.from('attendance').select('*').eq('school_id', s.id).eq('attendance_date', new Date().toISOString().slice(0, 10)),
        supabase.from('students').select('*').eq('school_id', s.id).eq('status', 'active'),
      ])
      setAllStudents(stRows.data as Student[])
      setAllEnrollments((enr.data ?? []) as Pick<Enrollment, 'created_at'>[])
      setTodayAttendance(attRows.data as AttRecord[])
      const paidPayments = (pay.data ?? []).filter(p => p.status === 'paid')
      const revenue = paidPayments.reduce((sum, p) => sum + (p.amount || 0), 0)
      const unpaid = (pay.data ?? []).filter(p => p.status === 'pending').reduce((s, p) => s + (p.amount || 0), 0)
      setCounts({
        students: st.count ?? 0,
        enrollments: enr.count ?? 0,
        pending: pen.count ?? 0,
        payments: paidPayments.length,
        attendance: att.count ?? 0,
        revenue,
        teachers: tch.count ?? 0,
        unpaid,
      })
      const { data: rp } = await supabase.from('payments').select('*').eq('school_id', s.id).order('paid_at', { ascending: false }).limit(5)
      setRecentPayments(rp as Payment[])
      setAllPayments((pay.data ?? []) as Payment[])
      const { data: re } = await supabase.from('enrollments').select('*').eq('school_id', s.id).order('created_at', { ascending: false }).limit(4)
      setRecentEnrollments(re as Enrollment[])
      setLoading(false)
    })()
  }, [user])

  if (loading) return (
    <div className="space-y-4">
      <div className="skeleton h-20 w-full" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0,1,2,3].map(i => <div key={i} className="skeleton h-32" />)}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="skeleton h-64" />
        <div className="skeleton h-64" />
      </div>
    </div>
  )

  if (!school) {
    return (
      <div className="card p-10 text-center max-w-lg mx-auto animate-scale-in">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mx-auto mb-5">
          <Building2 className="w-8 h-8" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-900">Bienvenue sur ASSOUNGA Gestion scolaire</h2>
        <p className="text-slate-500 mt-2 text-sm">Pour commencer, créez votre établissement. Vous pourrez ensuite ajouter vos élèves, paiements et présences.</p>
        <Link to="/app/settings" className="btn-primary mt-5 inline-flex"><Plus className="w-4 h-4" /> Créer mon établissement</Link>
      </div>
    )
  }

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const alerts: { icon: any; text: string; to: string; tone: string }[] = []
  if (counts.unpaid > 0) alerts.push({ icon: Wallet, text: `${formatXAF(counts.unpaid)} de frais impayés`, to: '/app/payments', tone: 'bg-danger-50 text-danger-600' })
  if (counts.pending > 0) alerts.push({ icon: Clock, text: `${counts.pending} inscription(s) en attente de validation`, to: '/app/enrollments', tone: 'bg-warning-50 text-warning-600' })

  const quickActions = [
    { to: '/app/students', label: 'Élève', icon: Users },
    { to: '/app/enrollments', label: 'Inscription', icon: GraduationCap },
    { to: '/app/teachers', label: 'Enseignant', icon: UserCog },
    { to: '/app/payments', label: 'Paiement', icon: Wallet },
    { to: '/app/expenses', label: 'Dépense', icon: Receipt },
    { to: '/app/grades', label: 'Note', icon: ClipboardList },
    { to: '/app/reports', label: 'Bulletin', icon: FileText },
    { to: '/app/attendance', label: 'Présence', icon: CalendarCheck },
  ]

  const months = ['Sep', 'Oct', 'Nov', 'Déc', 'Jan', 'Fév', 'Mar', 'Avr']
  const paidAll = allPayments.filter(p => p.status === 'paid')
  const now2 = new Date()
  const startOfDay = new Date(now2.getFullYear(), now2.getMonth(), now2.getDate())
  const startOfWeek = new Date(startOfDay); startOfWeek.setDate(startOfDay.getDate() - 6)
  const startOfMonth = new Date(now2.getFullYear(), now2.getMonth(), 1)
  const startOfYear = new Date(now2.getFullYear(), 0, 1)

  const revenueByPeriod = {
    today: paidAll.filter(p => p.paid_at && new Date(p.paid_at) >= startOfDay).reduce((s, p) => s + p.amount, 0),
    week: paidAll.filter(p => p.paid_at && new Date(p.paid_at) >= startOfWeek).reduce((s, p) => s + p.amount, 0),
    month: paidAll.filter(p => p.paid_at && new Date(p.paid_at) >= startOfMonth).reduce((s, p) => s + p.amount, 0),
    year: paidAll.filter(p => p.paid_at && new Date(p.paid_at) >= startOfYear).reduce((s, p) => s + p.amount, 0),
  }

  const monthlyRevenue = months.map((_, i) => {
    const m = (8 + i) % 12
    const y = now2.getFullYear() + (8 + i >= 12 ? 1 : 0)
    return paidAll.filter(p => {
      if (!p.paid_at) return false
      const d = new Date(p.paid_at)
      return d.getMonth() === m && d.getFullYear() === y
    }).reduce((s, p) => s + p.amount, 0)
  })
  const maxRev = Math.max(...monthlyRevenue, 1)

  const monthlyEnrollments = months.map((_, i) => {
    const m = (8 + i) % 12
    const y = now2.getFullYear() + (8 + i >= 12 ? 1 : 0)
    return allEnrollments.filter(e => {
      const d = new Date(e.created_at)
      return d.getMonth() === m && d.getFullYear() === y
    }).length
  })
  const maxEnrollments = Math.max(...monthlyEnrollments, 1)

  // Real level distribution
  const levelMap: Record<string, number> = {}
  allStudents.forEach(s => {
    const lv = s.level_name || 'Autre'
    levelMap[lv] = (levelMap[lv] || 0) + 1
  })
  const levelColors = ['bg-brand-400', 'bg-brand-500', 'bg-brand-600', 'bg-brand-700', 'bg-brand-800', 'bg-info-500']
  const levelData = Object.entries(levelMap).map(([label, count], i) => ({
    label, count, pct: allStudents.length > 0 ? Math.round((count / allStudents.length) * 100) : 0, color: levelColors[i % levelColors.length],
  })).sort((a, b) => b.count - a.count)

  // Real gender distribution
  const maleCount = allStudents.filter(s => s.gender === 'M').length
  const femaleCount = allStudents.filter(s => s.gender === 'F').length
  const malePct = allStudents.length > 0 ? Math.round((maleCount / allStudents.length) * 100) : 0
  const femalePct = allStudents.length > 0 ? Math.round((femaleCount / allStudents.length) * 100) : 0

  // Real attendance stats
  const attPresent = todayAttendance.filter(a => a.status === 'present').length
  const attAbsent = todayAttendance.filter(a => a.status === 'absent').length
  const attLate = todayAttendance.filter(a => a.status === 'late').length
  const attJustified = todayAttendance.filter(a => a.status === 'justified').length
  const attTotal = todayAttendance.length
  const attRate = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="page-kicker">{today}</p>
          <h1 className="page-heading mt-0.5">{greeting()}, {profile?.full_name?.split(' ')[0] || 'Directeur'} 👋</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            {logoUrl && <img src={logoUrl} alt="logo" className="w-5 h-5 rounded object-contain" />}
            {school.name} · {school.city}, {school.country}
          </p>
        </div>
        <Link to="/app/students" className="btn-primary"><Plus className="w-4 h-4" /> Inscrire un élève</Link>
      </div>

      <section className="relative isolate min-h-[230px] overflow-hidden rounded-3xl bg-brand-950 shadow-[0_24px_60px_-28px_rgba(10,34,62,0.5)]">
        <img
          src="/images/Image_ChatGPT_5_oct._2026,_23_46_32.png"
          alt="Élèves et enseignant en classe, en train de travailler"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/95 via-brand-950/75 to-brand-950/15" />
        <div className="relative flex min-h-[230px] max-w-xl flex-col justify-center px-6 py-8 sm:px-8 lg:px-10">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">La vie de votre établissement</span>
          <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">Chaque journée compte.</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/75 sm:text-base">
            Suivez les élèves, accompagnez les enseignants et gardez toute votre école organisée depuis un seul espace.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-white/80">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">Élèves</span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">Pédagogie</span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">Suivi quotidien</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Élèves inscrits" value={counts.students} detail="Année scolaire en cours" trend={`${counts.students} actif(s)`} color="bg-brand-50 text-brand-600" delay={0} />
        <StatCard icon={UserCog} label="Enseignants" value={counts.teachers} detail="Corps enseignant" trend={`${counts.teachers} prof(s)`} color="bg-info-50 text-info-600" delay={80} />
        <StatCard icon={GraduationCap} label="Inscriptions" value={counts.enrollments} detail={`${counts.pending} en attente`} trend={`${counts.enrollments} total`} color="bg-warning-50 text-warning-600" delay={160} />
        <StatCard icon={Wallet} label="Recettes scolaires" value={revenueByPeriod[revenueFilter]} isCurrency detail="Paiements confirmés" trend={`${counts.payments} encaiss.`} color="bg-success-50 text-success-600" delay={240} />
      </div>

      {counts.unpaid > 0 && (
        <div className="card p-4 border-danger-200 bg-danger-50/50 flex items-center gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-lg bg-danger-100 text-danger-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-danger-800 text-sm">Impayés en cours</p>
            <p className="text-xs text-danger-600 font-semibold tabular-nums">{formatXAF(counts.unpaid)} de frais non réglés</p>
          </div>
          <Link to="/app/payments" className="btn-danger text-sm">Voir les impayés</Link>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div><h3 className="section-title">Recettes scolaires</h3><p className="text-xs text-slate-400">Évolution des encaissements</p></div>
            <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
              {(['today', 'week', 'month', 'year'] as const).map(f => (
                <button key={f} onClick={() => setRevenueFilter(f)} className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${revenueFilter === f ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
                  {f === 'today' ? 'Jour' : f === 'week' ? '7j' : f === 'month' ? '30j' : 'Année'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-baseline gap-3 mb-4">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">{formatXAF(revenueByPeriod[revenueFilter])}</p>
            {revenueByPeriod[revenueFilter] > 0 && <span className="badge bg-success-100 text-success-700">{paidAll.filter(p => {
              const d = p.paid_at ? new Date(p.paid_at) : null
              if (!d) return false
              if (revenueFilter === 'today') return d >= startOfDay
              if (revenueFilter === 'week') return d >= startOfWeek
              if (revenueFilter === 'month') return d >= startOfMonth
              return d >= startOfYear
            }).length} encaissement(s)</span>}
          </div>
          <div className="h-44 flex items-end gap-2 px-2">
            {monthlyRevenue.map((rev, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                <div className="w-full max-w-8 rounded-t-md bg-brand-500/80 hover:bg-brand-600 transition-all duration-200 cursor-default relative" style={{ height: `${(rev / maxRev) * 100}%`, minHeight: rev > 0 ? '4px' : '0' }}>
                  {rev > 0 && <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition pointer-events-none whitespace-nowrap bg-slate-800 text-white text-[9px] font-semibold px-2 py-1 rounded shadow-lg z-10">{formatXAF(rev)}</div>}
                </div>
                <span className="text-[10px] text-slate-400">{months[i]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Répartition par niveau</h3>
          {levelData.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">Aucun élève.</p>
          ) : (
            <div className="space-y-3">
              {levelData.map((r, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1"><span className="text-sm font-medium text-slate-700">{r.label}</span><span className="text-xs font-semibold text-slate-500 tabular-nums">{formatPercent(r.pct)}</span></div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full ${r.color} rounded-full transition-all duration-700`} style={{ width: `${r.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400 mb-2">Répartition par sexe</p>
            <div className="flex gap-3">
              <div className="flex-1 rounded-lg bg-info-50 p-3 text-center"><p className="text-xs text-info-600 font-medium">Garçons</p><p className="font-display text-lg font-bold text-info-700 tabular-nums">{formatPercent(malePct)}</p></div>
              <div className="flex-1 rounded-lg bg-accent-50 p-3 text-center"><p className="text-xs text-accent-600 font-medium">Filles</p><p className="font-display text-lg font-bold text-accent-700 tabular-nums">{formatPercent(femalePct)}</p></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5">
          <h3 className="section-title mb-4">Inscriptions par mois</h3>
          <div className="h-44 flex items-end gap-3 border-b border-slate-100 px-2 pt-4">
            {monthlyEnrollments.map((count, index) => (
              <div key={index} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full max-w-8 rounded-t-md bg-accent-500/80 hover:bg-accent-600 transition-all duration-200 cursor-default" style={{ height: `${(count / maxEnrollments) * 100}%`, minHeight: count > 0 ? '4px' : '0' }} title={`${count} inscription(s)`} />
                <span className="text-[10px] text-slate-400">{months[index]}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="badge bg-accent-50 text-accent-700 tabular-nums">Total : {formatNumber(counts.enrollments)}</span>
            <Link to="/app/enrollments" className="text-xs text-brand-500 hover:underline">Détails</Link>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Présence des élèves</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-lg bg-success-50 p-3"><p className="text-xs text-success-600 font-medium">Présents</p><p className="font-display text-xl font-bold text-success-700">{attPresent}</p></div>
            <div className="rounded-lg bg-danger-50 p-3"><p className="text-xs text-danger-600 font-medium">Absents</p><p className="font-display text-xl font-bold text-danger-700">{attAbsent}</p></div>
            <div className="rounded-lg bg-warning-50 p-3"><p className="text-xs text-warning-600 font-medium">Retards</p><p className="font-display text-xl font-bold text-warning-700">{attLate}</p></div>
            <div className="rounded-lg bg-info-50 p-3"><p className="text-xs text-info-600 font-medium">Justifiés</p><p className="font-display text-xl font-bold text-info-700">{attJustified}</p></div>
          </div>
          <div className="flex items-center justify-between mb-2"><span className="text-xs text-slate-500">Taux de présence</span><span className="text-sm font-bold text-success-600 tabular-nums">{formatPercent(attRate)}</span></div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-success-500 rounded-full transition-all duration-700" style={{ width: `${attRate}%` }} /></div>
          {attTotal === 0 && <p className="text-xs text-slate-400 mt-2 text-center">Aucune présence enregistrée aujourd'hui.</p>}
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Alertes & actions</h3>
          {alerts.length === 0 ? (
            <div className="empty-state"><CheckCircle2 className="w-8 h-8 text-success-400" /><p className="text-sm text-slate-400">Aucune alerte. Tout est à jour !</p></div>
          ) : (
            <div className="space-y-2">
              {alerts.map((a, i) => (
                <Link key={i} to={a.to} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition group">
                  <div className={`w-8 h-8 rounded-lg ${a.tone} flex items-center justify-center shrink-0`}><a.icon className="w-4 h-4" /></div>
                  <p className="text-sm text-slate-700 flex-1">{a.text}</p>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-500" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Derniers paiements</h3>
            <Link to="/app/payments" className="text-sm text-brand-500 hover:underline inline-flex items-center gap-1">Voir tout <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          {recentPayments.length === 0 ? (
            <div className="empty-state"><Wallet className="w-10 h-10 text-slate-200" /><p className="text-sm text-slate-400">Aucun paiement pour le moment.</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wide">
                    <th className="text-left py-2.5 font-semibold">Payeur</th>
                    <th className="text-left py-2.5 font-semibold hidden sm:table-cell">Type</th>
                    <th className="text-left py-2.5 font-semibold hidden md:table-cell">Date</th>
                    <th className="text-right py-2.5 font-semibold">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map(p => (
                    <tr key={p.id} className="border-b border-slate-50 last:border-0 hover:bg-brand-50/30">
                      <td className="py-3 text-slate-800 font-medium">{p.payer_name}</td>
                      <td className="py-3 text-slate-500 hidden sm:table-cell">{p.fee_type}</td>
                      <td className="py-3 text-slate-400 hidden md:table-cell">{formatDate(p.paid_at)}</td>
                      <td className="py-3 text-right font-semibold text-success-600 tabular-nums whitespace-nowrap">{formatXAF(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Actions rapides</h3>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map(a => (
              <Link key={a.to} to={a.to} className="flex flex-col items-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition group">
                <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-100 transition">
                  <a.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-slate-700 text-center">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {allStudents.length > 0 && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="section-title flex items-center gap-2"><Images className="w-5 h-5 text-brand-600" /> Photos des élèves par classe</h3>
            <select className="input max-w-xs" value={photoClass} onChange={e => setPhotoClass(e.target.value)}>
              <option value="">Toutes les classes</option>
              {[...new Set(allStudents.map(s => s.class_name).filter(Boolean))].sort().map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {(() => {
            const list = photoClass ? allStudents.filter(s => s.class_name === photoClass) : allStudents
            if (list.length === 0) return <p className="text-sm text-slate-400 text-center py-6">Aucun élève dans cette classe.</p>
            return (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                {list.map(s => (
                  <div key={s.id} className="flex flex-col items-center gap-1.5 group">
                    <div className="relative">
                      {s.photo_url ? (
                        <img src={s.photo_url} alt={s.first_name} className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 group-hover:border-brand-400 transition" />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-300 flex items-center justify-center text-sm font-bold border-2 border-dashed border-slate-200 group-hover:border-brand-400 transition">{initials(s.first_name, s.last_name)}</div>
                      )}
                      <label className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center cursor-pointer hover:bg-brand-50 text-brand-600 transition">
                        {uploadingId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                        <input type="file" accept="image/*" className="hidden" onChange={async e => {
                          const f = e.target.files?.[0]; if (!f || !school) return
                          setUploadingId(s.id)
                          const ext = f.name.split('.').pop()?.toLowerCase() ?? 'jpg'
                          const path = `${school.id}/${s.id}.${ext}`
                          const { error } = await supabase.storage.from('student-photos').upload(path, f, { upsert: true })
                          if (!error) {
                            const { data: pub } = supabase.storage.from('student-photos').getPublicUrl(path)
                            await supabase.from('students').update({ photo_url: pub.publicUrl }).eq('id', s.id)
                            setAllStudents(prev => prev.map(x => x.id === s.id ? { ...x, photo_url: pub.publicUrl } : x))
                          }
                          setUploadingId(null)
                        }} />
                      </label>
                    </div>
                    <p className="text-xs font-medium text-slate-700 text-center leading-tight">{s.first_name}</p>
                    <p className="text-xs text-slate-400 text-center leading-tight">{s.last_name}</p>
                  </div>
                ))}
              </div>
            )
          })()}
          <p className="text-xs text-slate-400 mt-4 text-center">Cliquez sur l'icône appareil photo pour ajouter ou modifier la photo d'un élève.</p>
        </div>
      )}

      {recentEnrollments.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Dernières demandes d'inscription</h3>
            <Link to="/app/enrollments" className="text-sm text-brand-500 hover:underline inline-flex items-center gap-1">Voir tout <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentEnrollments.map(e => (
              <div key={e.id} className="rounded-xl border border-slate-200/60 p-3 hover:border-brand-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">{e.enrollment_number}</span>
                  <span className={`badge ${e.status === 'pending' ? 'bg-warning-100 text-warning-700' : e.status === 'approved' ? 'bg-success-100 text-success-700' : e.status === 'converted' ? 'bg-info-100 text-info-700' : 'bg-danger-100 text-danger-700'}`}>
                    {e.status === 'pending' ? 'En attente' : e.status === 'approved' ? 'Approuvé' : e.status === 'converted' ? 'Converti' : 'Rejeté'}
                  </span>
                </div>
                <p className="font-medium text-slate-900 text-sm">{e.first_name} {e.last_name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{e.requested_class} · {e.enrollment_type}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
