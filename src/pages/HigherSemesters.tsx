import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CalendarDays, Plus, X, Lock, Unlock } from 'lucide-react'

type Semester = {
  id: string; name: string; semester_number: number; start_date: string | null;
  end_date: string | null; status: string; academic_year_id: string | null; level_id: string | null
}
type AcademicYear = { id: string; year_label: string }
type Level = { id: string; name: string }

export default function HigherSemesters() {
  const { user } = useAuth()
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [years, setYears] = useState<AcademicYear[]>([])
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
    const [sRes, yRes, lRes] = await Promise.all([
      supabase.from('semesters').select('*').eq('school_id', school.id).order('semester_number'),
      supabase.from('academic_years').select('id, year_label').eq('school_id', school.id).order('year_label', { ascending: false }),
      supabase.from('levels').select('id, name').eq('school_id', school.id).order('year_number'),
    ])
    setSemesters(sRes.data ?? [])
    setYears(yRes.data ?? [])
    setLevels(lRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const { error: e } = await supabase.from('semesters').insert({
      school_id: schoolId,
      name: form.name,
      semester_number: parseInt(form.semester_number) || 1,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      academic_year_id: form.academic_year_id || null,
      level_id: form.level_id || null,
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const toggleClose = async (s: Semester) => {
    await supabase.from('semesters').update({ status: s.status === 'active' ? 'closed' : 'active' }).eq('id', s.id)
    load()
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce semestre ?')) return
    await supabase.from('semesters').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Semestres</h1>
          <p className="text-sm text-slate-500 mt-1">Gérez les semestres des années académiques</p>
        </div>
        <button onClick={() => { setError(''); setForm({ name: '', semester_number: '1', start_date: '', end_date: '', academic_year_id: '', level_id: '' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau semestre</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {semesters.length === 0 ? (
        <div className="empty-state card p-8"><CalendarDays className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun semestre créé</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {semesters.map(s => {
            const year = years.find(y => y.id === s.academic_year_id)
            const level = levels.find(l => l.id === s.level_id)
            return (
              <div key={s.id} className="card p-5">
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><CalendarDays className="w-5 h-5" /></div>
                  <span className={`badge ${s.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{s.status === 'active' ? 'Actif' : 'Clôturé'}</span>
                </div>
                <p className="font-display font-bold text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">Semestre {s.semester_number}</p>
                <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                  {year && <p>Année: {year.year_label}</p>}
                  {level && <p>Niveau: {level.name}</p>}
                  {s.start_date && <p>Du {s.start_date} {s.end_date ? `au ${s.end_date}` : ''}</p>}
                </div>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => toggleClose(s)} className="btn-ghost text-xs px-3 py-1.5">{s.status === 'active' ? <><Lock className="w-3 h-3" /> Clôturer</> : <><Unlock className="w-3 h-3" /> Rouvrir</>}</button>
                  <button onClick={() => remove(s.id)} className="btn-danger text-xs px-2 py-1 ml-auto">Supprimer</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouveau semestre</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Nom</label><input className="input" placeholder="Semestre 1" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div><label className="label">Numéro</label><select className="input" value={form.semester_number} onChange={e => setForm({ ...form, semester_number: e.target.value })}><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></div>
              </div>
              <div><label className="label">Année académique</label><select className="input" value={form.academic_year_id} onChange={e => setForm({ ...form, academic_year_id: e.target.value })}><option value="">—</option>{years.map(y => <option key={y.id} value={y.id}>{y.year_label}</option>)}</select></div>
              <div><label className="label">Niveau</label><select className="input" value={form.level_id} onChange={e => setForm({ ...form, level_id: e.target.value })}><option value="">—</option>{levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Début</label><input type="date" className="input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><label className="label">Fin</label><input type="date" className="input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <button onClick={save} disabled={saving || !form.name} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
