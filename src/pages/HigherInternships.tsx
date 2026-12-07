import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Briefcase, Plus, X, Pencil } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type Program = { id: string; name: string }
type Internship = {
  id: string; student_id: string; company_name: string; supervisor_name: string;
  start_date: string | null; end_date: string | null; topic: string;
  advisor_name: string; grade: number | null; status: string; appreciation: string
}

const STATUS: Record<string, string> = {
  planned: 'Prévu', in_progress: 'En cours', completed: 'Terminé',
  validated: 'Validé', not_validated: 'Non validé',
}
const STATUS_TONES: Record<string, string> = {
  planned: 'bg-slate-100 text-slate-600', in_progress: 'bg-info-100 text-info-700',
  completed: 'bg-warning-100 text-warning-700', validated: 'bg-success-100 text-success-700',
  not_validated: 'bg-danger-100 text-danger-700',
}
const APPRECIATIONS: Record<string, string> = {
  excellent: 'Excellent', very_good: 'Très bien', good: 'Bien',
  satisfactory: 'Satisfaisant', insufficient: 'Insuffisant', pending: 'En attente',
}

export default function HigherInternships() {
  const { user } = useAuth()
  const [internships, setInternships] = useState<Internship[]>([])
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Internship | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [iRes, sRes, pRes] = await Promise.all([
      supabase.from('internships').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
    ])
    setInternships(iRes.data ?? [])
    setStudents(sRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const openNew = () => {
    setEditing(null)
    setForm({ student_id: '', program_id: '', company_name: '', supervisor_name: '', start_date: '', end_date: '', topic: '', advisor_name: '', status: 'planned', grade: '', appreciation: 'pending' })
    setError(''); setShowForm(true)
  }

  const openEdit = (i: Internship) => {
    setEditing(i)
    setForm({
      student_id: i.student_id, program_id: '', company_name: i.company_name,
      supervisor_name: i.supervisor_name ?? '', start_date: i.start_date ?? '',
      end_date: i.end_date ?? '', topic: i.topic ?? '', advisor_name: i.advisor_name ?? '',
      status: i.status, grade: i.grade !== null ? String(i.grade) : '', appreciation: i.appreciation ?? 'pending',
    })
    setError(''); setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const payload = {
      student_id: form.student_id,
      program_id: form.program_id || null,
      company_name: form.company_name,
      supervisor_name: form.supervisor_name,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      topic: form.topic,
      advisor_name: form.advisor_name,
      status: form.status ?? 'planned',
      grade: form.grade ? parseFloat(form.grade) : null,
      appreciation: form.appreciation ?? 'pending',
    }
    if (editing) {
      const { error: e } = await supabase.from('internships').update(payload).eq('id', editing.id)
      if (e) setError(e.message); else { setShowForm(false); setEditing(null); load() }
    } else {
      const { error: e } = await supabase.from('internships').insert({ school_id: schoolId, ...payload })
      if (e) setError(e.message); else { setShowForm(false); load() }
    }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce stage ?')) return
    await supabase.from('internships').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div><span className="page-kicker">Enseignement supérieur</span><h1 className="page-heading mt-1">Stages</h1><p className="text-sm text-slate-500 mt-1">{internships.length} stage(s)</p></div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau stage</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {internships.length === 0 ? (
        <div className="empty-state card p-8"><Briefcase className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun stage enregistré</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {internships.map(i => {
            const s = students.find(st => st.id === i.student_id)
            return (
              <div key={i.id} className="card p-5">
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-lg bg-info-50 text-info-600 flex items-center justify-center"><Briefcase className="w-5 h-5" /></div>
                  <span className={`badge ${STATUS_TONES[i.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS[i.status] ?? i.status}</span>
                </div>
                <p className="font-display font-bold text-slate-900">{s ? `${s.first_name} ${s.last_name}` : '—'}</p>
                <p className="text-sm text-slate-500 mt-1">{i.company_name}</p>
                {i.topic && <p className="text-xs text-slate-400 mt-1">{i.topic}</p>}
                <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                  {i.start_date && <p>Du {i.start_date} {i.end_date ? `au ${i.end_date}` : ''}</p>}
                  {i.advisor_name && <p>Encadreur: {i.advisor_name}</p>}
                  {i.grade !== null && <p className="font-bold text-slate-700">Note: {i.grade}/20</p>}
                  {i.appreciation && <span className={`badge ${i.appreciation === 'excellent' ? 'bg-success-100 text-success-700' : i.appreciation === 'insufficient' ? 'bg-danger-100 text-danger-700' : 'bg-slate-100 text-slate-600'}`}>{APPRECIATIONS[i.appreciation] ?? i.appreciation}</span>}
                </div>
                <div className="flex gap-1 mt-3">
                  <button onClick={() => openEdit(i)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(i.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => { setShowForm(false); setEditing(null) }}>
          <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">{editing ? 'Modifier le stage' : 'Nouveau stage'}</h3><button onClick={() => { setShowForm(false); setEditing(null) }} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Entreprise</label><input className="input" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Superviseur</label><input className="input" value={form.supervisor_name} onChange={e => setForm({ ...form, supervisor_name: e.target.value })} /></div>
                <div><label className="label">Encadreur</label><input className="input" value={form.advisor_name} onChange={e => setForm({ ...form, advisor_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Début</label><input type="date" className="input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><label className="label">Fin</label><input type="date" className="input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div><label className="label">Thème</label><input className="input" value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label">Note /20</label><input type="number" step="0.5" min="0" max="20" className="input" value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })} placeholder="—" /></div>
              </div>
              <div><label className="label">Appréciation</label><select className="input" value={form.appreciation} onChange={e => setForm({ ...form, appreciation: e.target.value })}>{Object.entries(APPRECIATIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <button onClick={save} disabled={saving || !form.student_id || !form.company_name} className="btn-primary w-full">{saving ? 'Enregistrement…' : (editing ? 'Modifier' : 'Créer')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
