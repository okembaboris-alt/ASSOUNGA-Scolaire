import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, Backpack, Loader2, Package, TrendingDown, CalendarDays, ArrowUpFromLine } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, formatXAF, initials } from '../lib/format'

type Supply = { id: string; name: string; category: string | null; stock_quantity: number; unit: string; unit_price: number; description: string | null }
type Distribution = { id: string; student_id: string; supply_id: string; quantity: number; distribution_date: string; remarks: string | null }

const empty = { name: '', category: '', stock_quantity: 0, unit: 'pièce', unit_price: 0, description: '' }

export default function Supplies() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [distributions, setDistributions] = useState<Distribution[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'stock' | 'distributions'>('stock')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Supply | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showDist, setShowDist] = useState(false)
  const [distForm, setDistForm] = useState({ student_id: '', supply_id: '', quantity: 1, distribution_date: new Date().toISOString().slice(0, 10), remarks: '' })

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [supRes, distRes, stRes] = await Promise.all([
      supabase.from('supplies').select('*').eq('school_id', s.id).order('name'),
      supabase.from('supply_distributions').select('*').eq('school_id', s.id).order('distribution_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setSupplies(supRes.data as Supply[] ?? [])
    setDistributions(distRes.data as Distribution[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }
  const supplyName = (id: string) => supplies.find(x => x.id === id)?.name ?? '—'
  const filteredSup = supplies.filter(s => `${s.name} ${s.category}`.toLowerCase().includes(q.toLowerCase()))

  const saveSupply = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, category: form.category || null, description: form.description || null, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('supplies').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('supplies').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); setForm(empty); load()
  }

  const saveDist = async () => {
    if (!school || !distForm.student_id || !distForm.supply_id) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('supply_distributions').insert({ school_id: school.id, student_id: distForm.student_id, supply_id: distForm.supply_id, quantity: distForm.quantity, distribution_date: distForm.distribution_date, remarks: distForm.remarks || null })
    if (er) { setError(er.message); setSaving(false); return }
    const sup = supplies.find(s => s.id === distForm.supply_id)
    if (sup) await supabase.from('supplies').update({ stock_quantity: Math.max(0, sup.stock_quantity - distForm.quantity) }).eq('id', sup.id)
    setSaving(false); setShowDist(false); setDistForm({ student_id: '', supply_id: '', quantity: 1, distribution_date: new Date().toISOString().slice(0, 10), remarks: '' }); load()
  }

  const removeSupply = async (s: Supply) => { if (!confirm(`Supprimer « ${s.name} » ?`)) return; await supabase.from('supplies').delete().eq('id', s.id); load() }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const lowStock = supplies.filter(s => s.stock_quantity <= 5)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-display text-2xl font-bold text-slate-900">Fournitures scolaires</h1><p className="text-slate-500 text-sm">{supplies.length} article(s) · {lowStock.length} en stock faible · {school.name}</p></div>{tab === 'stock' ? <button onClick={() => { setEditing(null); setForm(empty); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Ajouter</button> : <button onClick={() => setShowDist(true)} className="btn-primary"><Plus className="w-4 h-4" /> Distribuer</button>}</div>

      <div className="flex bg-slate-100 rounded-xl p-1 max-w-xs"><button onClick={() => setTab('stock')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'stock' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Stock</button><button onClick={() => setTab('distributions')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'distributions' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Distributions</button></div>

      <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>

      {tab === 'stock' ? (
        filteredSup.length === 0 ? <div className="empty-state card p-8"><Backpack className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucune fourniture enregistrée'}</p></div> : (
          <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">Article</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Catégorie</th><th className="text-left px-4 py-3 font-semibold">Stock</th><th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Prix unitaire</th><th className="px-4 py-3"></th></tr></thead><tbody>
            {filteredSup.map(s => (
              <tr key={s.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Package className="w-4 h-4" /></div><div><p className="font-medium text-slate-800">{s.name}</p><p className="text-xs text-slate-400">en {s.unit}</p></div></div></td><td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{s.category ?? '—'}</td><td className="px-4 py-3"><span className={`font-semibold ${s.stock_quantity <= 5 ? 'text-danger-600' : 'text-slate-800'}`}>{s.stock_quantity}</span>{s.stock_quantity <= 5 && <TrendingDown className="w-3.5 h-3.5 text-danger-500 inline ml-1" />}</td><td className="px-4 py-3 text-slate-600 hidden md:table-cell">{formatXAF(Number(s.unit_price))}</td><td className="px-4 py-3 text-right"><div className="inline-flex gap-1"><button onClick={() => { setEditing(s); setForm({ name: s.name, category: s.category ?? '', stock_quantity: s.stock_quantity, unit: s.unit, unit_price: s.unit_price, description: s.description ?? '' }); setShowForm(true) }} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button><button onClick={() => removeSupply(s)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div></td></tr>
            ))}
          </tbody></table></div></div>
        )
      ) : (
        distributions.length === 0 ? <div className="empty-state card p-8"><ArrowUpFromLine className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune distribution enregistrée</p></div> : (
          <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">Élève</th><th className="text-left px-4 py-3 font-semibold">Article</th><th className="text-left px-4 py-3 font-semibold">Quantité</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Date</th></tr></thead><tbody>
            {distributions.map(d => { const st = students.find(s => s.id === d.student_id); return (
              <tr key={d.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3"><div className="flex items-center gap-2.5">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-7 h-7 rounded-full object-cover" /> : <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<span className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</span></div></td><td className="px-4 py-3 text-slate-600">{supplyName(d.supply_id)}</td><td className="px-4 py-3 font-semibold text-slate-800">{d.quantity}</td><td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs"><span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatDate(d.distribution_date)}</span></td></tr>
            )})}
          </tbody></table></div></div>
        )
      )}

      {showForm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md"><div className="flex items-center justify-between p-5 border-b border-slate-100"><h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier' : 'Ajouter une fourniture'}</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><form onSubmit={saveSupply} className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Nom *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Cahier 200 pages" /></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Catégorie</label><input className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Cahier, Stylo…" /></div><div><label className="label">Unité</label><input className="input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></div></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Stock</label><input type="number" min={0} className="input" value={form.stock_quantity} onChange={e => setForm({ ...form, stock_quantity: parseInt(e.target.value) || 0 })} /></div><div><label className="label">Prix unitaire (FCFA)</label><input type="number" min={0} className="input" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: parseFloat(e.target.value) || 0 })} /></div></div><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></form></div></div>)}

      {showDist && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md"><div className="flex items-center justify-between p-5 border-b border-slate-100"><h3 className="font-display font-semibold text-slate-800">Distribuer des fournitures</h3><button onClick={() => setShowDist(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><div className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Élève *</label><select className="input" value={distForm.student_id} onChange={e => setDistForm({ ...distForm, student_id: e.target.value })}><option value="">— Choisir —</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select></div><div><label className="label">Article *</label><select className="input" value={distForm.supply_id} onChange={e => setDistForm({ ...distForm, supply_id: e.target.value })}><option value="">— Choisir —</option>{supplies.filter(s => s.stock_quantity > 0).map(s => <option key={s.id} value={s.id}>{s.name} ({s.stock_quantity} en stock)</option>)}</select></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Quantité</label><input type="number" min={1} className="input" value={distForm.quantity} onChange={e => setDistForm({ ...distForm, quantity: parseInt(e.target.value) || 1 })} /></div><div><label className="label">Date</label><input type="date" className="input" value={distForm.distribution_date} onChange={e => setDistForm({ ...distForm, distribution_date: e.target.value })} /></div></div><div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowDist(false)} className="btn-ghost">Annuler</button><button onClick={saveDist} disabled={saving || !distForm.student_id || !distForm.supply_id} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></div></div></div>)}
    </div>
  )
}
