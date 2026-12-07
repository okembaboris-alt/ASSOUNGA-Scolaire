import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Users, Plus, X, Search, Pencil } from 'lucide-react'

type StudentHigher = {
  id: string; matricule: string; first_name: string; last_name: string; gender: string;
  birth_date: string | null; birth_place: string | null; nationality: string | null;
  phone: string; email: string; address: string | null; status: string;
  program_id: string | null; level_id: string | null; faculty_id: string | null;
  department_id: string | null; group_id: string | null; photo_url: string | null
}
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type Faculty = { id: string; name: string }
type Department = { id: string; name: string; faculty_id: string | null }
type Group = { id: string; name: string }

const STATUS_LABELS: Record<string, string> = {
  pre_registered: 'Préinscrit', registered: 'Inscrit', re_registered: 'Réinscrit',
  regular: 'Régulier', suspended: 'Suspendu', dropped: 'Abandoné',
  graduated: 'Diplômé', excluded: 'Exclu', transferred: 'Transféré',
}
const STATUS_TONES: Record<string, string> = {
  pre_registered: 'bg-slate-100 text-slate-600', registered: 'bg-success-100 text-success-700',
  re_registered: 'bg-info-100 text-info-700', regular: 'bg-brand-100 text-brand-700',
  suspended: 'bg-warning-100 text-warning-700', dropped: 'bg-danger-100 text-danger-700',
  graduated: 'bg-accent-100 text-accent-700', excluded: 'bg-danger-100 text-danger-700',
  transferred: 'bg-slate-100 text-slate-500',
}

