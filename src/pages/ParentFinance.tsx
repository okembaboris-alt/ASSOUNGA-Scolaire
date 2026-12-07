import { useState, useEffect } from 'react'
import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatXAF, formatDate } from '../lib/format'
import { Download, AlertTriangle, CheckCircle2, Receipt } from 'lucide-react'

export default function ParentFinance() {
  const { school } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, CURRENT_YEAR } = useParentData()
  const [feeTypes, setFeeTypes] = useState<any[]>([])

  const child = kids.find(k => k.id === selectedChildId)
  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  const payments = childData?.payments ?? []
  const paidPayments = payments.filter(p => p.status === 'paid')
  const totalPaid = paidPayments.reduce((s, p) => s + p.amount, 0)

  useEffect(() => {
    if (!school) return
    ;(async () => {
      const { data } = await supabase.from('fee_types').select('*').eq('school_id', school.id)
      setFeeTypes(data ?? [])
    })()
  }, [school])

  const totalFees = feeTypes.reduce((s, f) => s + (f.amount ?? 0), 0)
  const remaining = Math.max(totalFees - totalPaid, 0)
  const paidPercent = totalFees > 0 ? Math.round((totalPaid / totalFees) * 100) : 0

  return (
    <div className="space-y-5">
      {/* Child selector */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button key={k.id} onClick={() => setSelectedChildId(k.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-300'}`}>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">Frais scolaires</h1>
        <p className="text-sm text-slate-500">{child.first_name} {child.last_name} — {CURRENT_YEAR}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center"><Receipt className="w-4 h-4" /></div>
            <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Frais totaux</p>
          </div>
          <p className="text-xl font-bold text-slate-900">{formatXAF(totalFees)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div>
            <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Déjà payé</p>
          </div>
          <p className="text-xl font-bold text-emerald-600">{formatXAF(totalPaid)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"><AlertTriangle className="w-4 h-4" /></div>
            <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Reste à payer</p>
          </div>
          <p className="text-xl font-bold text-amber-600">{formatXAF(remaining)}</p>
        </div>
      </div>

      {/* Progress bar */}
      {totalFees > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-slate-700">Progression des paiements</p>
            <p className="text-sm font-bold text-brand-600">{paidPercent}%</p>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-brand-500 to-emerald-500 rounded-full transition-all duration-500" style={{ width: `${paidPercent}%` }} />
          </div>
        </div>
      )}

      {/* Fee breakdown */}
      {feeTypes.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-900 text-sm">Détail des frais</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {feeTypes.map(f => {
              const paidForThis = paidPayments.filter(p => p.fee_type === f.name).reduce((s, p) => s + p.amount, 0)
              const bal = (f.amount ?? 0) - paidForThis
              const isPaid = bal <= 0
              const isPartial = paidForThis > 0 && bal > 0
              return (
                <div key={f.id} className="flex items-center gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800">{f.name}</p>
                    <p className="text-xs text-slate-400">{formatXAF(f.amount ?? 0)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {isPaid ? (
                      <span className="badge bg-emerald-100 text-emerald-700">Payé</span>
                    ) : isPartial ? (
                      <span className="badge bg-amber-100 text-amber-700">Partiel: {formatXAF(bal)}</span>
                    ) : (
                      <span className="badge bg-red-100 text-red-700">Impayé: {formatXAF(bal)}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Payment history */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-sm">Historique des paiements</h2>
        </div>
        {paidPayments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Aucun paiement enregistré pour le moment.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="text-left px-4 py-2.5 font-semibold">Date</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Reçu</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Montant</th>
                  <th className="text-left px-4 py-2.5 font-semibold hidden sm:table-cell">Type</th>
                  <th className="text-left px-4 py-2.5 font-semibold hidden sm:table-cell">Mode</th>
                  <th className="text-center px-4 py-2.5 font-semibold">Reçu PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {paidPayments.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-600">{p.paid_at ? formatDate(p.paid_at) : '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{p.reference || '—'}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{formatXAF(p.amount)}</td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{p.fee_type}</td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{p.payment_method}</td>
                    <td className="px-4 py-3 text-center">
                      <button className="text-brand-600 hover:text-brand-700 inline-flex items-center gap-1 text-xs font-medium">
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
