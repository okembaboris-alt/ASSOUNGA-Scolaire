import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Layers, Plus, X, ListTree } from 'lucide-react'

type Cycle = { id: string; name: string; code: string; number_of_years: number }
type Level = { id: string; name: string; code: string; year_number: number; cycle_id: string | null }

export default function HigherCycles() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'cycles' | 'levels'>('cycles')
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [levels, setLevels] = useState<Level[]>([])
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
    const [cRes, lRes] = await Promise.all([
      supabase.from('cycles').select('*').eq('school_id', school.id).order('name'),
      supabase.from('levels').select('*').eq('school_id', school.id).order('year_number'),
    ])
    setCycles(cRes.data ?? [])
    setLevels(lRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const openNew = () => {
    setError('')
    if (tab === 'cycles') setForm({ name: '', code: '', number_of_years: '3' })
    else setForm({ name: '', code: '', year_number: '1', cycle_id: '' })
    setShowForm(true)
  }

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    if (tab === 'cycles') {
      const { error: e } = await supabase.from('cycles').insert({
        school_id: schoolId, name: form.name, code: form.code, number_of_years: parseInt(form.number_of_years) || 3,
      })
      if (e) setError(e.message); else { setShowForm(false); load() }
    } else {
      const { error: e } = await supabase.from('levels').insert({
        school_id: schoolId, name: form.name, code: form.code, year_number: parseInt(form.year_number) || 1, cycle_id: form.cycle_id || null,
      })
      if (e) setError(e.message); else { setShowForm(false); load() }
    }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cet élément ?')) return
    await supabase.from(tab).delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Cycles & Niveaux</h1>
          <p className="text-sm text-slate-500 mt-1">Gérez les cycles (Licence, Master, Doctorat) et les niveaux (L1, L2, M1...)</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Ajouter</button>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setTab('cycles')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === 'cycles' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Cycles ({cycles.length})</button>
        <button onClick={() => setTab('levels')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === 'levels' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Niveaux ({levels.length})</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {tab === 'cycles' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cycles.map(c => (
            <div key={c.id} className="card p-5">
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-3"><Layers className="w-5 h-5" /></div>
              <p className="font-display font-bold text-slate-900">{c.name}</p>
              {c.code && <p className="text-xs text-slate-400 font-mono mt-0.5">{c.code}</p>}
              <p className="text-sm text-slate-500 mt-2">Durée: {c.number_of_years} an(s)</p>
              <div className="flex justify-between items-center mt-4">
                <span className="text-xs text-slate-400">{levels.filter(l => l.cycle_id === c.id).length} niveau(x)</span>
                <button onClick={() => remove(c.id)} className="btn-danger text-xs px-2 py-1">Supprimer</button>
              </div>
            </div>
          ))}
          {cycles.length === 0 && <p className="text-sm text-slate-400 col-span-full text-center py-8">Aucun cycle créé. Ex: Licence (3 ans), Master (2 ans), Doctorat (3 ans)</p>}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {levels.map(l => {
            const cycle = cycles.find(c => c.id === l.cycle_id)
            return (
              <div key={l.id} className="card p-5">
                <div className="w-10 h-10 rounded-lg bg-info-50 text-info-600 flex items-center justify-center mb-3"><ListTree className="w-5 h-5" /></div>
                <p className="font-display font-bold text-slate-900">{l.name}</p>
                {l.code && <p className="text-xs text-slate-400 font-mono mt-0.5">{l.code}</p>}
                <p className="text-sm text-slate-500 mt-2">Année {l.year_number}{cycle ? ` · ${cycle.name}` : ''}</p>
                <button onClick={() => remove(l.id)} className="btn-danger text-xs px-2 py-1 mt-3">Supprimer</button>
              </div>
            )
          })}
          {levels.length === 0 && <p className="text-sm text-slate-400 col-span-full text-center py-8">Aucun niveau créé. Ex: L1, L2, L3, M1, M2, D1</p>}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Ajouter — {tab === 'cycles' ? 'Cycle' : 'Niveau'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div><label className="label">Nom</label><input className="input" placeholder={tab === 'cycles' ? 'Licence' : 'L1'} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="label">Code</label><input className="input font-mono" placeholder={tab === 'cycles' ? 'LIC' : 'L1'} value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
              {tab === 'cycles' ? (
                <div><label className="label">Durée (années)</label><input type="number" min={1} max={8} className="input" value={form.number_of_years} onChange={e => setForm({ ...form, number_of_years: e.target.value })} /></div>
              ) : (
                <>
                  <div><label className="label">Numéro d'année</label><input type="number" min={1} max={8} className="input" value={form.year_number} onChange={e => setForm({ ...form, year_number: e.target.value })} /></div>
                  <div><label className="label">Cycle</label><select className="input" value={form.cycle_id} onChange={e => setForm({ ...form, cycle_id: e.target.value })}><option value="">—</option>{cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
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
