import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, Utensils, Loader2, Trash2, FileSpreadsheet, Calendar, Pencil } from 'lucide-react'
import { supabase, School, Student, CanteenMeal, CanteenAttendance } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate } from '../lib/format'
import { exportToExcel } from '../lib/exports'

const mealTypes = [
  { value: 'petit_dejeuner', label: 'Petit-déjeuner' },
  { value: 'dejeuner', label: 'Déjeuner' },
  { value: 'gouter', label: 'Goûter' },
] as const

const mealLabel = (t: string) => mealTypes.find(m => m.value === t)?.label ?? t

export default function Canteen() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [meals, setMeals] = useState<CanteenMeal[]>([])
  const [attendance, setAttendance] = useState<(CanteenAttendance & { student?: Student; meal?: CanteenMeal })[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showMealForm, setShowMealForm] = useState(false)
  const [showAttForm, setShowAttForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingMeal, setEditingMeal] = useState<CanteenMeal | null>(null)
  const [mealForm, setMealForm] = useState({ meal_date: new Date().toISOString().slice(0, 10), meal_type: 'dejeuner', menu: '', price: '', servings_planned: '' })
  const [attForm, setAttForm] = useState({ student_id: '', meal_id: '', paid: false })

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [st, ml, att] = await Promise.all([
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('canteen_meals').select('*').eq('school_id', s.id).order('meal_date', { ascending: false }),
      supabase.from('canteen_attendance').select('*, student:students(*), meal:canteen_meals(*)').eq('school_id', s.id).order('created_at', { ascending: false }),
    ])
    setStudents(st.data as Student[])
    setMeals(ml.data as CanteenMeal[])
    setAttendance(att.data as any)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filteredMeals = meals.filter(m => `${m.menu} ${mealLabel(m.meal_type)} ${m.meal_date}`.toLowerCase().includes(q.toLowerCase()))
  const todayMeals = meals.filter(m => m.meal_date === new Date().toISOString().slice(0, 10))
  const totalRevenue = attendance.filter(a => a.paid).reduce((s, a) => s + (a.meal?.price || 0), 0)
  const totalServed = attendance.length

  const saveMeal = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const payload = {
      school_id: school.id,
      meal_date: mealForm.meal_date,
      meal_type: mealForm.meal_type,
      menu: mealForm.menu,
      price: parseInt(mealForm.price, 10) || 0,
      servings_planned: parseInt(mealForm.servings_planned, 10) || 0,
    }
    if (editingMeal) {
      const { error: updErr } = await supabase.from('canteen_meals').update(payload).eq('id', editingMeal.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
    } else {
      const { error: insErr } = await supabase.from('canteen_meals').insert(payload)
      if (insErr) { setError(insErr.message); setSaving(false); return }
    }
    setError(''); setSaving(false); setShowMealForm(false); setEditingMeal(null)
    setMealForm({ meal_date: new Date().toISOString().slice(0, 10), meal_type: 'dejeuner', menu: '', price: '', servings_planned: '' })
    load()
  }

  const openEditMeal = (m: CanteenMeal) => {
    setEditingMeal(m)
    setMealForm({ meal_date: m.meal_date, meal_type: m.meal_type, menu: m.menu, price: String(m.price), servings_planned: String(m.servings_planned) })
    setError(''); setShowMealForm(true)
  }

  const saveAtt = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const { error: insErr } = await supabase.from('canteen_attendance').insert({
      school_id: school.id,
      student_id: attForm.student_id,
      meal_id: attForm.meal_id,
      paid: attForm.paid,
    })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    setError(''); setSaving(false); setShowAttForm(false)
    setAttForm({ student_id: '', meal_id: '', paid: false })
    load()
  }

  const togglePaid = async (a: CanteenAttendance) => {
    const { error: updErr } = await supabase.from('canteen_attendance').update({ paid: !a.paid }).eq('id', a.id)
    if (updErr) { setError(updErr.message); return }
    load()
  }

  const removeMeal = async (m: CanteenMeal) => {
    if (!confirm(`Supprimer ce repas du ${formatDate(m.meal_date)} ?`)) return
    const { error: delErr } = await supabase.from('canteen_meals').delete().eq('id', m.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  const removeAtt = async (a: CanteenAttendance) => {
    const { error: delErr } = await supabase.from('canteen_attendance').delete().eq('id', a.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Cantine</h1>
          <p className="text-slate-500 text-sm">{meals.length} repas planifiés · {totalServed} élève(s) servis · Recettes : <span className="font-semibold text-success-600">{formatXAF(totalRevenue)}</span></p>
        </div>
        <div className="flex gap-2">
          {meals.length > 0 && <button onClick={() => setShowAttForm(true)} className="btn-ghost"><Plus className="w-4 h-4" /> Servir un repas</button>}
          <button onClick={() => { setEditingMeal(null); setMealForm({ meal_date: new Date().toISOString().slice(0, 10), meal_type: 'dejeuner', menu: '', price: '', servings_planned: '' }); setShowMealForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Planifier un repas</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-brand-50 text-brand-600"><Utensils className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Repas planifiés</p>
          <p className="font-display text-xl font-bold text-slate-900">{meals.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-accent-50 text-accent-600"><Calendar className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Repas aujourd'hui</p>
          <p className="font-display text-xl font-bold text-slate-900">{todayMeals.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-success-50 text-success-600"><Utensils className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Élèves servis</p>
          <p className="font-display text-xl font-bold text-slate-900">{totalServed}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-info-100 text-info-700"><Utensils className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Recettes cantine</p>
          <p className="font-display text-xl font-bold text-slate-900">{formatXAF(totalRevenue)}</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher un repas, un menu…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Date</th>
                <th className="text-left px-4 py-3 font-semibold">Type</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Menu</th>
                <th className="text-right px-4 py-3 font-semibold hidden md:table-cell">Couverts</th>
                <th className="text-right px-4 py-3 font-semibold">Prix</th>
                <th className="text-right px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {filteredMeals.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-slate-400 py-10">Aucun repas planifié.</td></tr>
              ) : filteredMeals.map(m => (
                <tr key={m.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-slate-800 font-medium">{formatDate(m.meal_date)}</td>
                  <td className="px-4 py-3"><span className="badge bg-brand-100 text-brand-700">{mealLabel(m.meal_type)}</span></td>
                  <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{m.menu || '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600 hidden md:table-cell">{m.servings_planned}</td>
                  <td className="px-4 py-3 text-right font-semibold text-brand-700">{m.price ? formatXAF(m.price) : '—'}</td>
                  <td className="px-4 py-3 text-right"><div className="inline-flex gap-1"><button onClick={() => openEditMeal(m)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button><button onClick={() => removeMeal(m)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {attendance.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <h3 className="font-display font-semibold text-slate-800">Élèves servis en cantine</h3>
            <button onClick={() => exportToExcel('cantine', 'Cantine', attendance.map(a => ({ Élève: `${a.student?.first_name ?? ''} ${a.student?.last_name ?? ''}`, Classe: a.student?.class_name ?? '', Date: a.meal?.meal_date ?? '', Repas: a.meal ? mealLabel(a.meal.meal_type) : '', Prix: a.meal?.price ?? 0, Payé: a.paid ? 'Oui' : 'Non' })))} className="btn-ghost text-sm"><FileSpreadsheet className="w-4 h-4" /> Excel</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Élève</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Classe</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Repas</th>
                  <th className="text-right px-4 py-3 font-semibold">Prix</th>
                  <th className="text-center px-4 py-3 font-semibold">Payé</th>
                  <th className="text-right px-4 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {attendance.map(a => (
                  <tr key={a.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-800 font-medium">{a.student?.first_name} {a.student?.last_name}</td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{a.student?.class_name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{a.meal?.meal_date ? formatDate(a.meal.meal_date) : '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{a.meal ? mealLabel(a.meal.meal_type) : '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-700">{a.meal?.price ? formatXAF(a.meal.price) : '—'}</td>
                    <td className="px-4 py-3 text-center"><button onClick={() => togglePaid(a)} className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.paid ? 'bg-success-100 text-success-700' : 'bg-warning-100 text-warning-700'}`}>{a.paid ? 'Payé' : 'En attente'}</button></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => removeAtt(a)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showMealForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">{editingMeal ? 'Modifier le repas' : 'Planifier un repas'}</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 sm:col-span-2">{error}</div>}
              <button onClick={() => setShowMealForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveMeal} className="p-5 grid sm:grid-cols-2 gap-4">
              <div><label className="label">Date *</label><input type="date" className="input" required value={mealForm.meal_date} onChange={e => setMealForm({ ...mealForm, meal_date: e.target.value })} /></div>
              <div><label className="label">Type de repas</label><select className="input" value={mealForm.meal_type} onChange={e => setMealForm({ ...mealForm, meal_type: e.target.value })}>{mealTypes.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
              <div className="sm:col-span-2"><label className="label">Menu</label><input className="input" value={mealForm.menu} onChange={e => setMealForm({ ...mealForm, menu: e.target.value })} placeholder="Riz, sauce, poulet" /></div>
              <div><label className="label">Prix (FCFA)</label><input type="number" className="input" value={mealForm.price} onChange={e => setMealForm({ ...mealForm, price: e.target.value })} placeholder="500" /></div>
              <div><label className="label">Couverts prévus</label><input type="number" className="input" value={mealForm.servings_planned} onChange={e => setMealForm({ ...mealForm, servings_planned: e.target.value })} placeholder="50" /></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowMealForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Utensils className="w-4 h-4" />} {editingMeal ? 'Enregistrer' : 'Planifier'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAttForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Servir un repas</h3>
              <button onClick={() => setShowAttForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveAtt} className="p-5 space-y-4">
              <div><label className="label">Élève *</label>
                <select className="input" required value={attForm.student_id} onChange={e => setAttForm({ ...attForm, student_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div><label className="label">Repas *</label>
                <select className="input" required value={attForm.meal_id} onChange={e => setAttForm({ ...attForm, meal_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {meals.map(m => <option key={m.id} value={m.id}>{formatDate(m.meal_date)} — {mealLabel(m.meal_type)} ({m.menu || 'menu non précisé'})</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="att-paid" checked={attForm.paid} onChange={e => setAttForm({ ...attForm, paid: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-brand-600" />
                <label htmlFor="att-paid" className="text-sm text-slate-600">Repas payé</label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAttForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Utensils className="w-4 h-4" />} Servir</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
