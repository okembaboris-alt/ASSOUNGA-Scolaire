import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CalendarRange, Plus, X, CheckCircle2, Lock, Unlock } from 'lucide-react'

type AcademicYear = {
  id: string; year_label: string; start_date: string; end_date: string;
  is_active: boolean; is_closed: boolean; created_at: string
}

export default function HigherYears() {
  const { user } = useAuth()
  const [years, setYears] = useState<AcademicYear[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ year_label: '', start_date: '', end_date: '' })

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    const { data } = await supabase.from('academic_years').select('*').eq('school_id', school.id).order('year_label', { ascending: false })
    setYears(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user!.id).maybeSingle()
    if (!school) { setError('Établissement introuvable'); setSaving(false); return }
    const { error: e } = await supabase.from('academic_years').insert({
      school_id: school.id, year_label: form.year_label, start_date: form.start_date, end_date: form.end_date,
    })
    if (e) setError(e.message); else { setShowForm(false); setForm({ year_label: '', start_date: '', end_date: '' }); load() }
    setSaving(false)
  }

  const setActive = async (y: AcademicYear) => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) return
    await supabase.from('academic_years').update({ is_active: false }).eq('school_id', school.id)
    await supabase.from('academic_years').update({ is_active: true }).eq('id', y.id)
    load()
  }

  const toggleClose = async (y: AcademicYear) => {
    await supabase.from('academic_years').update({ is_closed: !y.is_closed }).eq('id', y.id)
    load()
  }

  const remove = async (y: AcademicYear) => {
    if (!confirm(`Supprimer l'année ${y.year_label} ?`)) return
    await supabase.from('academic_years').delete().eq('id', y.id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Années académiques</h1>
          <p className="text-sm text-slate-500 mt-1">Gérez les années académiques de votre établissement</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle année</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {years.length === 0 ? (
        <div className="empty-state card p-8">
          <CalendarRange className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">Aucune année académique créée</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">Créer une année</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {years.map(y => (
            <div key={y.id} className="card p-5 relative">
              {y.is_active && <span className="absolute top-3 right-3 badge bg-success-100 text-success-700"><CheckCircle2 className="w-3 h-3" /> Active</span>}
              {y.is_closed && <span className="absolute top-3 right-3 badge bg-slate-100 text-slate-600"><Lock className="w-3 h-3" /> Clôturée</span>}
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                <CalendarRange className="w-5 h-5" />
              </div>
              <p className="font-display font-bold text-lg text-slate-900">{y.year_label}</p>
              <p className="text-xs text-slate-500 mt-1">{y.start_date} → {y.end_date}</p>
              <div className="flex gap-2 mt-4">
                {!y.is_active && !y.is_closed && (
                  <button onClick={() => setActive(y)} className="btn-ghost text-xs px-3 py-1.5">Activer</button>
                )}
                <button onClick={() => toggleClose(y)} className="btn-ghost text-xs px-3 py-1.5">
                  {y.is_closed ? <><Unlock className="w-3 h-3" /> Rouvrir</> : <><Lock className="w-3 h-3" /> Clôturer</>}
                </button>
                <button onClick={() => remove(y)} className="btn-danger text-xs px-3 py-1.5 ml-auto">Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Nouvelle année académique</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Libellé</label>
                <input className="input" placeholder="2026-2027" value={form.year_label} onChange={e => setForm({ ...form, year_label: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Date de début</label>
                  <input type="date" className="input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div>
                  <label className="label">Date de fin</label>
                  <input type="date" className="input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <button onClick={save} disabled={saving || !form.year_label} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
