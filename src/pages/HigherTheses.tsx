import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { FileText, Plus, X, Pencil } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type Thesis = {
  id: string; student_id: string; title: string; director_name: string;
  advisor_name: string; submission_date: string | null; defense_date: string | null;
  grade: number | null; mention: string; status: string
}

const STATUS: Record<string, string> = {
  in_preparation: 'En préparation', submitted: 'Déposé', in_review: 'En correction',
  authorized_for_defense: 'Autorisé pour soutenance', defended: 'Soutenu', validated: 'Validé',
}
const STATUS_TONES: Record<string, string> = {
  in_preparation: 'bg-slate-100 text-slate-600', submitted: 'bg-info-100 text-info-700',
  in_review: 'bg-warning-100 text-warning-700', authorized_for_defense: 'bg-brand-100 text-brand-700',
  defended: 'bg-accent-100 text-accent-700', validated: 'bg-success-100 text-success-700',
}
const MENTIONS: Record<string, string> = {
  '': '—', excellent: 'Excellent', very_good: 'Très bien', good: 'Bien',
  satisfactory: 'Satisfaisant', insufficient: 'Insuffisant',
}

export default function HigherTheses() {
  const { user } = useAuth()
  const [theses, setTheses] = useState<Thesis[]>([])
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Thesis | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [tRes, sRes] = await Promise.all([
      supabase.from('theses').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id),
    ])
    setTheses(tRes.data ?? [])
    setStudents(sRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const openNew = () => {
    setEditing(null)
    setForm({ student_id: '', title: '', director_name: '', advisor_name: '', submission_date: '', defense_date: '', status: 'in_preparation', grade: '', mention: '' })
    setError(''); setShowForm(true)
  }

  const openEdit = (t: Thesis) => {
    setEditing(t)
    setForm({
      student_id: t.student_id, title: t.title, director_name: t.director_name ?? '',
      advisor_name: t.advisor_name ?? '', submission_date: t.submission_date ?? '',
      defense_date: t.defense_date ?? '', status: t.status,
      grade: t.grade !== null ? String(t.grade) : '', mention: t.mention ?? '',
    })
    setError(''); setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const payload = {
      student_id: form.student_id,
      title: form.title,
      director_name: form.director_name,
      advisor_name: form.advisor_name,
      submission_date: form.submission_date || null,
      defense_date: form.defense_date || null,
      status: form.status ?? 'in_preparation',
      grade: form.grade ? parseFloat(form.grade) : null,
      mention: form.mention ?? '',
    }
    if (editing) {
      const { error: e } = await supabase.from('theses').update(payload).eq('id', editing.id)
      if (e) setError(e.message); else { setShowForm(false); setEditing(null); load() }
    } else {
      const { error: e } = await supabase.from('theses').insert({ school_id: schoolId, ...payload })
      if (e) setError(e.message); else { setShowForm(false); load() }
    }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce mémoire ?')) return
    await supabase.from('theses').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div><span className="page-kicker">Enseignement supérieur</span><h1 className="page-heading mt-1">Mémoires & Projets</h1><p className="text-sm text-slate-500 mt-1">{theses.length} mémoire(s)</p></div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau mémoire</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {theses.length === 0 ? (
        <div className="empty-state card p-8"><FileText className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun mémoire enregistré</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {theses.map(t => {
            const s = students.find(st => st.id === t.student_id)
            return (
              <div key={t.id} className="card p-5">
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><FileText className="w-5 h-5" /></div>
                  <span className={`badge ${STATUS_TONES[t.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS[t.status] ?? t.status}</span>
                </div>
                <p className="font-display font-bold text-slate-900">{t.title}</p>
                <p className="text-sm text-slate-500 mt-1">{s ? `${s.first_name} ${s.last_name}` : '—'}</p>
                <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                  {t.director_name && <p>Directeur: {t.director_name}</p>}
                  {t.advisor_name && <p>Encadreur: {t.advisor_name}</p>}
                  {t.defense_date && <p>Soutenance: {t.defense_date}</p>}
                  {t.grade !== null && <p className="font-bold text-slate-700">Note: {t.grade}/20 {t.mention && `— ${MENTIONS[t.mention] ?? t.mention}`}</p>}
                </div>
                <div className="flex gap-1 mt-3">
                  <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(t.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => { setShowForm(false); setEditing(null) }}>
          <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">{editing ? 'Modifier le mémoire' : 'Nouveau mémoire'}</h3><button onClick={() => { setShowForm(false); setEditing(null) }} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Titre</label><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Directeur</label><input className="input" value={form.director_name} onChange={e => setForm({ ...form, director_name: e.target.value })} /></div>
                <div><label className="label">Encadreur</label><input className="input" value={form.advisor_name} onChange={e => setForm({ ...form, advisor_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Dépôt</label><input type="date" className="input" value={form.submission_date} onChange={e => setForm({ ...form, submission_date: e.target.value })} /></div>
                <div><label className="label">Soutenance</label><input type="date" className="input" value={form.defense_date} onChange={e => setForm({ ...form, defense_date: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label">Note /20</label><input type="number" step="0.5" min="0" max="20" className="input" value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })} placeholder="—" /></div>
              </div>
              <div><label className="label">Mention</label><select className="input" value={form.mention} onChange={e => setForm({ ...form, mention: e.target.value })}>{Object.entries(MENTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <button onClick={save} disabled={saving || !form.student_id || !form.title} className="btn-primary w-full">{saving ? 'Enregistrement…' : (editing ? 'Modifier' : 'Créer')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
