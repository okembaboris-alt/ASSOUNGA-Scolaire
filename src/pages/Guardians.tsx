import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, Users2, Loader2, Phone, Mail, MapPin, Briefcase, UserCheck, Link2, Trash } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/format'

type Guardian = {
  id: string; school_id: string; first_name: string; last_name: string;
  phone: string; email: string | null; relationship: string; profession: string | null;
  address: string | null; photo_url: string | null
}
type StudentGuardian = {
  id: string; student_id: string; guardian_id: string; is_primary: boolean
}

const empty = {
  first_name: '', last_name: '', phone: '', email: '', relationship: 'parent',
  profession: '', address: '', photo_url: ''
}

const RELATIONSHIP_LABELS: Record<string, string> = {
  parent: 'Parent', tutor: 'Tuteur', godparent: 'Parrain/Marraine', sibling: 'Frère/Sœur', other: 'Autre'
}
const RELATIONSHIP_TONES: Record<string, string> = {
  parent: 'bg-brand-100 text-brand-700', tutor: 'bg-info-100 text-info-700',
  godparent: 'bg-accent-100 text-accent-700', sibling: 'bg-warning-100 text-warning-700', other: 'bg-slate-100 text-slate-600'
}

export default function Guardians() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [guardians, setGuardians] = useState<Guardian[]>([])
  const [links, setLinks] = useState<StudentGuardian[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Guardian | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedGuardian, setSelectedGuardian] = useState<Guardian | null>(null)
  const [linkStudent, setLinkStudent] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [gRes, lRes, stRes] = await Promise.all([
      supabase.from('guardians').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('student_guardians').select('*').eq('school_id', s.id),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setGuardians(gRes.data as Guardian[] ?? [])
    setLinks(lRes.data as StudentGuardian[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = guardians.filter(g =>
    `${g.first_name} ${g.last_name} ${g.phone}`.toLowerCase().includes(q.toLowerCase())
  )

  const childrenOf = (guardianId: string) => {
    return links.filter(l => l.guardian_id === guardianId).map(l => {
      const st = students.find(s => s.id === l.student_id)
      const link = links.find(x => x.guardian_id === guardianId && x.student_id === l.student_id)
      return st ? { ...st, is_primary: link?.is_primary ?? false } : null
    }).filter(Boolean) as (Student & { is_primary: boolean })[]
  }

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (g: Guardian) => {
    setEditing(g)
    setForm({ first_name: g.first_name, last_name: g.last_name, phone: g.phone, email: g.email ?? '', relationship: g.relationship, profession: g.profession ?? '', address: g.address ?? '', photo_url: g.photo_url ?? '' })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, email: form.email || null, profession: form.profession || null, address: form.address || null, photo_url: form.photo_url || null, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('guardians').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('guardians').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (g: Guardian) => {
    if (!confirm(`Supprimer ${g.first_name} ${g.last_name} ?`)) return
    await supabase.from('guardians').delete().eq('id', g.id)
    if (selectedGuardian?.id === g.id) setSelectedGuardian(null)
    load()
  }

  const addChild = async () => {
    if (!school || !selectedGuardian || !linkStudent) return
    const { error: er } = await supabase.from('student_guardians').insert({ school_id: school.id, student_id: linkStudent, guardian_id: selectedGuardian.id, is_primary: false })
    if (er) { setError(er.message); return }
    setLinkStudent(''); load()
  }

  const togglePrimary = async (linkId: string, current: boolean) => {
    await supabase.from('student_guardians').update({ is_primary: !current }).eq('id', linkId)
    load()
  }

  const removeChild = async (linkId: string) => {
    await supabase.from('student_guardians').delete().eq('id', linkId)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  if (selectedGuardian) {
    const children = childrenOf(selectedGuardian.id)
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {selectedGuardian.photo_url ? (
              <img src={selectedGuardian.photo_url} alt={selectedGuardian.first_name} className="w-16 h-16 rounded-2xl object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-xl font-semibold">{initials(selectedGuardian.first_name, selectedGuardian.last_name)}</div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{selectedGuardian.first_name} {selectedGuardian.last_name}</h1>
              <p className="text-slate-500 text-sm flex items-center gap-2">
                <span className={`badge ${RELATIONSHIP_TONES[selectedGuardian.relationship] ?? 'bg-slate-100 text-slate-600'}`}>{RELATIONSHIP_LABELS[selectedGuardian.relationship] ?? selectedGuardian.relationship}</span>
                {children.length} enfant(s)
              </p>
            </div>
          </div>
          <button onClick={() => setSelectedGuardian(null)} className="btn-ghost">Retour</button>
        </div>

        <div className="card p-5 space-y-3">
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            {selectedGuardian.phone && <p className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4 text-slate-400" />{selectedGuardian.phone}</p>}
            {selectedGuardian.email && <p className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4 text-slate-400" />{selectedGuardian.email}</p>}
            {selectedGuardian.profession && <p className="flex items-center gap-2 text-slate-600"><Briefcase className="w-4 h-4 text-slate-400" />{selectedGuardian.profession}</p>}
            {selectedGuardian.address && <p className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4 text-slate-400" />{selectedGuardian.address}</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Enfants rattachés</h3>
            <div className="flex gap-2">
              <select className="input max-w-[200px]" value={linkStudent} onChange={e => setLinkStudent(e.target.value)}>
                <option value="">— Ajouter un enfant —</option>
                {students.filter(s => !children.find(c => c.id === s.id)).map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
              </select>
              <button onClick={addChild} disabled={!linkStudent} className="btn-primary text-sm"><Link2 className="w-4 h-4" /> Lier</button>
            </div>
          </div>
          {children.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Aucun enfant rattaché</p>
          ) : (
            <div className="space-y-2">
              {children.map(c => {
                const link = links.find(l => l.guardian_id === selectedGuardian.id && l.student_id === c.id)
                return (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                    <div className="flex items-center gap-3">
                      {c.photo_url ? <img src={c.photo_url} alt={c.first_name} className="w-9 h-9 rounded-full object-cover" /> : <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">{initials(c.first_name, c.last_name)}</div>}
                      <div>
                        <p className="font-medium text-slate-800">{c.first_name} {c.last_name}</p>
                        <p className="text-xs text-slate-400">{c.class_name} · {c.level_name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => link && togglePrimary(link.id, link.is_primary)} className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${c.is_primary ? 'bg-accent-100 text-accent-700' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}>
                        <UserCheck className="w-3 h-3 inline mr-1" />{c.is_primary ? 'Principal' : 'Lier en principal'}
                      </button>
                      <button onClick={() => link && removeChild(link.id)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash className="w-4 h-4" /></button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Parents & Tuteurs</h1>
          <p className="text-slate-500 text-sm">{guardians.length} parent(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau parent</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher par nom ou téléphone…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><Users2 className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun parent enregistré'}</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(g => {
            const childCount = links.filter(l => l.guardian_id === g.id).length
            return (
              <div key={g.id} className="card p-5 hover:shadow-card transition-shadow cursor-pointer" onClick={() => setSelectedGuardian(g)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {g.photo_url ? <img src={g.photo_url} alt={g.first_name} className="w-12 h-12 rounded-xl object-cover" /> : <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">{initials(g.first_name, g.last_name)}</div>}
                    <div>
                      <p className="font-display font-semibold text-slate-800">{g.first_name} {g.last_name}</p>
                      <span className={`badge mt-0.5 ${RELATIONSHIP_TONES[g.relationship] ?? 'bg-slate-100 text-slate-600'}`}>{RELATIONSHIP_LABELS[g.relationship] ?? g.relationship}</span>
                    </div>
                  </div>
                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                    <button onClick={() => openEdit(g)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(g)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-sm text-slate-500">
                  <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" />{g.phone || '—'}</p>
                  {g.email && <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" />{g.email}</p>}
                  <p className="text-xs text-slate-400 mt-2">{childCount} enfant(s) rattaché(s)</p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier le parent' : 'Nouveau parent'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Prénom *</label><input className="input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div><label className="label">Nom *</label><input className="input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Téléphone *</label><input className="input" required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+242 06 …" /></div>
                <div><label className="label">Email</label><input className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Lien de parenté</label>
                  <select className="input" value={form.relationship} onChange={e => setForm({ ...form, relationship: e.target.value })}>
                    {Object.entries(RELATIONSHIP_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div><label className="label">Profession</label><input className="input" value={form.profession} onChange={e => setForm({ ...form, profession: e.target.value })} /></div>
              </div>
              <div><label className="label">Adresse</label><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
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
