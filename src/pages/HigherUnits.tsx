import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { BookOpen, Plus, X } from 'lucide-react'

type TeachingUnit = {
  id: string; code: string; name: string; ue_type: string; semester: number;
  credits: number; coefficient: number; hours: number; teacher_name: string;
  program_id: string | null; level_id: string | null; status: string
}
type Program = { id: string; name: string }
type Level = { id: string; name: string }
type Teacher = { id: string; first_name: string; last_name: string }

const UE_TYPES: Record<string, string> = {
  fundamental: 'Fondamentale', complementary: 'Complémentaire', transversal: 'Transversale',
  free: 'Libre', professional: 'Professionnelle', internship: 'Stage', thesis: 'Mémoire',
}

export default function HigherUnits() {
  const { user } = useAuth()
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [levels, setLevels] = useState<Level[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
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
    const [uRes, pRes, lRes, tRes] = await Promise.all([
      supabase.from('teaching_units').select('*').eq('school_id', school.id).order('name'),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
      supabase.from('levels').select('id, name').eq('school_id', school.id),
      supabase.from('teachers').select('id, first_name, last_name').eq('school_id', school.id),
    ])
    setUnits(uRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLevels(lRes.data ?? [])
    setTeachers(tRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const openNew = () => {
    setError('')
    setForm({ code: '', name: '', ue_type: 'fundamental', semester: '1', credits: '6', coefficient: '1', hours: '45', teacher_id: '', program_id: '', level_id: '' })
    setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setError('Établissement introuvable'); setSaving(false); return }
    const teacher = teachers.find(t => t.id === form.teacher_id)
    const { error: e } = await supabase.from('teaching_units').insert({
      school_id: schoolId,
      code: form.code,
      name: form.name,
      ue_type: form.ue_type,
      semester: parseInt(form.semester) || 1,
      credits: parseInt(form.credits) || 6,
      coefficient: parseFloat(form.coefficient) || 1,
      hours: parseInt(form.hours) || 45,
      teacher_id: form.teacher_id || null,
      teacher_name: teacher ? `${teacher.first_name} ${teacher.last_name}` : '',
      program_id: form.program_id || null,
      level_id: form.level_id || null,
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cette UE ?')) return
    await supabase.from('teaching_units').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Unités d'enseignement</h1>
          <p className="text-sm text-slate-500 mt-1">{units.length} UE(s) — {units.reduce((s, u) => s + u.credits, 0)} crédits au total</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle UE</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {units.length === 0 ? (
        <div className="empty-state card p-8">
          <BookOpen className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">Aucune UE créée</p>
        </div>
      ) : (
        <div className="table-shell overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Nom</th>
                <th className="text-left px-4 py-3 hidden sm:table-cell">Type</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Sem.</th>
                <th className="text-left px-4 py-3">Crédits</th>
                <th className="text-left px-4 py-3 hidden lg:table-cell">Coef.</th>
                <th className="text-left px-4 py-3 hidden lg:table-cell">Enseignant</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {units.map(u => {
                const prog = programs.find(p => p.id === u.program_id)
                const lvl = levels.find(l => l.id === u.level_id)
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{u.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-400">{prog?.name ?? '—'} {lvl ? `· ${lvl.name}` : ''}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{UE_TYPES[u.ue_type] ?? u.ue_type}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">S{u.semester}</td>
                    <td className="px-4 py-3"><span className="badge bg-brand-100 text-brand-700">{u.credits} ECTS</span></td>
                    <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{u.coefficient}</td>
                    <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{u.teacher_name || '—'}</td>
                    <td className="px-4 py-3 text-right"><button onClick={() => remove(u.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button></td>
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
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Nouvelle unité d'enseignement</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Code</label><input className="input font-mono" placeholder="INF101" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div><label className="label">Nom</label><input className="input" placeholder="Algorithmique" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Type</label><select className="input" value={form.ue_type} onChange={e => setForm({ ...form, ue_type: e.target.value })}>{Object.entries(UE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label">Semestre</label><select className="input" value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}><option value="1">Semestre 1</option><option value="2">Semestre 2</option></select></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="label">Crédits</label><input type="number" className="input" value={form.credits} onChange={e => setForm({ ...form, credits: e.target.value })} /></div>
                <div><label className="label">Coefficient</label><input type="number" step="0.5" className="input" value={form.coefficient} onChange={e => setForm({ ...form, coefficient: e.target.value })} /></div>
                <div><label className="label">Heures</label><input type="number" className="input" value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              </div>
              <div><label className="label">Enseignant</label><select className="input" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}><option value="">—</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}</select></div>
              <button onClick={save} disabled={saving || !form.name} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
