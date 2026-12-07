import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { BookMarked, Plus, X, Building2, Layers } from 'lucide-react'

type Faculty = { id: string; name: string; code: string; dean_name: string; status: string }
type Department = { id: string; name: string; code: string; head_name: string; faculty_id: string | null; status: string }
type Program = { id: string; name: string; code: string; cycle_type: string; duration_years: number; responsible_name: string; faculty_id: string | null; department_id: string | null; status: string }

export default function HigherPrograms() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'faculties' | 'departments' | 'programs'>('faculties')
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    const [fRes, dRes, pRes] = await Promise.all([
      supabase.from('faculties').select('*').eq('school_id', school.id).order('name'),
      supabase.from('departments').select('*').eq('school_id', school.id).order('name'),
      supabase.from('programs').select('*').eq('school_id', school.id).order('name'),
    ])
    setFaculties(fRes.data ?? [])
    setDepartments(dRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const openNew = () => {
    setError('')
    if (tab === 'faculties') setForm({ name: '', code: '', dean_name: '' })
    else if (tab === 'departments') setForm({ name: '', code: '', head_name: '', faculty_id: '' })
    else setForm({ name: '', code: '', cycle_type: 'Licence', duration_years: '3', responsible_name: '', faculty_id: '', department_id: '' })
    setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user!.id).maybeSingle()
    if (!school) { setError('Établissement introuvable'); setSaving(false); return }
    const sid = school.id
    let err: string | null = null
    if (tab === 'faculties') {
      const { error: e } = await supabase.from('faculties').insert({ school_id: sid, name: form.name, code: form.code, dean_name: form.dean_name })
      err = e?.message ?? null
    } else if (tab === 'departments') {
      const { error: e } = await supabase.from('departments').insert({ school_id: sid, name: form.name, code: form.code, head_name: form.head_name, faculty_id: form.faculty_id || null })
      err = e?.message ?? null
    } else {
      const { error: e } = await supabase.from('programs').insert({ school_id: sid, name: form.name, code: form.code, cycle_type: form.cycle_type, duration_years: parseInt(form.duration_years) || 3, responsible_name: form.responsible_name, faculty_id: form.faculty_id || null, department_id: form.department_id || null })
      err = e?.message ?? null
    }
    if (err) setError(err); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cet élément ?')) return
    await supabase.from(tab).delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  const tabs = [
    { key: 'faculties' as const, label: 'Facultés', count: faculties.length },
    { key: 'departments' as const, label: 'Départements', count: departments.length },
    { key: 'programs' as const, label: 'Filières', count: programs.length },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Filières & Facultés</h1>
          <p className="text-sm text-slate-500 mt-1">Organisation académique de votre établissement</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Ajouter</button>
      </div>

      <div className="flex gap-2">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === t.key ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t.label} <span className={`ml-1.5 text-xs ${tab === t.key ? 'text-brand-200' : 'text-slate-400'}`}>({t.count})</span>
          </button>
        ))}
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {tab === 'faculties' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {faculties.map(f => (
            <div key={f.id} className="card p-5">
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-3"><Building2 className="w-5 h-5" /></div>
              <p className="font-display font-bold text-slate-900">{f.name}</p>
              {f.code && <p className="text-xs text-slate-400 font-mono mt-0.5">{f.code}</p>}
              {f.dean_name && <p className="text-sm text-slate-500 mt-2">Doyen: {f.dean_name}</p>}
              <div className="flex justify-between items-center mt-4">
                <span className={`badge ${f.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{f.status === 'active' ? 'Actif' : 'Inactif'}</span>
                <button onClick={() => remove(f.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
              </div>
            </div>
          ))}
          {faculties.length === 0 && <p className="text-sm text-slate-400 col-span-full text-center py-8">Aucune faculté créée</p>}
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map(d => {
            const fac = faculties.find(f => f.id === d.faculty_id)
            return (
              <div key={d.id} className="card p-5">
                <div className="w-10 h-10 rounded-lg bg-info-50 text-info-600 flex items-center justify-center mb-3"><Layers className="w-5 h-5" /></div>
                <p className="font-display font-bold text-slate-900">{d.name}</p>
                {d.code && <p className="text-xs text-slate-400 font-mono mt-0.5">{d.code}</p>}
                {fac && <p className="text-sm text-slate-500 mt-2">Faculté: {fac.name}</p>}
                {d.head_name && <p className="text-sm text-slate-500">Chef: {d.head_name}</p>}
                <div className="flex justify-between items-center mt-4">
                  <span className={`badge ${d.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{d.status === 'active' ? 'Actif' : 'Inactif'}</span>
                  <button onClick={() => remove(d.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
                </div>
              </div>
            )
          })}
          {departments.length === 0 && <p className="text-sm text-slate-400 col-span-full text-center py-8">Aucun département créé</p>}
        </div>
      )}

      {tab === 'programs' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map(p => {
            const fac = faculties.find(f => f.id === p.faculty_id)
            const dep = departments.find(d => d.id === p.department_id)
            return (
              <div key={p.id} className="card p-5">
                <div className="w-10 h-10 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center mb-3"><BookMarked className="w-5 h-5" /></div>
                <p className="font-display font-bold text-slate-900">{p.name}</p>
                {p.code && <p className="text-xs text-slate-400 font-mono mt-0.5">{p.code}</p>}
                <div className="mt-2 space-y-0.5">
                  <p className="text-xs text-slate-500">Cycle: {p.cycle_type} ({p.duration_years} ans)</p>
                  {fac && <p className="text-xs text-slate-500">Faculté: {fac.name}</p>}
                  {dep && <p className="text-xs text-slate-500">Dépt: {dep.name}</p>}
                  {p.responsible_name && <p className="text-xs text-slate-500">Resp: {p.responsible_name}</p>}
                </div>
                <div className="flex justify-between items-center mt-4">
                  <span className={`badge ${p.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{p.status === 'active' ? 'Actif' : 'Inactif'}</span>
                  <button onClick={() => remove(p.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
                </div>
              </div>
            )
          })}
          {programs.length === 0 && <p className="text-sm text-slate-400 col-span-full text-center py-8">Aucune filière créée</p>}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Ajouter — {tabs.find(t => t.key === tab)?.label}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div><label className="label">Nom</label><input className="input" value={form.name ?? ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="label">Code</label><input className="input" value={form.code ?? ''} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
              {tab === 'faculties' && <div><label className="label">Doyen</label><input className="input" value={form.dean_name ?? ''} onChange={e => setForm({ ...form, dean_name: e.target.value })} /></div>}
              {tab === 'departments' && (
                <>
                  <div><label className="label">Chef de département</label><input className="input" value={form.head_name ?? ''} onChange={e => setForm({ ...form, head_name: e.target.value })} /></div>
                  <div><label className="label">Faculté</label>
                    <select className="input" value={form.faculty_id ?? ''} onChange={e => setForm({ ...form, faculty_id: e.target.value })}>
                      <option value="">—</option>
                      {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                </>
              )}
              {tab === 'programs' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="label">Cycle</label>
                      <select className="input" value={form.cycle_type ?? 'Licence'} onChange={e => setForm({ ...form, cycle_type: e.target.value })}>
                        <option>Licence</option><option>Master</option><option>Doctorat</option><option>Autre</option>
                      </select>
                    </div>
                    <div><label className="label">Durée (ans)</label><input type="number" className="input" value={form.duration_years ?? '3'} onChange={e => setForm({ ...form, duration_years: e.target.value })} /></div>
                  </div>
                  <div><label className="label">Responsable</label><input className="input" value={form.responsible_name ?? ''} onChange={e => setForm({ ...form, responsible_name: e.target.value })} /></div>
                  <div><label className="label">Faculté</label>
                    <select className="input" value={form.faculty_id ?? ''} onChange={e => setForm({ ...form, faculty_id: e.target.value })}>
                      <option value="">—</option>
                      {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Département</label>
                    <select className="input" value={form.department_id ?? ''} onChange={e => setForm({ ...form, department_id: e.target.value })}>
                      <option value="">—</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                </>
              )}
              <button onClick={save} disabled={saving || !form.name} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