export default function HigherStudents() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<StudentHigher | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [sRes, pRes, lRes, fRes, dRes, gRes, settingsRes] = await Promise.all([
      supabase.from('students_higher').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id),
      supabase.from('faculties').select('id, name').eq('school_id', school.id),
      supabase.from('departments').select('id, name, faculty_id').eq('school_id', school.id),
      supabase.from('groups').select('id, name').eq('school_id', school.id),
      supabase.from('academic_settings').select('matricule_prefix, next_sequence').eq('school_id', school.id).maybeSingle(),
    ])
    setStudents(sRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setFaculties(fRes.data ?? [])
    setDepartments(dRes.data ?? [])
    setGroups(gRes.data ?? [])
    if (!editing) {
      setForm({
        matricule: `${settingsRes.data?.matricule_prefix ?? 'ASS'}-2026-${String((settingsRes.data?.next_sequence ?? 1)).padStart(4, '0')}`,
        first_name: '', last_name: '', gender: 'M', birth_date: '', birth_place: '',
        nationality: '', phone: '', email: '', address: '',
        program_id: '', level_id: '', faculty_id: '', department_id: '', group_id: '',
        status: 'pre_registered',
      })
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = students.filter(s => {
    const t = `${s.first_name} ${s.last_name} ${s.matricule}`.toLowerCase()
    return t.includes(q.toLowerCase())
  })

  const openEdit = (s: StudentHigher) => {
    setEditing(s)
    setForm({
      matricule: s.matricule, first_name: s.first_name, last_name: s.last_name,
      gender: s.gender, birth_date: s.birth_date ?? '', birth_place: s.birth_place ?? '',
      nationality: s.nationality ?? '', phone: s.phone ?? '', email: s.email ?? '',
      address: s.address ?? '', program_id: s.program_id ?? '', level_id: s.level_id ?? '',
      faculty_id: s.faculty_id ?? '', department_id: s.department_id ?? '', group_id: s.group_id ?? '',
      status: s.status,
    })
    setError('')
    setShowForm(true)
  }

  const openNew = () => {
    setEditing(null)
    load()
    setError('')
    setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setError('Établissement introuvable'); setSaving(false); return }
    const payload = {
      matricule: form.matricule,
      first_name: form.first_name,
      last_name: form.last_name,
      gender: form.gender,
      birth_date: form.birth_date || null,
      birth_place: form.birth_place || null,
      nationality: form.nationality || null,
      phone: form.phone,
      email: form.email,
      address: form.address || null,
      program_id: form.program_id || null,
      level_id: form.level_id || null,
      faculty_id: form.faculty_id || null,
      department_id: form.department_id || null,
      group_id: form.group_id || null,
      status: form.status,
    }
    if (editing) {
      const { error: e } = await supabase.from('students_higher').update(payload).eq('id', editing.id)
      if (e) setError(e.message); else { setShowForm(false); setEditing(null); load() }
    } else {
      const { error: e } = await supabase.from('students_higher').insert({ school_id: schoolId, ...payload })
      if (e) setError(e.message)
      else {
        const { data: settings } = await supabase.from('academic_settings').select('next_sequence').eq('school_id', schoolId).maybeSingle()
        if (settings) await supabase.from('academic_settings').update({ next_sequence: settings.next_sequence + 1 }).eq('school_id', schoolId)
        setShowForm(false); load()
      }
    }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cet étudiant ?')) return
    await supabase.from('students_higher').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Étudiants</h1>
          <p className="text-sm text-slate-500 mt-1">{students.length} étudiant(s) inscrit(s)</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvel étudiant</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-9" placeholder="Rechercher par nom ou matricule…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {filtered.length === 0 ? (
        <div className="empty-state card p-8">
          <Users className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun étudiant inscrit'}</p>
        </div>
      ) : (
        <div className="table-shell overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left px-4 py-3">Matricule</th>
                <th className="text-left px-4 py-3">Nom</th>
                <th className="text-left px-4 py-3 hidden sm:table-cell">Filière</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Niveau</th>
                <th className="text-left px-4 py-3 hidden lg:table-cell">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => {
                const prog = programs.find(p => p.id === s.program_id)
                const lvl = levels.find(l => l.id === s.level_id)
                const initials = `${s.first_name[0] ?? ''}${s.last_name[0] ?? ''}`.toUpperCase()
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.matricule}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {s.photo_url ? (
                          <img src={s.photo_url} alt={s.first_name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold shrink-0">{initials}</div>
                        )}
                        <span className="font-medium text-slate-800">{s.first_name} {s.last_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{prog?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{lvl?.name ?? '—'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell"><span className={`badge ${STATUS_TONES[s.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[s.status] ?? s.status}</span></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => remove(s.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => { setShowForm(false); setEditing(null) }}>
          <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">{editing ? 'Modifier l\'étudiant' : 'Nouvel étudiant'}</h3>
              <button onClick={() => { setShowForm(false); setEditing(null) }} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div><label className="label">Matricule</label><input className="input font-mono" value={form.matricule} onChange={e => setForm({ ...form, matricule: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Prénom</label><input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div><label className="label">Nom</label><input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Sexe</label><select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}><option value="M">M</option><option value="F">F</option><option value="X">X</option></select></div>
                <div><label className="label">Date de naissance</label><input type="date" className="input" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Lieu de naissance</label><input className="input" value={form.birth_place} onChange={e => setForm({ ...form, birth_place: e.target.value })} /></div>
                <div><label className="label">Nationalité</label><input className="input" value={form.nationality} onChange={e => setForm({ ...form, nationality: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label className="label">Email</label><input className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div><label className="label">Adresse</label><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Faculté</label><select className="input" value={form.faculty_id} onChange={e => setForm({ ...form, faculty_id: e.target.value })}><option value="">—</option>{faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
                <div><label className="label">Département</label><select className="input" value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}><option value="">—</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Groupe</label><select className="input" value={form.group_id} onChange={e => setForm({ ...form, group_id: e.target.value })}><option value="">—</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
                <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              </div>
              <button onClick={save} disabled={saving || !form.first_name || !form.last_name} className="btn-primary w-full">{saving ? 'Enregistrement…' : (editing ? 'Modifier' : 'Inscrire')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
