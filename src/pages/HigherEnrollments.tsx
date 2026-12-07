import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { GraduationCap, Plus, X } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type Group = { id: string; name: string }
type AcademicYear = { id: string; year_label: string; is_active: boolean }
type Enrollment = {
  id: string; student_id: string; enrollment_type: string; program_id: string | null;
  level_id: string | null; group_id: string | null; enrollment_fee: number;
  enrollment_date: string; receipt_number: string; payment_status: string; status: string
}

const ENROLL_TYPES: Record<string, string> = { new: 'Nouvelle', re_enrollment: 'Réinscription', transfer: 'Transfert' }
const PAY_STATUS: Record<string, string> = { paid: 'Payé', pending: 'En attente', partial: 'Partiel', unpaid: 'Non payé' }
const ENROLL_STATUS: Record<string, string> = { active: 'Actif', suspended: 'Suspendu', cancelled: 'Annulé', completed: 'Terminé' }

export default function HigherEnrollments() {
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [years, setYears] = useState<AcademicYear[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [eRes, sRes, pRes, lRes, gRes, yRes] = await Promise.all([
      supabase.from('student_enrollments_higher').select('*').eq('school_id', school.id).order('enrollment_date', { ascending: false }),
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id).order('year_number'),
      supabase.from('groups').select('id, name').eq('school_id', school.id),
      supabase.from('academic_years').select('id, year_label, is_active').eq('school_id', school.id).order('year_label', { ascending: false }),
    ])
    setEnrollments(eRes.data ?? [])
    setStudents(sRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setGroups(gRes.data ?? [])
    setYears(yRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const receipt = `INS-${Date.now().toString().slice(-6)}`
    const { error: e } = await supabase.from('student_enrollments_higher').insert({
      school_id: schoolId,
      student_id: form.student_id,
      academic_year_id: form.academic_year_id || null,
      enrollment_type: form.enrollment_type ?? 'new',
      program_id: form.program_id || null,
      level_id: form.level_id || null,
      group_id: form.group_id || null,
      enrollment_fee: parseInt(form.enrollment_fee) || 0,
      receipt_number: receipt,
      payment_status: form.payment_status ?? 'pending',
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cette inscription ?')) return
    await supabase.from('student_enrollments_higher').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Inscriptions</h1>
          <p className="text-sm text-slate-500 mt-1">{enrollments.length} inscription(s)</p>
        </div>
        <button onClick={() => { setError(''); setForm({ student_id: '', academic_year_id: '', enrollment_type: 'new', program_id: '', level_id: '', group_id: '', enrollment_fee: '', payment_status: 'pending' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle inscription</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {enrollments.length === 0 ? (
        <div className="empty-state card p-8"><GraduationCap className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune inscription enregistrée</p></div>
      ) : (
        <div className="table-shell overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="text-left px-4 py-3">Reçu</th>
              <th className="text-left px-4 py-3">Étudiant</th>
              <th className="text-left px-4 py-3 hidden sm:table-cell">Type</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Filière</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Niveau</th>
              <th className="text-left px-4 py-3 hidden lg:table-cell">Paiement</th>
              <th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {enrollments.map(e => {
                const s = students.find(st => st.id === e.student_id)
                const p = programs.find(pp => pp.id === e.program_id)
                const l = levels.find(ll => ll.id === e.level_id)
                return (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{e.receipt_number}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{s ? `${s.first_name} ${s.last_name}` : '—'}</td>
                    <td className="px-4 py-3 hidden sm:table-cell"><span className="badge bg-brand-100 text-brand-700">{ENROLL_TYPES[e.enrollment_type] ?? e.enrollment_type}</span></td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{p?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{l?.name ?? '—'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell"><span className={`badge ${e.payment_status === 'paid' ? 'bg-success-100 text-success-700' : e.payment_status === 'partial' ? 'bg-warning-100 text-warning-700' : 'bg-slate-100 text-slate-500'}`}>{PAY_STATUS[e.payment_status] ?? e.payment_status}</span></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => remove(e.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouvelle inscription</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Type</label><select className="input" value={form.enrollment_type} onChange={e => setForm({ ...form, enrollment_type: e.target.value })}>{Object.entries(ENROLL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label">Année académique</label><select className="input" value={form.academic_year_id} onChange={e => setForm({ ...form, academic_year_id: e.target.value })}><option value="">—</option>{years.map(y => <option key={y.id} value={y.id}>{y.year_label}{y.is_active ? ' (active)' : ''}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              </div>
              <div><label className="label">Groupe</label><select className="input" value={form.group_id} onChange={e => setForm({ ...form, group_id: e.target.value })}><option value="">—</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Frais d'inscription (FCFA)</label><input type="number" className="input" value={form.enrollment_fee} onChange={e => setForm({ ...form, enrollment_fee: e.target.value })} /></div>
                <div><label className="label">Statut paiement</label><select className="input" value={form.payment_status} onChange={e => setForm({ ...form, payment_status: e.target.value })}>{Object.entries(PAY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              </div>
              <button onClick={save} disabled={saving || !form.student_id} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Inscrire'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
