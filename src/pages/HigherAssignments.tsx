import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { UserCog, Plus, X } from 'lucide-react'

type Teacher = { id: string; first_name: string; last_name: string }
type TeachingUnit = { id: string; code: string; name: string }
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type Semester = { id: string; name: string }
type Group = { id: string; name: string }
type Assignment = {
  id: string; teacher_id: string; teaching_unit_id: string | null; program_id: string | null;
  level_id: string | null; semester_id: string | null; group_id: string | null; role: string
}

const ROLES: Record<string, string> = {
  teacher: 'Enseignant', assistant: 'Assistant', course_leader: 'Chargé de cours',
  program_head: 'Resp. filière', department_head: 'Chef de département',
  director: 'Directeur', dean: 'Doyen', admin: 'Administrateur',
}

export default function HigherAssignments() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [groups, setGroups] = useState<Group[]>([])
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
    const [aRes, tRes, uRes, pRes, lRes, sRes, gRes] = await Promise.all([
      supabase.from('teacher_assignments').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('teachers').select('id, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('teaching_units').select('id, code, name').eq('school_id', school.id).order('name'),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id).order('year_number'),
      supabase.from('semesters').select('id, name').eq('school_id', school.id),
      supabase.from('groups').select('id, name').eq('school_id', school.id),
    ])
    setAssignments(aRes.data ?? [])
    setTeachers(tRes.data ?? [])
    setUnits(uRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setSemesters(sRes.data ?? [])
    setGroups(gRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const { error: e } = await supabase.from('teacher_assignments').insert({
      school_id: schoolId,
      teacher_id: form.teacher_id,
      teaching_unit_id: form.teaching_unit_id || null,
      program_id: form.program_id || null,
      level_id: form.level_id || null,
      semester_id: form.semester_id || null,
      group_id: form.group_id || null,
      role: form.role ?? 'teacher',
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cette affectation ?')) return
    await supabase.from('teacher_assignments').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Affectation des enseignants</h1>
          <p className="text-sm text-slate-500 mt-1">{assignments.length} affectation(s)</p>
        </div>
        <button onClick={() => { setError(''); setForm({ teacher_id: '', teaching_unit_id: '', program_id: '', level_id: '', semester_id: '', group_id: '', role: 'teacher' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle affectation</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {assignments.length === 0 ? (
        <div className="empty-state card p-8"><UserCog className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune affectation créée</p></div>
      ) : (
        <div className="table-shell overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>
              <th className="text-left px-4 py-3">Enseignant</th>
              <th className="text-left px-4 py-3 hidden sm:table-cell">UE</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Filière</th>
              <th className="text-left px-4 py-3 hidden lg:table-cell">Niveau</th>
              <th className="text-left px-4 py-3">Rôle</th>
              <th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {assignments.map(a => {
                const t = teachers.find(tt => tt.id === a.teacher_id)
                const u = units.find(uu => uu.id === a.teaching_unit_id)
                const p = programs.find(pp => pp.id === a.program_id)
                const l = levels.find(ll => ll.id === a.level_id)
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium text-slate-800">{t ? `${t.first_name} ${t.last_name}` : '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{u ? `${u.code} — ${u.name}` : '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{p?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{l?.name ?? '—'}</td>
                    <td className="px-4 py-3"><span className="badge bg-brand-100 text-brand-700">{ROLES[a.role] ?? a.role}</span></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => remove(a.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button></td>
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
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouvelle affectation</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Enseignant</label><select className="input" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}><option value="">—</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}</select></div>
              <div><label className="label">UE</label><select className="input" value={form.teaching_unit_id} onChange={e => setForm({ ...form, teaching_unit_id: e.target.value })}><option value="">—</option>{units.map(u => <option key={u.id} value={u.id}>{u.code} — {u.name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Semestre</label><select className="input" value={form.semester_id} onChange={e => setForm({ ...form, semester_id: e.target.value })}><option value="">—</option>{semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                <div><label className="label">Groupe</label><select className="input" value={form.group_id} onChange={e => setForm({ ...form, group_id: e.target.value })}><option value="">—</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
              </div>
              <div><label className="label">Rôle</label><select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <button onClick={save} disabled={saving || !form.teacher_id} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Affecter'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
