import { useEffect, useState } from 'react'
import {
  Wallet, Loader2, Settings, Lock, Unlock, CheckCircle2, Printer,
  Clock, AlertTriangle, TrendingUp, Users, FileText, Search, X,
  Calculator, ShieldCheck,
} from 'lucide-react'
import { supabase, School, Teacher, TeacherScheduleEntry, TeacherAttendance, TeacherPayrollSettings, TeacherPayrollPeriod } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'

const PAY_TYPE_LABELS: Record<string, string> = {
  hourly: "À l'heure", fixed_monthly: 'Salaire fixe', fixed_plus_overtime: 'Fixe + HS',
}
const PERIOD_STATUS_LABELS: Record<string, string> = { draft: 'Brouillon', validated: 'Validé', locked: 'Verrouillé' }
const PERIOD_STATUS_TONES: Record<string, string> = { draft: 'bg-slate-100 text-slate-600', validated: 'bg-success-100 text-success-700', locked: 'bg-danger-100 text-danger-700' }
const ATT_STATUS_LABELS: Record<string, string> = { pending: 'En attente', present: 'Présent', late: 'Retard', absent: 'Absent', cancelled: 'Annulé', replaced: 'Remplacé' }

const fmtMin = (m: number) => m > 0 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : '0h00'

export default function TeacherPayroll() {
  const { user, profile } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [entries, setEntries] = useState<TeacherScheduleEntry[]>([])
  const [attendance, setAttendance] = useState<TeacherAttendance[]>([])
  const [payrollSettings, setPayrollSettings] = useState<TeacherPayrollSettings[]>([])
  const [payrollPeriods, setPayrollPeriods] = useState<TeacherPayrollPeriod[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [filterTeacher, setFilterTeacher] = useState('')
  const [showSettings, setShowSettings] = useState<Teacher | null>(null)
  const [settingsForm, setSettingsForm] = useState({
    pay_type: 'hourly' as string, hourly_rate: 0, overtime_rate: 0, fixed_monthly_salary: 0, monthly_target_hours: 0,
  })
  const [reportTeacher, setReportTeacher] = useState<string>('')
  const [showReport, setShowReport] = useState(false)

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [tc, en, att, ps, pp] = await Promise.all([
      supabase.from('teachers').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('teacher_schedule_entries').select('*').eq('school_id', s.id),
      supabase.from('teacher_attendance').select('*').eq('school_id', s.id),
      supabase.from('teacher_payroll_settings').select('*').eq('school_id', s.id),
      supabase.from('teacher_payroll_periods').select('*').eq('school_id', s.id),
    ])
    setTeachers(tc.data as Teacher[])
    setEntries(en.data as TeacherScheduleEntry[])
    setAttendance(att.data as TeacherAttendance[])
    setPayrollSettings(ps.data as TeacherPayrollSettings[])
    setPayrollPeriods(pp.data as TeacherPayrollPeriod[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const teacherName = (id: string | null) => {
    if (!id) return '—'
    const t = teachers.find(x => x.id === id)
    return t ? `${t.first_name} ${t.last_name}` : '—'
  }

  const getSettings = (teacherId: string): TeacherPayrollSettings | null => {
    return payrollSettings.find(s => s.teacher_id === teacherId && (!s.effective_to || new Date(s.effective_to) >= new Date())) ?? null
  }

  const teacherStats = (teacherId: string) => {
    const teacherEntries = entries.filter(e => e.teacher_id === teacherId && e.status === 'scheduled')
    const teacherAtt = attendance.filter(a => a.teacher_id === teacherId)
    const monthAtt = teacherAtt.filter(a => {
      const d = new Date(a.attendance_date + 'T00:00:00')
      return d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
    })
    const planned = teacherEntries.reduce((s, e) => s + e.planned_duration_min, 0) * 4 // approx weekly × 4 weeks
    const validated = monthAtt.filter(a => a.validated_at && a.check_in_status !== 'absent' && a.check_in_status !== 'cancelled')
      .reduce((s, a) => s + (a.actual_duration_min ?? 0), 0)
    const absent = monthAtt.filter(a => a.check_in_status === 'absent')
      .reduce((s, a) => {
        const entry = teacherEntries.find(e => e.id === a.schedule_entry_id)
        return s + (entry?.planned_duration_min ?? 0)
      }, 0)
    const late = monthAtt.filter(a => a.check_in_status === 'late').reduce((s, a) => s + a.late_minutes, 0)
    const overtime = monthAtt.reduce((s, a) => s + a.overtime_minutes, 0)
    const coursesDone = monthAtt.filter(a => a.validated_at).length
    const coursesPlanned = monthAtt.length
    return { planned, validated, absent, late, overtime, coursesDone, coursesPlanned }
  }

  const calculatePay = (teacherId: string, stats: ReturnType<typeof teacherStats>) => {
    const ps = getSettings(teacherId)
    if (!ps) return { normalPay: 0, overtimePay: 0, totalPay: 0, hasSettings: false }
    const validatedHours = stats.validated / 60
    const overtimeHours = stats.overtime / 60
    let normalPay = 0, overtimePay = 0
    if (ps.pay_type === 'hourly') {
      normalPay = Math.round(validatedHours * ps.hourly_rate)
      overtimePay = Math.round(overtimeHours * ps.overtime_rate)
    } else if (ps.pay_type === 'fixed_monthly') {
      normalPay = ps.fixed_monthly_salary
    } else if (ps.pay_type === 'fixed_plus_overtime') {
      normalPay = ps.fixed_monthly_salary
      overtimePay = Math.round(overtimeHours * ps.overtime_rate)
    }
    return { normalPay, overtimePay, totalPay: normalPay + overtimePay, hasSettings: true }
  }

  const filteredTeachers = teachers.filter(t => !filterTeacher || t.id === filterTeacher)

  const preparePayroll = async (teacher: Teacher) => {
    if (!school) return
    const stats = teacherStats(teacher.id)
    const pay = calculatePay(teacher.id, stats)
    const existing = payrollPeriods.find(p => p.teacher_id === teacher.id && p.period_month === selectedMonth && p.period_year === selectedYear)
    if (existing?.status === 'locked') { setError('Période verrouillée — impossible de modifier'); return }
    const payload = {
      school_id: school.id, teacher_id: teacher.id, period_month: selectedMonth, period_year: selectedYear,
      planned_hours_min: stats.planned, validated_hours_min: stats.validated,
      overtime_hours_min: stats.overtime, absent_hours_min: stats.absent, late_minutes_total: stats.late,
      normal_pay: pay.normalPay, overtime_pay: pay.overtimePay, total_pay: pay.totalPay,
      status: 'draft',
    }
    if (existing) {
      await supabase.from('teacher_payroll_periods').update(payload).eq('id', existing.id)
    } else {
      await supabase.from('teacher_payroll_periods').insert(payload)
    }
    await supabase.from('teacher_audit_log').insert({
      school_id: school.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'prepare_payroll', entity_type: 'teacher_payroll', entity_id: teacher.id,
      new_value: payload as Record<string, unknown>,
    })
    load()
  }

  const validatePayroll = async (period: TeacherPayrollPeriod) => {
    await supabase.from('teacher_payroll_periods').update({
      status: 'validated', validated_at: new Date().toISOString(), validated_by: user!.id,
    }).eq('id', period.id)
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'validate_payroll', entity_type: 'teacher_payroll', entity_id: period.id,
    })
    load()
  }

  const lockPayroll = async (period: TeacherPayrollPeriod) => {
    if (!confirm('Verrouiller définitivement ? Toute modification ultérieure créera une trace d\'audit.')) return
    await supabase.from('teacher_payroll_periods').update({
      status: 'locked', locked_at: new Date().toISOString(), locked_by: user!.id,
    }).eq('id', period.id)
    await supabase.from('teacher_audit_log').insert({
      school_id: school!.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'lock_payroll', entity_type: 'teacher_payroll', entity_id: period.id,
    })
    load()
  }

  const saveSettings = async () => {
    if (!showSettings || !school) return
    const existing = payrollSettings.find(s => s.teacher_id === showSettings.id && (!s.effective_to || new Date(s.effective_to) >= new Date()))
    if (existing) {
      await supabase.from('teacher_payroll_settings').update({ ...settingsForm, updated_at: new Date().toISOString() }).eq('id', existing.id)
    } else {
      await supabase.from('teacher_payroll_settings').insert({ ...settingsForm, school_id: school.id, teacher_id: showSettings.id })
    }
    await supabase.from('teacher_audit_log').insert({
      school_id: school.id, user_id: user!.id, user_name: profile?.full_name || '',
      action: 'update_payroll_settings', entity_type: 'teacher_payroll_settings', entity_id: showSettings.id,
      new_value: settingsForm as Record<string, unknown>,
    })
    setShowSettings(null); load()
  }

  const openSettings = (teacher: Teacher) => {
    const ps = getSettings(teacher.id)
    setSettingsForm(ps ? {
      pay_type: ps.pay_type, hourly_rate: ps.hourly_rate, overtime_rate: ps.overtime_rate,
      fixed_monthly_salary: ps.fixed_monthly_salary, monthly_target_hours: ps.monthly_target_hours,
    } : { pay_type: 'hourly', hourly_rate: 5000, overtime_rate: 7500, fixed_monthly_salary: 0, monthly_target_hours: 40 })
    setShowSettings(teacher)
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const monthName = new Date(selectedYear, selectedMonth - 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="page-kicker">Ressources humaines</span>
          <h1 className="page-heading mt-0.5">Paie des enseignants</h1>
          <p className="text-slate-500 text-sm mt-1">Calcul basé sur les heures validées · {school.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input w-auto" value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2026, i).toLocaleDateString('fr-FR', { month: 'long' })}</option>)}
          </select>
          <select className="input w-auto" value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
            <option value={2026}>2026</option><option value={2027}>2027</option>
          </select>
          <button onClick={() => window.print()} className="btn-ghost"><Printer className="w-4 h-4" /> Imprimer</button>
        </div>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><Users className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Enseignants</p><p className="font-display text-lg font-bold text-slate-900">{teachers.length}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-xl bg-success-50 text-success-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Heures validées</p><p className="font-display text-lg font-bold text-slate-900">{fmtMin(teachers.reduce((s, t) => s + teacherStats(t.id).validated, 0))}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-xl bg-warning-50 text-warning-600 flex items-center justify-center"><TrendingUp className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Heures sup.</p><p className="font-display text-lg font-bold text-slate-900">{fmtMin(teachers.reduce((s, t) => s + teacherStats(t.id).overtime, 0))}</p></div>
        <div className="stat-card min-h-[90px]"><div className="w-8 h-8 rounded-xl bg-danger-50 text-danger-600 flex items-center justify-center"><AlertTriangle className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 mt-2">Absences</p><p className="font-display text-lg font-bold text-slate-900">{fmtMin(teachers.reduce((s, t) => s + teacherStats(t.id).absent, 0))}</p></div>
      </div>

      {/* Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <select className="input pl-10" value={filterTeacher} onChange={e => setFilterTeacher(e.target.value)}>
          <option value="">Tous les enseignants</option>
          {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
        </select>
      </div>

      {/* Payroll table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Enseignant</th>
                <th className="text-right px-4 py-3 font-semibold">Prévues</th>
                <th className="text-right px-4 py-3 font-semibold">Validées</th>
                <th className="text-right px-4 py-3 font-semibold hidden md:table-cell">Absences</th>
                <th className="text-right px-4 py-3 font-semibold hidden lg:table-cell">Retards</th>
                <th className="text-right px-4 py-3 font-semibold hidden lg:table-cell">HS</th>
                <th className="text-right px-4 py-3 font-semibold">Tarif/h</th>
                <th className="text-right px-4 py-3 font-semibold">Total à payer</th>
                <th className="text-left px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.map(t => {
                const stats = teacherStats(t.id)
                const pay = calculatePay(t.id, stats)
                const ps = getSettings(t.id)
                const period = payrollPeriods.find(p => p.teacher_id === t.id && p.period_month === selectedMonth && p.period_year === selectedYear)
                return (
                  <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3"><p className="font-medium text-slate-800">{t.first_name} {t.last_name}</p><p className="text-xs text-slate-400">{ps ? PAY_TYPE_LABELS[ps.pay_type] : 'Non configuré'}</p></td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{fmtMin(stats.planned)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">{fmtMin(stats.validated)}</td>
                    <td className="px-4 py-3 text-right text-danger-600 tabular-nums hidden md:table-cell">{fmtMin(stats.absent)}</td>
                    <td className="px-4 py-3 text-right text-warning-600 tabular-nums hidden lg:table-cell">{fmtMin(stats.late)}</td>
                    <td className="px-4 py-3 text-right text-success-600 tabular-nums hidden lg:table-cell">{fmtMin(stats.overtime)}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums whitespace-nowrap">{ps ? formatXAF(ps.hourly_rate) : '—'}</td>
                    <td className="px-4 py-3 text-right font-display font-bold text-slate-900 tabular-nums whitespace-nowrap">{formatXAF(pay.totalPay)}</td>
                    <td className="px-4 py-3"><span className={`badge ${period ? PERIOD_STATUS_TONES[period.status] : 'bg-slate-100 text-slate-500'}`}>{period ? PERIOD_STATUS_LABELS[period.status] : 'Non préparé'}</span></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openSettings(t)} className="p-1.5 rounded-xl hover:bg-brand-50 text-brand-600" title="Paramètres paie"><Settings className="w-4 h-4" /></button>
                        <button onClick={() => { setReportTeacher(t.id); setShowReport(true) }} className="p-1.5 rounded-xl hover:bg-info-50 text-info-600" title="Rapport détaillé"><FileText className="w-4 h-4" /></button>
                        {(!period || period.status === 'draft') && <button onClick={() => preparePayroll(t)} className="p-1.5 rounded-xl hover:bg-brand-50 text-brand-600" title="Préparer la paie"><Calculator className="w-4 h-4" /></button>}
                        {period?.status === 'draft' && <button onClick={() => validatePayroll(period)} className="p-1.5 rounded-xl hover:bg-success-50 text-success-600" title="Valider"><CheckCircle2 className="w-4 h-4" /></button>}
                        {period?.status === 'validated' && <button onClick={() => lockPayroll(period)} className="p-1.5 rounded-xl hover:bg-danger-50 text-danger-600" title="Verrouiller"><Lock className="w-4 h-4" /></button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Settings modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Paramètres de rémunération — {showSettings.first_name} {showSettings.last_name}</h3>
              <button onClick={() => setShowSettings(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="label">Mode de rémunération</label><select className="input" value={settingsForm.pay_type} onChange={e => setSettingsForm({ ...settingsForm, pay_type: e.target.value })}><option value="hourly">Paiement à l'heure</option><option value="fixed_monthly">Salaire mensuel fixe</option><option value="fixed_plus_overtime">Salaire fixe + heures sup.</option></select></div>
              {settingsForm.pay_type !== 'fixed_monthly' && (
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Tarif horaire (FCFA)</label><input type="number" min={0} className="input" value={settingsForm.hourly_rate} onChange={e => setSettingsForm({ ...settingsForm, hourly_rate: parseInt(e.target.value) || 0 })} /></div>
                  <div><label className="label">Tarif HS (FCFA)</label><input type="number" min={0} className="input" value={settingsForm.overtime_rate} onChange={e => setSettingsForm({ ...settingsForm, overtime_rate: parseInt(e.target.value) || 0 })} /></div>
                </div>
              )}
              {settingsForm.pay_type !== 'hourly' && (
                <div><label className="label">Salaire mensuel fixe (FCFA)</label><input type="number" min={0} className="input" value={settingsForm.fixed_monthly_salary} onChange={e => setSettingsForm({ ...settingsForm, fixed_monthly_salary: parseInt(e.target.value) || 0 })} /></div>
              )}
              <div><label className="label">Heures normales mensuelles</label><input type="number" min={0} className="input" value={settingsForm.monthly_target_hours} onChange={e => setSettingsForm({ ...settingsForm, monthly_target_hours: parseInt(e.target.value) || 0 })} /></div>
              <button onClick={saveSettings} className="btn-primary w-full">Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed report modal */}
      {showReport && reportTeacher && (() => {
        const t = teachers.find(x => x.id === reportTeacher)
        if (!t) return null
        const stats = teacherStats(reportTeacher)
        const pay = calculatePay(reportTeacher, stats)
        const ps = getSettings(reportTeacher)
        const teacherEntries = entries.filter(e => e.teacher_id === reportTeacher)
        const teacherAtt = attendance.filter(a => a.teacher_id === reportTeacher && (() => {
          const d = new Date(a.attendance_date + 'T00:00:00')
          return d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
        })())
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="card w-full max-w-3xl max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
                <h3 className="font-display font-semibold text-slate-800">Rapport d'activité — {t.first_name} {t.last_name}</h3>
                <div className="flex gap-2">
                  <button onClick={() => window.print()} className="btn-ghost text-sm"><Printer className="w-4 h-4" /> Imprimer</button>
                  <button onClick={() => setShowReport(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>
              </div>
              <div className="p-5 space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="card p-4"><p className="text-xs text-slate-400">Période</p><p className="font-display font-bold text-slate-800 capitalize">{monthName}</p></div>
                  <div className="card p-4"><p className="text-xs text-slate-400">Mode de rémunération</p><p className="font-display font-bold text-slate-800">{ps ? PAY_TYPE_LABELS[ps.pay_type] : 'Non configuré'}</p></div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="rounded-lg bg-brand-50 p-3"><p className="text-xs text-brand-600">Heures prévues</p><p className="font-display font-bold text-brand-800 text-lg">{fmtMin(stats.planned)}</p></div>
                  <div className="rounded-lg bg-success-50 p-3"><p className="text-xs text-success-600">Heures validées</p><p className="font-display font-bold text-success-800 text-lg">{fmtMin(stats.validated)}</p></div>
                  <div className="rounded-lg bg-danger-50 p-3"><p className="text-xs text-danger-600">Absences</p><p className="font-display font-bold text-danger-800 text-lg">{fmtMin(stats.absent)}</p></div>
                  <div className="rounded-lg bg-warning-50 p-3"><p className="text-xs text-warning-600">Retards</p><p className="font-display font-bold text-warning-800 text-lg">{fmtMin(stats.late)}</p></div>
                </div>

                <div>
                  <h4 className="section-title mb-3">Détail des cours</h4>
                  {teacherAtt.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-4">Aucun cours enregistré pour cette période</p>
                  ) : (
                    <div className="overflow-x-auto"><table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase"><tr>
                        <th className="text-left px-3 py-2 font-semibold">Date</th>
                        <th className="text-left px-3 py-2 font-semibold hidden sm:table-cell">Classe</th>
                        <th className="text-left px-3 py-2 font-semibold">Matière</th>
                        <th className="text-right px-3 py-2 font-semibold">Prévu</th>
                        <th className="text-right px-3 py-2 font-semibold">Validé</th>
                        <th className="text-left px-3 py-2 font-semibold">Statut</th>
                      </tr></thead>
                      <tbody>
                        {teacherAtt.map(a => {
                          const entry = teacherEntries.find(e => e.id === a.schedule_entry_id)
                          return (
                            <tr key={a.id} className="border-t border-slate-100">
                              <td className="px-3 py-2 text-slate-600">{a.attendance_date}</td>
                              <td className="px-3 py-2 text-slate-600 hidden sm:table-cell">{entry?.class_name ?? '—'}</td>
                              <td className="px-3 py-2 font-medium text-slate-700">{entry?.subject_name ?? '—'}</td>
                              <td className="px-3 py-2 text-right text-slate-500 tabular-nums">{entry ? fmtMin(entry.planned_duration_min) : '—'}</td>
                              <td className="px-3 py-2 text-right text-slate-700 tabular-nums">{a.actual_duration_min ? fmtMin(a.actual_duration_min) : a.check_in_status === 'absent' ? '0h00' : '—'}</td>
                              <td className="px-3 py-2"><span className="badge bg-slate-100 text-slate-600 text-xs">{ATT_STATUS_LABELS[a.check_in_status]}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table></div>
                  )}
                </div>

                {/* Pay calculation */}
                <div className="card p-5 bg-slate-50">
                  <h4 className="section-title mb-3 flex items-center gap-2"><Calculator className="w-4 h-4" /> Calcul de la rémunération</h4>
                  {ps ? (
                    <div className="space-y-2 text-sm">
                      {ps.pay_type === 'hourly' && <div className="flex justify-between"><span className="text-slate-600">Heures normales ({fmtMin(stats.validated)} × {formatXAF(ps.hourly_rate)})</span><span className="font-semibold text-slate-800 tabular-nums">{formatXAF(pay.normalPay)}</span></div>}
                      {ps.pay_type === 'fixed_monthly' && <div className="flex justify-between"><span className="text-slate-600">Salaire fixe</span><span className="font-semibold text-slate-800 tabular-nums">{formatXAF(pay.normalPay)}</span></div>}
                      {ps.pay_type === 'fixed_plus_overtime' && <div className="flex justify-between"><span className="text-slate-600">Salaire de base</span><span className="font-semibold text-slate-800 tabular-nums">{formatXAF(pay.normalPay)}</span></div>}
                      {pay.overtimePay > 0 && <div className="flex justify-between"><span className="text-slate-600">Heures sup. ({fmtMin(stats.overtime)} × {formatXAF(ps.overtime_rate)})</span><span className="font-semibold text-slate-800 tabular-nums">{formatXAF(pay.overtimePay)}</span></div>}
                      <div className="flex justify-between pt-2 border-t border-slate-200"><span className="font-display font-bold text-slate-900">TOTAL À PAYER</span><span className="font-display font-bold text-brand-700 text-lg tabular-nums">{formatXAF(pay.totalPay)}</span></div>
                    </div>
                  ) : <p className="text-sm text-slate-400">Paramètres de rémunération non configurés. Cliquez sur l'icône paramètres pour les définir.</p>}
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
