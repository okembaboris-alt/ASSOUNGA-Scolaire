import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, UserCog, Loader2, Mail, Phone, BookOpen } from 'lucide-react'
import { supabase, School, Teacher } from '../lib/supabase'
import { makeTeacherRepo, cacheAllForSchool } from '../lib/repository'
import type { LocalTeacher } from '../lib/localdb'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/format'

const empty: Omit<LocalTeacher, 'id' | 'school_id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> = {
  first_name: '', last_name: '', email: '', phone: '', subjects: '', status: 'active',
}

export default function Teachers() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [teachers, setTeachers] = useState<LocalTeacher[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<LocalTeacher | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    await cacheAllForSchool(s.id)
    setTeachers(await makeTeacherRepo().list(s.id))
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = teachers.filter(t => `${t.first_name} ${t.last_name} ${t.subjects} ${t.email}`.toLowerCase().includes(q.toLowerCase()))

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (t: LocalTeacher) => {
    setEditing(t)
    setForm({ first_name: t.first_name, last_name: t.last_name, email: t.email, phone: t.phone, subjects: t.subjects, status: t.status })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const repo = makeTeacherRepo()
    try {
      if (editing) {
        await repo.update(editing.id, { ...form, updated_at: new Date().toISOString() })
      } else {
        await repo.insert({ ...form, school_id: school.id })
      }
      setError(''); setSaving(false); setShowForm(false); load()
    } catch (err: any) {
      setError(err?.message ?? "Une erreur est survenue lors de l'enregistrement.")
      setSaving(false)
    }
  }

  const remove = async (t: LocalTeacher) => {
    if (!confirm(`Supprimer l'enseignant ${t.first_name} ${t.last_name} ?`)) return
    try {
      await makeTeacherRepo().remove(t.id)
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la suppression.')
    }
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Enseignants</h1>
          <p className="text-slate-500 text-sm">{teachers.length} enseignant(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvel enseignant</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher par nom, matière, e-mail…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="card p-10 text-center text-slate-400 sm:col-span-2 lg:col-span-3">Aucun enseignant trouvé.</div>
        ) : filtered.map(t => (
          <div key={t.id} className="card p-5 hover:shadow-card transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-sm">{initials(t.first_name, t.last_name)}</div>
                <div>
                  <p className="font-display font-semibold text-slate-800">{t.first_name} {t.last_name}</p>
                  <p className="text-xs text-slate-400">{t.subjects || 'Matières non précisées'}</p>
                </div>
              </div>
              <span className={`badge ${t.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{t.status === 'active' ? 'Actif' : 'Inactif'}</span>
            </div>
            <div className="mt-4 space-y-1.5 text-sm text-slate-500">
              {t.email && <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {t.email}</p>}
              {t.phone && <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {t.phone}</p>}
              {t.subjects && <p className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-slate-400" /> {t.subjects}</p>}
            </div>
            <div className="mt-4 flex justify-end gap-1">
              <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => remove(t)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><UserCog className="w-5 h-5 text-brand-600" /> {editing ? 'Modifier l\'enseignant' : 'Nouvel enseignant'}</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 sm:col-span-2">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              <div><label className="label">Prénom *</label><input className="input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
              <div><label className="label">Nom *</label><input className="input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              <div><label className="label">E-mail</label><input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="prof@ecole.cg" /></div>
              <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+242 06 000 00 00" /></div>
              <div className="sm:col-span-2"><label className="label">Matières enseignées</label><input className="input" value={form.subjects} onChange={e => setForm({ ...form, subjects: e.target.value })} placeholder="Mathématiques, Physique" /></div>
              <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}>
                <option value="active">Actif</option><option value="inactive">Inactif</option>
              </select></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
