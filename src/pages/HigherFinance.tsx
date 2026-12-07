import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'
import { Wallet, Plus, X } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type FeeHigher = {
  id: string; student_id: string; fee_type: string; amount: number; amount_paid: number; due_date: string | null
}
type PaymentHigher = { id: string; student_id: string; receipt_number: string; amount: number; payment_method: string; payment_date: string }

const FEE_TYPES: Record<string, string> = {
  enrollment: 'Inscription', tuition: 'Scolarité', re_enrollment: 'Réinscription',
  lab: 'Laboratoire', library: 'Bibliothèque', internship: 'Stage', exam: 'Examen', other: 'Autre',
}

export default function HigherFinance() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [fees, setFees] = useState<FeeHigher[]>([])
  const [payments, setPayments] = useState<PaymentHigher[]>([])
  const [loading, setLoading] = useState(true)
  const [showFee, setShowFee] = useState(false)
  const [showPay, setShowPay] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [sRes, fRes, pRes] = await Promise.all([
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('fees_higher').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('payments_higher').select('*').eq('school_id', school.id).order('payment_date', { ascending: false }).limit(50),
    ])
    setStudents(sRes.data ?? [])
    setFees(fRes.data ?? [])
    setPayments(pRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const saveFee = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const { error: e } = await supabase.from('fees_higher').insert({
      school_id: schoolId,
      student_id: form.student_id,
      fee_type: form.fee_type ?? 'tuition',
      amount: parseInt(form.amount) || 0,
      amount_paid: 0,
    })
    if (e) setError(e.message); else { setShowFee(false); load() }
    setSaving(false)
  }

  const savePayment = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const payAmount = parseInt(form.amount) || 0
    if (form.fee_id) {
      const fee = fees.find(f => f.id === form.fee_id)
      if (fee) {
        const remaining = fee.amount - fee.amount_paid
        if (payAmount > remaining) {
          setError(`Le montant dépasse le restant à payer (${remaining.toLocaleString('fr-FR')} FCFA)`)
          setSaving(false); return
        }
      }
    }
    const receipt = `REC-${Date.now().toString().slice(-6)}`
    const { error: e } = await supabase.from('payments_higher').insert({
      school_id: schoolId,
      student_id: form.student_id,
      fee_id: form.fee_id || null,
      receipt_number: receipt,
      amount: payAmount,
      payment_method: form.payment_method ?? 'Espèces',
    })
    if (e) { setError(e.message); setSaving(false); return }
    if (form.fee_id) {
      const fee = fees.find(f => f.id === form.fee_id)
      if (fee) {
        await supabase.from('fees_higher').update({ amount_paid: Math.min(fee.amount_paid + payAmount, fee.amount) }).eq('id', form.fee_id)
      }
    }
    setShowPay(false); load()
    setSaving(false)
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  const totalCollected = payments.reduce((s, p) => s + p.amount, 0)
  const totalUnpaid = fees.reduce((s, f) => s + (f.amount - f.amount_paid), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Frais académiques</h1>
          <p className="text-sm text-slate-500 mt-1">Gestion des frais et paiements</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setError(''); setForm({ student_id: '', fee_type: 'tuition', amount: '' }); setShowFee(true) }} className="btn-ghost"><Plus className="w-4 h-4" /> Frais</button>
          <button onClick={() => { setError(''); setForm({ student_id: '', fee_id: '', amount: '', payment_method: 'Espèces' }); setShowPay(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Paiement</button>
        </div>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      <div className="grid grid-cols-2 gap-4">
        <div className="stat-card"><div className="w-10 h-10 rounded-lg bg-success-50 text-success-600 flex items-center justify-center mb-3"><Wallet className="w-5 h-5" /></div><p className="text-2xl font-display font-bold text-slate-900">{formatXAF(totalCollected)}</p><p className="text-xs text-slate-500">Encaissés</p></div>
        <div className="stat-card"><div className="w-10 h-10 rounded-lg bg-danger-50 text-danger-600 flex items-center justify-center mb-3"><Wallet className="w-5 h-5" /></div><p className="text-2xl font-display font-bold text-slate-900">{formatXAF(totalUnpaid)}</p><p className="text-xs text-slate-500">Impayés</p></div>
      </div>

      <div className="card p-5">
        <h3 className="section-title mb-4">Frais par étudiant</h3>
        {fees.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">Aucun frais enregistré</p>
        ) : (
          <div className="table-shell overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr>
                <th className="text-left px-4 py-3">Étudiant</th>
                <th className="text-left px-4 py-3 hidden sm:table-cell">Type</th>
                <th className="text-left px-4 py-3">Montant</th>
                <th className="text-left px-4 py-3">Payé</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Reste</th>
              </tr></thead>
              <tbody>
                {fees.map(f => {
                  const s = students.find(st => st.id === f.student_id)
                  return (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-medium text-slate-800">{s ? `${s.first_name} ${s.last_name}` : '—'}</td>
                      <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{FEE_TYPES[f.fee_type] ?? f.fee_type}</td>
                      <td className="px-4 py-3 text-slate-700">{formatXAF(f.amount)}</td>
                      <td className="px-4 py-3 text-success-600">{formatXAF(f.amount_paid)}</td>
                      <td className="px-4 py-3 text-danger-600 hidden md:table-cell">{formatXAF(f.amount - f.amount_paid)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card p-5">
        <h3 className="section-title mb-4">Derniers paiements</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">Aucun paiement enregistré</p>
        ) : (
          <div className="table-shell overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr>
                <th className="text-left px-4 py-3">Reçu</th>
                <th className="text-left px-4 py-3">Étudiant</th>
                <th className="text-left px-4 py-3">Montant</th>
                <th className="text-left px-4 py-3 hidden sm:table-cell">Mode</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Date</th>
              </tr></thead>
              <tbody>
                {payments.map(p => {
                  const s = students.find(st => st.id === p.student_id)
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.receipt_number}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{s ? `${s.first_name} ${s.last_name}` : '—'}</td>
                      <td className="px-4 py-3 font-bold text-success-600">{formatXAF(p.amount)}</td>
                      <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{p.payment_method}</td>
                      <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{p.payment_date}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showFee && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowFee(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouveau frais</h3><button onClick={() => setShowFee(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Type de frais</label><select className="input" value={form.fee_type} onChange={e => setForm({ ...form, fee_type: e.target.value })}>{Object.entries(FEE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label className="label">Montant (FCFA)</label><input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
              <button onClick={saveFee} disabled={saving || !form.student_id || !form.amount} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}

      {showPay && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowPay(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouveau paiement</h3><button onClick={() => setShowPay(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Frais concerné</label><select className="input" value={form.fee_id} onChange={e => setForm({ ...form, fee_id: e.target.value })}><option value="">—</option>{fees.filter(f => f.student_id === form.student_id).map(f => <option key={f.id} value={f.id}>{FEE_TYPES[f.fee_type]} — {formatXAF(f.amount - f.amount_paid)} restant</option>)}</select></div>
              <div><label className="label">Montant (FCFA)</label><input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
              <div><label className="label">Mode de paiement</label><select className="input" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })}><option>Espèces</option><option>Mobile Money</option><option>Banque</option><option>Carte</option><option>Chèque</option><option>Autre</option></select></div>
              <button onClick={savePayment} disabled={saving || !form.student_id || !form.amount} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
