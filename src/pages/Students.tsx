import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, Users, Loader2, Upload, Camera, FileSpreadsheet, FileDown } from 'lucide-react'
import { supabase, School, SchoolClass } from '../lib/supabase'
import { makeStudentRepo, cacheAllForSchool } from '../lib/repository'
import type { LocalStudent } from '../lib/localdb'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'
import { exportToExcel } from '../lib/exports'

const empty: Omit<LocalStudent, 'id' | 'school_id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> = {
  registration_number: '', first_name: '', last_name: '', gender: 'F',
  birth_date: null, class_name: '', level_name: '', status: 'active',
  guardian_name: '', guardian_phone: '', photo_url: null,
}

export default function Students() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [students, setStudents] = useState<LocalStudent[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<LocalStudent | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    await cacheAllForSchool(s.id)
    const [stRes, clsRes] = await Promise.all([
      makeStudentRepo().list(s.id),
      supabase.from('classes').select('*').eq('school_id', s.id).order('level').order('name'),
    ])
    setStudents(stRes)
    setClasses(clsRes.data as SchoolClass[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = students.filter(st =>
    `${st.first_name} ${st.last_name} ${st.registration_number} ${st.class_name}`.toLowerCase().includes(q.toLowerCase())
  )

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (s: LocalStudent) => {
    setEditing(s)
    setForm({ registration_number: s.registration_number, first_name: s.first_name, last_name: s.last_name, gender: s.gender, birth_date: s.birth_date, class_name: s.class_name, level_name: s.level_name, status: s.status, guardian_name: s.guardian_name, guardian_phone: s.guardian_phone, photo_url: s.photo_url })
    setShowForm(true)
  }

  const uploadPhoto = async (file: File) => {
    if (!school || !editing) return
    setUploading(true)
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const path = `${school.id}/${editing.id}.${ext}`
    const { error } = await supabase.storage.from('student-photos').upload(path, file, { upsert: true })
    if (!error) {
      const { data: pub } = supabase.storage.from('student-photos').getPublicUrl(path)
      await supabase.from('students').update({ photo_url: pub.publicUrl }).eq('id', editing.id)
      setForm(f => ({ ...f, photo_url: pub.publicUrl }))
      load()
    }
    setUploading(false)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const repo = makeStudentRepo()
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

  const remove = async (s: LocalStudent) => {
    if (!confirm(`Supprimer l'élève ${s.first_name} ${s.last_name} ?`)) return
    try {
      await makeStudentRepo().remove(s.id)
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la suppression.')
    }
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>

  if (!school) {
    return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement dans « Établissement ».</p></div>
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Élèves</h1>
          <p className="text-slate-500 text-sm">{students.length} inscrit(s) · {school.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvel élève</button>
          <a href="/documents/inscription/Fiche_inscription_scolaire_ASSOUNGA_2026_2027.pdf" target="_blank" rel="noreferrer" className="btn-ghost"><FileDown className="w-4 h-4" /> Modèle fiche d'inscription</a>
          {students.length > 0 && <button onClick={() => exportToExcel('liste_eleves', 'Élèves', filtered.map(s => ({ Prénom: s.first_name, Nom: s.last_name, Matricule: s.registration_number, Sexe: s.gender === 'F' ? 'Fille' : s.gender === 'M' ? 'Garçon' : 'Autre', 'Date de naissance': s.birth_date ? formatDate(s.birth_date) : '', Classe: s.class_name, Niveau: s.level_name, Statut: s.status, Tuteur: s.guardian_name, 'Téléphone tuteur': s.guardian_phone })))} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Excel</button>}
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher par nom, matricule, classe…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Élève</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Matricule</th>
                <th className="text-left px-4 py-3 font-semibold">Classe</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Tuteur</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-slate-400 py-10">Aucun élève trouvé.</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {s.photo_url ? (
                        <img src={s.photo_url} alt={s.first_name} className="w-9 h-9 rounded-full object-cover" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">{initials(s.first_name, s.last_name)}</div>
                      )}
                      <div>
                        <p className="font-medium text-slate-800">{s.first_name} {s.last_name}</p>
                        <p className="text-xs text-slate-400">{s.birth_date ? formatDate(s.birth_date) : '—'} · {s.gender === 'F' ? 'Fille' : s.gender === 'M' ? 'Garçon' : 'Autre'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{s.registration_number}</td>
                  <td className="px-4 py-3 text-slate-600">{s.class_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{s.guardian_name || '—'}<div className="text-xs text-slate-400">{s.guardian_phone}</div></td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className={`badge ${s.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-600'}`}>{s.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => remove(s)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">{editing ? "Modifier l'élève" : "Nouvel élève"}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-xl px-3 py-2 sm:col-span-2">{error}</div>}
              {editing && (
                <div className="sm:col-span-2 flex items-center gap-4">
                  {form.photo_url ? (
                    <img src={form.photo_url} alt="Photo" className="w-20 h-20 rounded-2xl object-cover border border-slate-200" />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-brand-50 text-brand-300 flex items-center justify-center"><Camera className="w-8 h-8" /></div>
                  )}
                  <div>
                    <label className="label">Photo de l'élève</label>
                    <label className="btn-ghost cursor-pointer">
                      {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      {uploading ? 'Chargement…' : 'Téléverser'}
                      <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadPhoto(f) }} />
                    </label>
                  </div>
                </div>
              )}
              <div><label className="label">Prénom *</label><input className="input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
              <div><label className="label">Nom *</label><input className="input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              <div><label className="label">Matricule *</label><input className="input" required value={form.registration_number} onChange={e => setForm({ ...form, registration_number: e.target.value })} /></div>
              <div><label className="label">Sexe</label><select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as any })}>
                <option value="F">Fille</option><option value="M">Garçon</option><option value="X">Autre</option>
              </select></div>
              <div><label className="label">Date de naissance</label><input type="date" className="input" value={form.birth_date ?? ''} onChange={e => setForm({ ...form, birth_date: e.target.value || null })} /></div>
              <div><label className="label">Classe</label>
                <select className="input" value={form.class_name} onChange={e => {
                  const cls = classes.find(c => c.name === e.target.value)
                  setForm({ ...form, class_name: e.target.value, level_name: cls?.level ?? form.level_name })
                }}>
                  <option value="">— Aucune —</option>
                  {classes.map(c => <option key={c.id} value={c.name}>{c.name} ({c.level})</option>)}
                </select>
              </div>
              <div><label className="label">Niveau</label><input className="input" value={form.level_name} onChange={e => setForm({ ...form, level_name: e.target.value })} placeholder="Ex. Collège" /></div>
              <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}>
                <option value="active">Actif</option><option value="transferred">Transféré</option><option value="excluded">Exclu</option><option value="graduated">Diplômé</option><option value="archived">Archivé</option>
              </select></div>
              <div><label className="label">Tuteur</label><input className="input" value={form.guardian_name} onChange={e => setForm({ ...form, guardian_name: e.target.value })} /></div>
              <div><label className="label">Téléphone tuteur</label><input className="input" value={form.guardian_phone} onChange={e => setForm({ ...form, guardian_phone: e.target.value })} /></div>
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
