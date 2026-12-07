import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, Receipt, Loader2, Printer, CalendarDays } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, formatXAF, initials } from '../lib/format'

type Invoice = {
  id: string; student_id: string; invoice_number: string; invoice_date: string;
  due_date: string | null; total_amount: number; paid_amount: number; status: string;
  items: any[]; academic_year: string
}
type Receipt = {
  id: string; student_id: string; invoice_id: string | null; receipt_number: string;
  receipt_date: string; amount: number; payment_method: string; description: string | null
}

const STATUS_LABELS: Record<string, string> = { unpaid: 'Impayée', partial: 'Partiel', paid: 'Payée', overdue: 'En retard', cancelled: 'Annulée' }
const STATUS_TONES: Record<string, string> = { unpaid: 'bg-warning-100 text-warning-700', partial: 'bg-info-100 text-info-700', paid: 'bg-success-100 text-success-700', overdue: 'bg-danger-100 text-danger-700', cancelled: 'bg-slate-100 text-slate-500' }
const METHOD_LABELS: Record<string, string> = { cash: 'Espèces', mobile_money: 'Mobile Money', bank_transfer: 'Virement', check: 'Chèque', other: 'Autre' }

export default function Invoices() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'invoices' | 'receipts'>('invoices')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [invForm, setInvForm] = useState({ student_id: '', invoice_date: new Date().toISOString().slice(0, 10), due_date: '', items: [{ description: '', amount: 0 }], academic_year: '2026-2027' })
  const [recForm, setRecForm] = useState({ student_id: '', invoice_id: '', receipt_date: new Date().toISOString().slice(0, 10), amount: 0, payment_method: 'cash', description: '' })
  const [showReceipt, setShowReceipt] = useState(false)

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [iRes, rRes, stRes] = await Promise.all([
      supabase.from('invoices').select('*').eq('school_id', s.id).order('invoice_date', { ascending: false }),
      supabase.from('receipts').select('*').eq('school_id', s.id).order('receipt_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setInvoices(iRes.data as Invoice[] ?? [])
    setReceipts(rRes.data as Receipt[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }

  const filteredInv = invoices.filter(i => `${studentName(i.student_id)} ${i.invoice_number}`.toLowerCase().includes(q.toLowerCase()))
  const filteredRec = receipts.filter(r => `${studentName(r.student_id)} ${r.receipt_number}`.toLowerCase().includes(q.toLowerCase()))

  const saveInvoice = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !invForm.student_id) return
    setSaving(true); setError('')
    const total = invForm.items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0)
    const invNum = `FAC-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, '0')}`
    const { error: er } = await supabase.from('invoices').insert({ school_id: school.id, student_id: invForm.student_id, invoice_number: invNum, invoice_date: invForm.invoice_date, due_date: invForm.due_date || null, total_amount: total, paid_amount: 0, status: 'unpaid', items: invForm.items, academic_year: invForm.academic_year })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowForm(false); setInvForm({ student_id: '', invoice_date: new Date().toISOString().slice(0, 10), due_date: '', items: [{ description: '', amount: 0 }], academic_year: '2026-2027' }); load()
  }

  const saveReceipt = async () => {
    if (!school || !recForm.student_id) return
    setSaving(true); setError('')
    const recNum = `REC-${new Date().getFullYear()}-${String(receipts.length + 1).padStart(4, '0')}`
    const { error: er } = await supabase.from('receipts').insert({ school_id: school.id, student_id: recForm.student_id, invoice_id: recForm.invoice_id || null, receipt_number: recNum, receipt_date: recForm.receipt_date, amount: recForm.amount, payment_method: recForm.payment_method, description: recForm.description || null, academic_year: '2026-2027' })
    if (er) { setError(er.message); setSaving(false); return }
    if (recForm.invoice_id) {
      const inv = invoices.find(i => i.id === recForm.invoice_id)
      if (inv) { const newPaid = inv.paid_amount + recForm.amount; const status = newPaid >= inv.total_amount ? 'paid' : 'partial'; await supabase.from('invoices').update({ paid_amount: newPaid, status, updated_at: new Date().toISOString() }).eq('id', inv.id) }
    }
    setSaving(false); setShowReceipt(false); setRecForm({ student_id: '', invoice_id: '', receipt_date: new Date().toISOString().slice(0, 10), amount: 0, payment_method: 'cash', description: '' }); load()
  }

  const removeInvoice = async (i: Invoice) => { if (!confirm('Supprimer cette facture ?')) return; await supabase.from('invoices').delete().eq('id', i.id); load() }
  const removeReceipt = async (r: Receipt) => { if (!confirm('Supprimer ce reçu ?')) return; await supabase.from('receipts').delete().eq('id', r.id); load() }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold text-slate-900">Factures & Reçus</h1><p className="text-slate-500 text-sm">{invoices.length} facture(s) · {receipts.length} reçu(s) · {school.name}</p></div>
        {tab === 'invoices' ? <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle facture</button> : <button onClick={() => setShowReceipt(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau reçu</button>}
      </div>

      <div className="flex bg-slate-100 rounded-xl p-1 max-w-xs"><button onClick={() => setTab('invoices')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'invoices' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Factures</button><button onClick={() => setTab('receipts')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'receipts' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Reçus</button></div>

      <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>

      {tab === 'invoices' ? (
        filteredInv.length === 0 ? <div className="empty-state card p-8"><Receipt className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucune facture émise'}</p></div> : (
          <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">N°</th><th className="text-left px-4 py-3 font-semibold">Élève</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Date</th><th className="text-left px-4 py-3 font-semibold">Total</th><th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Payé</th><th className="text-left px-4 py-3 font-semibold">Statut</th><th className="px-4 py-3"></th></tr></thead><tbody>
            {filteredInv.map(i => { const st = students.find(s => s.id === i.student_id); return (
              <tr key={i.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3 font-mono text-xs text-slate-600">{i.invoice_number}</td><td className="px-4 py-3"><div className="flex items-center gap-2.5">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-7 h-7 rounded-full object-cover" /> : <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<span className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</span></div></td><td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{formatDate(i.invoice_date)}</td><td className="px-4 py-3 font-semibold text-slate-800">{formatXAF(Number(i.total_amount))}</td><td className="px-4 py-3 text-slate-600 hidden md:table-cell">{formatXAF(Number(i.paid_amount))}</td><td className="px-4 py-3"><span className={`badge ${STATUS_TONES[i.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[i.status] ?? i.status}</span></td><td className="px-4 py-3 text-right"><button onClick={() => removeInvoice(i)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></td></tr>
            )})}
          </tbody></table></div></div>
        )
      ) : (
        filteredRec.length === 0 ? <div className="empty-state card p-8"><Receipt className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun reçu émis'}</p></div> : (
          <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">N°</th><th className="text-left px-4 py-3 font-semibold">Élève</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Date</th><th className="text-left px-4 py-3 font-semibold">Montant</th><th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Méthode</th><th className="px-4 py-3"></th></tr></thead><tbody>
            {filteredRec.map(r => { const st = students.find(s => s.id === r.student_id); return (
              <tr key={r.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3 font-mono text-xs text-slate-600">{r.receipt_number}</td><td className="px-4 py-3"><div className="flex items-center gap-2.5">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-7 h-7 rounded-full object-cover" /> : <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<span className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</span></div></td><td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{formatDate(r.receipt_date)}</td><td className="px-4 py-3 font-semibold text-slate-800">{formatXAF(Number(r.amount))}</td><td className="px-4 py-3 text-slate-600 hidden md:table-cell text-xs">{METHOD_LABELS[r.payment_method] ?? r.payment_method}</td><td className="px-4 py-3 text-right"><button onClick={() => removeReceipt(r)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></td></tr>
            )})}
          </tbody></table></div></div>
        )
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto"><div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white"><h3 className="font-display font-semibold text-slate-800">Nouvelle facture</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><form onSubmit={saveInvoice} className="p-5 space-y-4">
          {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
          <div><label className="label">Élève *</label><select className="input" required value={invForm.student_id} onChange={e => setInvForm({ ...invForm, student_id: e.target.value })}><option value="">— Choisir —</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">Date</label><input type="date" className="input" value={invForm.invoice_date} onChange={e => setInvForm({ ...invForm, invoice_date: e.target.value })} /></div><div><label className="label">Échéance</label><input type="date" className="input" value={invForm.due_date} onChange={e => setInvForm({ ...invForm, due_date: e.target.value })} /></div></div>
          <div><label className="label">Lignes de facturation</label>{invForm.items.map((it, idx) => (<div key={idx} className="flex gap-2 mb-2"><input className="input flex-1" placeholder="Description" value={it.description} onChange={e => { const items = [...invForm.items]; items[idx] = { ...items[idx], description: e.target.value }; setInvForm({ ...invForm, items }) }} /><input type="number" min={0} className="input w-32" placeholder="Montant" value={it.amount} onChange={e => { const items = [...invForm.items]; items[idx] = { ...items[idx], amount: parseFloat(e.target.value) || 0 }; setInvForm({ ...invForm, items }) }} />{invForm.items.length > 1 && <button type="button" onClick={() => setInvForm({ ...invForm, items: invForm.items.filter((_, i) => i !== idx) })} className="p-2 rounded-lg hover:bg-danger-50 text-danger-600"><X className="w-4 h-4" /></button>}</div>))}<button type="button" onClick={() => setInvForm({ ...invForm, items: [...invForm.items, { description: '', amount: 0 }] })} className="text-sm text-brand-600 font-medium">+ Ajouter une ligne</button></div>
          <div className="text-right text-lg font-bold text-slate-800">Total : {formatXAF(invForm.items.reduce((s, it) => s + (Number(it.amount) || 0), 0))}</div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div>
        </form></div></div>
      )}

      {showReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md"><div className="flex items-center justify-between p-5 border-b border-slate-100"><h3 className="font-display font-semibold text-slate-800">Nouveau reçu</h3><button onClick={() => setShowReceipt(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><div className="p-5 space-y-4">
          {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
          <div><label className="label">Élève *</label><select className="input" value={recForm.student_id} onChange={e => setRecForm({ ...recForm, student_id: e.target.value, invoice_id: '' })}><option value="">— Choisir —</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select></div>
          <div><label className="label">Facture associée (optionnel)</label><select className="input" value={recForm.invoice_id} onChange={e => setRecForm({ ...recForm, invoice_id: e.target.value })}><option value="">— Aucune —</option>{invoices.filter(i => i.student_id === recForm.student_id).map(i => <option key={i.id} value={i.id}>{i.invoice_number} — {formatXAF(Number(i.total_amount))}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">Date</label><input type="date" className="input" value={recForm.receipt_date} onChange={e => setRecForm({ ...recForm, receipt_date: e.target.value })} /></div><div><label className="label">Montant (FCFA)</label><input type="number" min={0} className="input" value={recForm.amount} onChange={e => setRecForm({ ...recForm, amount: parseFloat(e.target.value) || 0 })} /></div></div>
          <div><label className="label">Méthode de paiement</label><select className="input" value={recForm.payment_method} onChange={e => setRecForm({ ...recForm, payment_method: e.target.value })}>{Object.entries(METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div><label className="label">Description</label><input className="input" value={recForm.description} onChange={e => setRecForm({ ...recForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowReceipt(false)} className="btn-ghost">Annuler</button><button onClick={saveReceipt} disabled={saving || !recForm.student_id} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div>
        </div></div></div>
      )}
    </div>
  )
}
