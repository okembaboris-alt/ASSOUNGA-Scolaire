import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, Receipt, Loader2, Trash2, FileSpreadsheet, TrendingDown } from 'lucide-react'
import { supabase, School, Expense } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate } from '../lib/format'
import { exportToExcel } from '../lib/exports'

const methods = ['Espèces', 'Mobile Money', 'Banque', 'Carte'] as const
const categories = ['Salaires', 'Maintenance', 'Fournitures', 'Électricité', 'Eau', 'Transport', 'Cantine', 'Communication', 'Événements', 'Autre'] as const

export default function Expenses() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [q, setQ] = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ category: 'Salaires', description: '', amount: '', expense_date: new Date().toISOString().slice(0, 10), payment_method: 'Espèces', recipient: '' })

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const { data: ex } = await supabase.from('expenses').select('*').eq('school_id', s.id).order('expense_date', { ascending: false })
    setExpenses(ex as Expense[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = expenses.filter(e =>
    `${e.description} ${e.category} ${e.recipient}`.toLowerCase().includes(q.toLowerCase()) &&
    (filterCat === '' || e.category === filterCat)
  )
  const total = filtered.reduce((s, e) => s + e.amount, 0)

  const byCategory = categories.map(c => ({
    category: c,
    total: expenses.filter(e => e.category === c).reduce((s, e) => s + e.amount, 0),
  count: expenses.filter(e => e.category === c).length,
  })).filter(c => c.count > 0)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const { error: insErr } = await supabase.from('expenses').insert({
      school_id: school.id,
      category: form.category,
      description: form.description,
      amount: parseInt(form.amount, 10) || 0,
      expense_date: form.expense_date,
      payment_method: form.payment_method,
      recipient: form.recipient,
    })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    setError(''); setSaving(false); setShowForm(false)
    setForm({ category: 'Salaires', description: '', amount: '', expense_date: new Date().toISOString().slice(0, 10), payment_method: 'Espèces', recipient: '' })
    load()
  }

  const remove = async (e: Expense) => {
    if (!confirm(`Supprimer cette dépense ?`)) return
    const { error: delErr } = await supabase.from('expenses').delete().eq('id', e.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Dépenses</h1>
          <p className="text-slate-500 text-sm">Total : <span className="font-semibold text-danger-600">{formatXAF(total)}</span> · {filtered.length} dépense(s)</p>
        </div>
        <div className="flex gap-2">
          {expenses.length > 0 && <button onClick={() => exportToExcel('depenses', 'Dépenses', filtered.map(e => ({ Date: formatDate(e.expense_date), Catégorie: e.category, Description: e.description, Bénéficiaire: e.recipient, Méthode: e.payment_method, Montant: e.amount })))} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Excel</button>}
          <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle dépense</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-danger-50 text-danger-600"><TrendingDown className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total dépenses</p>
          <p className="font-display text-xl font-bold text-slate-900">{formatXAF(total)}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-brand-50 text-brand-600"><Receipt className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Nombre</p>
          <p className="font-display text-xl font-bold text-slate-900">{expenses.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-warning-50 text-warning-600"><Receipt className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Catégories</p>
          <p className="font-display text-xl font-bold text-slate-900">{byCategory.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-info-100 text-info-700"><TrendingDown className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Moyenne / dépense</p>
          <p className="font-display text-xl font-bold text-slate-900">{expenses.length ? formatXAF(Math.round(total / expenses.length)) : '—'}</p>
        </div>
      </div>

      {byCategory.length > 0 && (
        <div className="card p-5">
          <h3 className="font-display font-semibold text-slate-800 mb-4">Dépenses par catégorie</h3>
          <div className="space-y-2">
            {byCategory.map(c => (
              <div key={c.category} className="flex items-center gap-3">
                <span className="text-sm text-slate-600 w-32 shrink-0">{c.category}</span>
                <div className="flex-1 h-6 bg-slate-50 rounded-lg overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-lg flex items-center justify-end pr-2" style={{ width: `${total > 0 ? (c.total / total * 100) : 0}%`, minWidth: '60px' }}>
                    <span className="text-xs text-white font-medium">{formatXAF(c.total)}</span>
                  </div>
                </div>
                <span className="text-xs text-slate-400 w-8 text-right">{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher une dépense…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-[180px]" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="">Toutes catégories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Date</th>
                <th className="text-left px-4 py-3 font-semibold">Catégorie</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Description</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Bénéficiaire</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Méthode</th>
                <th className="text-right px-4 py-3 font-semibold">Montant</th>
                <th className="text-right px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-10">Aucune dépense.</td></tr>
              ) : filtered.map(e => (
                <tr key={e.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-slate-600">{formatDate(e.expense_date)}</td>
                  <td className="px-4 py-3"><span className="badge bg-danger-100 text-danger-700">{e.category}</span></td>
                  <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{e.description || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{e.recipient || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{e.payment_method}</td>
                  <td className="px-4 py-3 text-right font-semibold text-danger-600">{formatXAF(e.amount)}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => remove(e)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Nouvelle dépense</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 sm:col-span-2">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              <div><label className="label">Catégorie</label><select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{categories.map(c => <option key={c}>{c}</option>)}</select></div>
              <div><label className="label">Date</label><input type="date" className="input" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label">Description</label><input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Motif de la dépense" /></div>
              <div><label className="label">Montant (FCFA) *</label><input type="number" className="input" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="50000" /></div>
              <div><label className="label">Bénéficiaire</label><input className="input" value={form.recipient} onChange={e => setForm({ ...form, recipient: e.target.value })} placeholder="Personne ou fournisseur payé" /></div>
              <div><label className="label">Méthode</label><select className="input" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })}>{methods.map(m => <option key={m}>{m}</option>)}</select></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Receipt className="w-4 h-4" />} Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
