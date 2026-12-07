import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, BookOpen, Loader2, Layers, Hash, ArrowLeft, Settings2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase, School, SchoolClass, Subject, Teacher } from '../lib/supabase'
import { makeClassRepo, makeSubjectRepo, cacheAllForSchool } from '../lib/repository'
import type { LocalSchoolClass, LocalSubject } from '../lib/localdb'
import { useAuth } from '../lib/auth'

const emptyClass: Omit<LocalSchoolClass, 'id' | 'school_id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> = {
  name: '', level: '', capacity: 0, main_teacher_id: null,
}
const emptySubject: Omit<LocalSubject, 'id' | 'school_id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> = {
  name: '', code: '', coefficient: 1, description: '', is_active: true,
}

const LEVELS = ['Maternelle', 'Primaire', 'Collège', 'Lycée Général', 'Lycée Technique', 'Supérieur']

export default function Classes() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [school, setSchool] = useState<School | null>(null)
  const [classes, setClasses] = useState<LocalSchoolClass[]>([])
  const [subjects, setSubjects] = useState<LocalSubject[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [classSubjectCounts, setClassSubjectCounts] = useState<Record<string, number>>({})
  const [tab, setTab] = useState<'classes' | 'subjects'>('classes')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SchoolClass | Subject | null>(null)
  const [form, setForm] = useState<any>(emptyClass)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    await cacheAllForSchool(s.id)
    const [cls, sub, tch, cs] = await Promise.all([
      makeClassRepo().list(s.id),
      makeSubjectRepo().list(s.id),
      supabase.from('teachers').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('class_subjects').select('class_id').eq('school_id', s.id).eq('academic_year', '2026-2027'),
    ])
    setClasses(cls)
    setSubjects(sub)
    setTeachers(tch.data as Teacher[])
    const counts: Record<string, number> = {}
    ;(cs.data ?? []).forEach((row: any) => { counts[row.class_id] = (counts[row.class_id] ?? 0) + 1 })
    setClassSubjectCounts(counts)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filteredClasses = classes.filter(c =>
    `${c.name} ${c.level}`.toLowerCase().includes(q.toLowerCase())
  )
  const filteredSubjects = subjects.filter(s =>
    `${s.name} ${s.code}`.toLowerCase().includes(q.toLowerCase())
  )

  const openNew = () => {
    setEditing(null)
    setForm(tab === 'classes' ? emptyClass : emptySubject)
    setShowForm(true)
  }

  const openEditClass = (c: LocalSchoolClass) => {
    setEditing(c)
    setForm({ name: c.name, level: c.level, capacity: c.capacity, main_teacher_id: c.main_teacher_id })
    setShowForm(true)
  }

  const openEditSubject = (s: LocalSubject) => {
    setEditing(s)
    setForm({ name: s.name, code: s.code, coefficient: s.coefficient, description: s.description ?? '', is_active: s.is_active })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    setError('')

    try {
      if (tab === 'classes') {
        const payload = { ...form, school_id: school.id }
        const repo = makeClassRepo()
        if (editing) {
          await repo.update((editing as LocalSchoolClass).id, { ...payload, updated_at: new Date().toISOString() })
        } else {
          await repo.insert(payload)
        }
      } else {
        const payload = { name: form.name, code: form.code, coefficient: form.coefficient, description: form.description || null, is_active: form.is_active, school_id: school.id }
        const repo = makeSubjectRepo()
        if (editing) {
          await repo.update((editing as LocalSubject).id, { ...payload, updated_at: new Date().toISOString() })
        } else {
          await repo.insert(payload)
        }
      }
      setSaving(false); setShowForm(false); load()
    } catch (err: any) {
      setError(err?.message ?? "Une erreur est survenue lors de l'enregistrement.")
      setSaving(false)
    }
  }

  const removeClass = async (c: LocalSchoolClass) => {
    if (!confirm(`Supprimer la classe ${c.name} ?`)) return
    try {
      await makeClassRepo().remove(c.id)
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la suppression.')
    }
  }

  const removeSubject = async (s: LocalSubject) => {
    if (!confirm(`Supprimer la matière ${s.name} ?`)) return
    try {
      await makeSubjectRepo().remove(s.id)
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
          <h1 className="font-display text-2xl font-bold text-slate-900">Classes & Matières</h1>
          <p className="text-slate-500 text-sm">{classes.length} classe(s) · {subjects.length} matière(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> {tab === 'classes' ? 'Nouvelle classe' : 'Nouvelle matière'}</button>
      </div>

      <div className="flex bg-slate-100 rounded-xl p-1 max-w-xs">
        <button onClick={() => setTab('classes')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'classes' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
          <Layers className="w-4 h-4 inline mr-1.5" /> Classes
        </button>
        <button onClick={() => setTab('subjects')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'subjects' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
          <BookOpen className="w-4 h-4 inline mr-1.5" /> Matières
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder={tab === 'classes' ? 'Rechercher une classe…' : 'Rechercher une matière…'} value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {tab === 'classes' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClasses.length === 0 ? (
            <div className="card p-10 text-center text-slate-400 sm:col-span-2 lg:col-span-3">Aucune classe trouvée. Cliquez sur « Nouvelle classe » pour commencer.</div>
          ) : filteredClasses.map(c => {
            const teacher = teachers.find(t => t.id === c.main_teacher_id)
            const subjectCount = classSubjectCounts[c.id] ?? 0
            return (
              <div key={c.id} className="card p-5 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><Layers className="w-6 h-6" /></div>
                    <div>
                      <p className="font-display font-semibold text-slate-800">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.level || 'Niveau non précisé'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditClass(c)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => removeClass(c)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 text-sm text-slate-500">
                  {c.capacity > 0 && <p className="flex items-center gap-2"><Hash className="w-4 h-4 text-slate-400" /> Capacité : {c.capacity} élèves</p>}
                  {teacher && <p className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-slate-400" /> Prof. principal : {teacher.first_name} {teacher.last_name}</p>}
                  <p className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-slate-400" /> {subjectCount} matière(s) affectée(s)</p>
                </div>
                <button onClick={() => nav(`/app/classes/${c.id}/subjects`)} className="btn-ghost w-full mt-4 text-sm">
                  <Settings2 className="w-4 h-4" /> Gérer les matières
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Matière</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Code</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Description</th>
                  <th className="text-left px-4 py-3 font-semibold">Statut</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.length === 0 ? (
                  <tr><td colSpan={5} className="text-center text-slate-400 py-10">Aucune matière trouvée. Cliquez sur « Nouvelle matière » pour commencer.</td></tr>
                ) : filteredSubjects.map(s => (
                  <tr key={s.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><BookOpen className="w-4 h-4" /></div>
                        <span className="font-medium text-slate-800">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-700 hidden sm:table-cell">{s.code || '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{(s as Subject).description || '—'}</td>
                    <td className="px-4 py-3"><span className={`badge ${(s as Subject).is_active ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{(s as Subject).is_active ? 'Actif' : 'Inactif'}</span></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openEditSubject(s)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => removeSubject(s)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-400">
            Le coefficient est défini par classe et par année scolaire via le bouton « Gérer les matières » de chaque classe.
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2">
                {tab === 'classes' ? <Layers className="w-5 h-5 text-brand-600" /> : <BookOpen className="w-5 h-5 text-brand-600" />}
                {editing ? (tab === 'classes' ? 'Modifier la classe' : 'Modifier la matière') : (tab === 'classes' ? 'Nouvelle classe' : 'Nouvelle matière')}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              {tab === 'classes' ? (
                <>
                  <div><label className="label">Nom de la classe *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. 6ème A" /></div>
                  <div><label className="label">Niveau</label>
                    <select className="input" value={form.level} onChange={e => setForm({ ...form, level: e.target.value })}>
                      <option value="">— Choisir —</option>
                      {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Capacité (0 = illimité)</label><input type="number" min={0} className="input" value={form.capacity} onChange={e => setForm({ ...form, capacity: parseInt(e.target.value) || 0 })} /></div>
                  <div><label className="label">Professeur principal</label>
                    <select className="input" value={form.main_teacher_id ?? ''} onChange={e => setForm({ ...form, main_teacher_id: e.target.value || null })}>
                      <option value="">— Aucun —</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div><label className="label">Nom de la matière *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Mathématiques" /></div>
                  <div><label className="label">Code</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Ex. MATH" /></div>
                  <div><label className="label">Description</label><input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description optionnelle" /></div>
                  <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="rounded" /> Matière active</label>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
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
