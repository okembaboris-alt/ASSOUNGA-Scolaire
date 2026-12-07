import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, Coins, Loader2 } from 'lucide-react'
import { supabase, School } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'

type FeeType = {
  id: string; school_id: string; name: string; fee_category: string;
  amount: number; class_name: string | null; description: string | null;
  is_recurring: boolean; billing_frequency: string
}

const empty = {
  name: '', fee_category: 'tuition', amount: 0, class_name: '', description: '',
  is_recurring: false, billing_frequency: 'monthly'
}

const CATEGORY_LABELS: Record<string, string> = {
  registration: 'Inscription', tuition: 'Scolarité', monthly: 'Mensualité', canteen: 'Cantine', transport: 'Transport', other: 'Autre'
}
const CATEGORY_TONES: Record<string, string> = {
  registration: 'bg-brand-100 text-brand-700', tuition: 'bg-info-100 text-info-700', monthly: 'bg-accent-100 text-accent-700',
  canteen: 'bg-warning-100 text-warning-700', transport: 'bg-success-100 text-success-700', other: 'bg-slate-100 text-slate-600'
}
const FREQ_LABELS: Record<string, string> = { one_time: 'Paiement unique', monthly: 'Mensuel', quarterly: 'Trimestriel', annually: 'Annuel' }

export default function FeeTypes() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [fees, setFees] = useState<FeeType[]>([])
  const [classes, setClasses] = useState<{ name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<FeeType | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [fRes, cRes] = await Promise.all([
      supabase.from('fee_types').select('*').eq('school_id', s.id).order('fee_category'),
      supabase.from('classes').select('name').eq('school_id', s.id).order('name'),
    ])
    setFees(fRes.data as FeeType[] ?? [])
    setClasses(cRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = fees.filter(f => `${f.name} ${f.fee_category} ${f.class_name ?? ''}`.toLowerCase().includes(q.toLowerCase()))

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (f: FeeType) => {
    setEditing(f)
    setForm({ name: f.name, fee_category: f.fee_category, amount: f.amount, class_name: f.class_name ?? '', description: f.description ?? '', is_recurring: f.is_recurring, billing_frequency: f.billing_frequency })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, class_name: form.class_name || null, description: form.description || null, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('fee_types').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('fee_types').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (f: FeeType) => {
    if (!confirm(`Supprimer le frais « ${f.name} » ?`)) return
    await supabase.from('fee_types').delete().eq('id', f.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Frais & Tarifs</h1>
          <p className="text-slate-500 text-sm">{fees.length} type(s) de frais · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau frais</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><Coins className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun frais défini'}</p></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Frais</th>
                  <th className="text-left px-4 py-3 font-semibold">Catégorie</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Classe</th>
                  <th className="text-left px-4 py-3 font-semibold">Montant</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Fréquence</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(f => (
                  <tr key={f.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Coins className="w-4 h-4" /></div><div><p className="font-medium text-slate-800">{f.name}</p>{f.description && <p className="text-xs text-slate-400">{f.description}</p>}</div></div></td>
                    <td className="px-4 py-3"><span className={`badge ${CATEGORY_TONES[f.fee_category] ?? 'bg-slate-100 text-slate-600'}`}>{CATEGORY_LABELS[f.fee_category] ?? f.fee_category}</span></td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{f.class_name ?? 'Toutes'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{formatXAF(Number(f.amount))}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{f.is_recurring ? FREQ_LABELS[f.billing_frequency] ?? f.billing_frequency : 'Paiement unique'}</td>
                    <td className="px-4 py-3 text-right"><div className="inline-flex gap-1"><button onClick={() => openEdit(f)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button><button onClick={() => remove(f)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier le frais' : 'Nouveau frais'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Nom du frais *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Scolarité mensuelle" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Catégorie</label><select className="input" value={form.fee_category} onChange={e => setForm({ ...form, fee_category: e.target.value })}>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label">Montant (FCFA)</label><input type="number" min={0} className="input" value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              <div><label className="label">Classe concernée</label><select className="input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })}><option value="">Toutes les classes</option>{classes.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}</select></div>
              <div className="flex items-center gap-2"><input type="checkbox" id="recurring" checked={form.is_recurring} onChange={e => setForm({ ...form, is_recurring: e.target.checked })} className="rounded" /><label htmlFor="recurring" className="text-sm text-slate-600">Frais récurrent</label></div>
              {form.is_recurring && <div><label className="label">Fréquence</label><select className="input" value={form.billing_frequency} onChange={e => setForm({ ...form, billing_frequency: e.target.value })}>{Object.entries(FREQ_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>}
              <div><label className="label">Description</label><textarea className="input min-h-[60px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
