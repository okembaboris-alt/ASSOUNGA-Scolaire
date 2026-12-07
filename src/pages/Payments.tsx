import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, Wallet, Loader2, Trash2, FileSpreadsheet } from 'lucide-react'
import { supabase, School, Student, Payment } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate } from '../lib/format'
import { exportToExcel } from '../lib/exports'
import jsPDF from 'jspdf'
import { getLogoUrl } from '../lib/logo'
import { Printer } from 'lucide-react'

const methods = ['Espèces', 'Mobile Money', 'Banque', 'Carte'] as const
const statuses = ['paid', 'pending', 'cancelled', 'refunded'] as const

export default function Payments() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [form, setForm] = useState({ reference: '', student_id: '', payer_name: '', amount: '', fee_type: 'Scolarité', payment_method: 'Espèces' as typeof methods[number], status: 'paid' as typeof statuses[number] })

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const logo = await getLogoUrl((s as School).logo_path)
    setLogoUrl(logo)
    const [st, pay] = await Promise.all([
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('payments').select('*').eq('school_id', s.id).order('paid_at', { ascending: false }),
    ])
    setStudents(st.data as Student[])
    setPayments(pay.data as Payment[])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const total = payments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0)
  const pending = payments.filter(p => p.status === 'pending').length
  const filtered = payments.filter(p => `${p.payer_name} ${p.reference} ${p.fee_type}`.toLowerCase().includes(q.toLowerCase()))
  const byMethod = methods.map(m => ({ method: m, total: payments.filter(p => p.payment_method === m && p.status === 'paid').reduce((s, p) => s + p.amount, 0), count: payments.filter(p => p.payment_method === m).length })).filter(m => m.count > 0)

  const genRef = () => 'PAY-' + Math.random().toString(36).slice(2, 8).toUpperCase()

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const ref = form.reference || genRef()
    const { error: insError } = await supabase.from('payments').insert({
      school_id: school.id,
      student_id: form.student_id || null,
      reference: ref,
      payer_name: form.payer_name,
      amount: parseInt(form.amount, 10) || 0,
      fee_type: form.fee_type,
      payment_method: form.payment_method,
      status: form.status,
      paid_at: form.status === 'paid' ? new Date().toISOString() : null,
    })
    setSaving(false)
    if (insError) { setError(insError.message); return }
    setError(''); setShowForm(false)
    setForm({ reference: '', student_id: '', payer_name: '', amount: '', fee_type: 'Scolarité', payment_method: 'Espèces', status: 'paid' })
    load()
  }

  const printReceipt = async (p: Payment) => {
    if (!school) return
    const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'landscape' })
    const pw = doc.internal.pageSize.getWidth()
    const ph = doc.internal.pageSize.getHeight()
    const navy: [number, number, number] = [14, 44, 88]
    doc.setFillColor(...navy)
    doc.rect(0, 0, pw, 18, 'F')
    if (logoUrl) {
      try {
        const img = await fetch(logoUrl)
        const blob = await img.blob()
        const reader = new FileReader()
        const dataUrl: string = await new Promise(res => { reader.onload = () => res(reader.result as string); reader.readAsDataURL(blob) })
        const fmt = dataUrl.includes('image/png') ? 'PNG' : 'JPEG'
        doc.addImage(dataUrl, fmt, 6, 3, 12, 12)
      } catch { /* skip */ }
    }
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(school.name, 22, 9)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.text('REÇU DE PAIEMENT', pw - 6, 9, { align: 'right' })
    doc.setTextColor(40, 40, 40)
    doc.setFontSize(8)
    let yy = 26
    const lines = [
      ['Référence', p.reference],
      ['Payeur', p.payer_name],
      ['Type de frais', p.fee_type],
      ['Méthode', p.payment_method],
      ['Montant', `${formatXAF(p.amount)}`],
      ['Statut', p.status === 'paid' ? 'Payé' : p.status],
      ['Date', formatDate(p.paid_at)],
    ] as [string, string][]
    lines.forEach(([k, v]) => {
      doc.setFont('helvetica', 'bold'); doc.text(k, 6, yy)
      doc.setFont('helvetica', 'normal'); doc.text(v, 60, yy)
      yy += 7
    })
    doc.setDrawColor(...navy); doc.setLineWidth(0.5)
    doc.line(6, yy + 2, pw - 6, yy + 2)
    doc.setFontSize(7); doc.setTextColor(100, 100, 100)
    doc.text(`${school.address || school.city}, ${school.country} — Tél. ${school.phone || '—'}`, 6, yy + 7)
    doc.text('Généré par ASSOUNGA', pw - 6, yy + 7, { align: 'right' })
    doc.save(`recu_${p.reference}.pdf`)
  }

  const remove = async (p: Payment) => {
    if (!confirm(`Supprimer le paiement ${p.reference} ?`)) return
    const { error: delError } = await supabase.from('payments').delete().eq('id', p.id)
    if (delError) { setError(delError.message); return }
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d’abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="page-kicker">Gestion financière</p>
          <h1 className="page-heading mt-0.5">Paiements</h1>
          <p className="text-slate-500 text-sm mt-1">Total encaissé : <span className="font-semibold text-success-600">{formatXAF(total)}</span> · {pending} en attente</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {payments.length > 0 && <button onClick={() => exportToExcel('paiements', 'Paiements', filtered.map(p => ({ Référence: p.reference, Payeur: p.payer_name, 'Type de frais': p.fee_type, Méthode: p.payment_method, Montant: p.amount, Statut: p.status, Date: formatDate(p.paid_at) })))} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Excel</button>}
          <button onClick={() => { setForm({ reference: genRef(), student_id: '', payer_name: '', amount: '', fee_type: 'Scolarité', payment_method: 'Espèces', status: 'paid' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau paiement</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-success-50 text-success-600 flex items-center justify-center"><Wallet className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Total encaissé</p><p className="font-display text-lg font-bold text-slate-900 truncate">{formatXAF(total)}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-warning-50 text-warning-600 flex items-center justify-center"><Wallet className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">En attente</p><p className="font-display text-lg font-bold text-slate-900 truncate">{pending}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Wallet className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Transactions</p><p className="font-display text-lg font-bold text-slate-900 truncate">{payments.length}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center"><Wallet className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Moyenne / paiement</p><p className="font-display text-lg font-bold text-slate-900 truncate">{payments.length > 0 ? formatXAF(Math.round(total / payments.length)) : '—'}</p></div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher par payeur, référence…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Toutes les transactions</h3>
            <span className="badge bg-slate-100 text-slate-600">{filtered.length} résultat(s)</span>
          </div>
          <div className="table-shell">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Référence</th>
                    <th className="text-left px-4 py-3 font-semibold">Payeur</th>
                    <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Type</th>
                    <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Méthode</th>
                    <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Date</th>
                    <th className="text-right px-4 py-3 font-semibold">Montant</th>
                    <th className="text-right px-4 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} className="text-center text-slate-400 py-10">Aucun paiement.</td></tr>
                  ) : filtered.map(p => (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 font-mono text-xs text-brand-700">{p.reference}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium">{p.payer_name}</td>
                      <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{p.fee_type}</td>
                      <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{p.payment_method}</td>
                      <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{formatDate(p.paid_at)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-success-600">{formatXAF(p.amount)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button onClick={() => printReceipt(p)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Reçu"><Printer className="w-4 h-4" /></button>
                          <button onClick={() => remove(p)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Par méthode</h3>
          {byMethod.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">Aucune donnée.</p>
          ) : (
            <div className="space-y-3">
              {byMethod.map(m => (
                <div key={m.method}>
                  <div className="flex items-center justify-between mb-1"><span className="text-sm font-medium text-slate-800">{m.method}</span><span className="text-sm font-semibold text-success-600">{formatXAF(m.total)}</span></div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-brand-500 rounded-full" style={{ width: `${total > 0 ? (m.total / total * 100) : 0}%` }} /></div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{m.count} transaction(s)</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Nouveau paiement</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-xl px-3 py-2 sm:col-span-2">{error}</div>}
              <div><label className="label">Référence</label><input className="input" value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} /></div>
              <div><label className="label">Élève (facultatif)</label>
                <select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value, payer_name: students.find(s => s.id === e.target.value)?.guardian_name || form.payer_name })}>
                  <option value="">— Aucun —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div className="sm:col-span-2"><label className="label">Payeur *</label><input className="input" required value={form.payer_name} onChange={e => setForm({ ...form, payer_name: e.target.value })} placeholder="Nom du payeur" /></div>
              <div><label className="label">Montant (FCFA) *</label><input type="number" className="input" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="50000" /></div>
              <div><label className="label">Type de frais</label><input className="input" value={form.fee_type} onChange={e => setForm({ ...form, fee_type: e.target.value })} /></div>
              <div><label className="label">Méthode</label><select className="input" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as any })}>{methods.map(m => <option key={m}>{m}</option>)}</select></div>
              <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />} Encaisser</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
