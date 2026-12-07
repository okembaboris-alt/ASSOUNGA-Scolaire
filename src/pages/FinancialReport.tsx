import { useEffect, useState, useMemo } from 'react'
import { BarChart3, TrendingUp, TrendingDown, Wallet, Receipt, Loader2, FileSpreadsheet, ArrowUpRight, ArrowDownRight, DollarSign } from 'lucide-react'
import { supabase, School, Payment, Expense } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate } from '../lib/format'
import { exportToExcel } from '../lib/exports'

type Period = 'month' | 'quarter' | 'year'

const MONTHS = ['Sep', 'Oct', 'Nov', 'Déc', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû']

export default function FinancialReport() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<Period>('year')

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      const [pay, exp] = await Promise.all([
        supabase.from('payments').select('*').eq('school_id', s.id).order('paid_at', { ascending: false }),
        supabase.from('expenses').select('*').eq('school_id', s.id).order('expense_date', { ascending: false }),
      ])
      setPayments(pay.data as Payment[])
      setExpenses(exp.data as Expense[])
      setLoading(false)
    })()
  }, [user])

  const now = new Date()
  const periodStart = useMemo(() => {
    const d = new Date(now.getFullYear(), now.getMonth(), 1)
    if (period === 'quarter') d.setMonth(d.getMonth() - 2)
    if (period === 'year') d.setMonth(0)
    return d
  }, [period])

  const inPeriod = (d: string | null) => d ? new Date(d) >= periodStart : false

  const paidPayments = payments.filter(p => p.status === 'paid')
  const periodPayments = paidPayments.filter(p => inPeriod(p.paid_at))
  const periodExpenses = expenses.filter(e => inPeriod(e.expense_date))

  const totalRevenue = periodPayments.reduce((s, p) => s + p.amount, 0)
  const totalExpenses = periodExpenses.reduce((s, e) => s + e.amount, 0)
  const netResult = totalRevenue - totalExpenses
  const margin = totalRevenue > 0 ? Math.round((netResult / totalRevenue) * 100) : 0

  const monthlyData = useMemo(() => {
    const months: { label: string; revenue: number; expenses: number }[] = []
    const startMonth = period === 'year' ? 8 : period === 'quarter' ? Math.max(0, now.getMonth() - 2) : now.getMonth()
    const count = period === 'year' ? 12 : period === 'quarter' ? 3 : 1
    for (let i = 0; i < count; i++) {
      const m = (startMonth + i) % 12
      const year = now.getFullYear() + (startMonth + i >= 12 ? 1 : 0)
      const rev = paidPayments.filter(p => {
        if (!p.paid_at) return false
        const d = new Date(p.paid_at)
        return d.getMonth() === m && d.getFullYear() === year
      }).reduce((s, p) => s + p.amount, 0)
      const exp = expenses.filter(e => {
        const d = new Date(e.expense_date)
        return d.getMonth() === m && d.getFullYear() === year
      }).reduce((s, e) => s + e.amount, 0)
      months.push({ label: MONTHS[m], revenue: rev, expenses: exp })
    }
    return months
  }, [payments, expenses, period])

  const feeTypes = useMemo(() => {
    const map: Record<string, number> = {}
    periodPayments.forEach(p => { map[p.fee_type] = (map[p.fee_type] || 0) + p.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [periodPayments])

  const expenseCats = useMemo(() => {
    const map: Record<string, number> = {}
    periodExpenses.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [periodExpenses])

  const paymentMethods = useMemo(() => {
    const map: Record<string, number> = {}
    periodPayments.forEach(p => { map[p.payment_method] = (map[p.payment_method] || 0) + p.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [periodPayments])

  const maxBar = Math.max(...monthlyData.flatMap(d => [d.revenue, d.expenses]), 1)

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const donutSegments = feeTypes.length > 0
    ? feeTypes.reduce<{ label: string; value: number; pct: number; offset: number }[]>((acc, [label, value]) => {
        const pct = totalRevenue > 0 ? (value / totalRevenue) * 100 : 0
        const offset = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].pct : 0
        acc.push({ label, value, pct, offset })
        return acc
      }, [])
    : []

  const donutColors = ['#0B5ED7', '#D62828', '#059669', '#F59E0B', '#7C3AED', '#0EA5E9', '#EC4899', '#84CC16']

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="page-kicker">Gestion financière</p>
          <h1 className="page-heading mt-0.5">Rapport financier</h1>
          <p className="text-slate-500 text-sm mt-1">{school.name} · {period === 'month' ? 'Mois en cours' : period === 'quarter' ? 'Trimestre en cours' : 'Année scolaire'}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 rounded-lg p-1">
            {(['month', 'quarter', 'year'] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${period === p ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>
                {p === 'month' ? 'Mois' : p === 'quarter' ? 'Trimestre' : 'Année'}
              </button>
            ))}
          </div>
          <button onClick={() => exportToExcel('rapport_financier', 'Rapport financier', [
            ...periodPayments.map(p => ({ Type: 'Recette', Date: formatDate(p.paid_at), Catégorie: p.fee_type, Description: p.payer_name, Méthode: p.payment_method, Montant: p.amount })),
            ...periodExpenses.map(e => ({ Type: 'Dépense', Date: formatDate(e.expense_date), Catégorie: e.category, Description: e.description, Méthode: e.payment_method, Montant: -e.amount })),
          ])} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Excel</button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-success-50 text-success-600 flex items-center justify-center"><TrendingUp className="w-5 h-5" /></div>
            <span className="badge bg-success-100 text-success-700 text-[10px]"><ArrowUpRight className="w-3 h-3" /> Recettes</span>
          </div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total encaissé</p>
          <p className="font-display text-xl font-bold text-slate-900">{formatXAF(totalRevenue)}</p>
          <p className="text-xs text-slate-400 mt-1">{periodPayments.length} transaction(s)</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-danger-50 text-danger-600 flex items-center justify-center"><TrendingDown className="w-5 h-5" /></div>
            <span className="badge bg-danger-100 text-danger-700 text-[10px]"><ArrowDownRight className="w-3 h-3" /> Dépenses</span>
          </div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total dépensé</p>
          <p className="font-display text-xl font-bold text-slate-900">{formatXAF(totalExpenses)}</p>
          <p className="text-xs text-slate-400 mt-1">{periodExpenses.length} dépense(s)</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><DollarSign className="w-5 h-5" /></div>
            <span className={`badge text-[10px] ${netResult >= 0 ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'}`}>{netResult >= 0 ? 'Bénéfice' : 'Déficit'}</span>
          </div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Résultat net</p>
          <p className={`font-display text-xl font-bold ${netResult >= 0 ? 'text-success-600' : 'text-danger-600'}`}>{formatXAF(netResult)}</p>
          <p className="text-xs text-slate-400 mt-1">{margin >= 0 ? `${margin}% de marge` : 'Marge négative'}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-warning-50 text-warning-600 flex items-center justify-center"><BarChart3 className="w-5 h-5" /></div>
            <span className="badge bg-warning-100 text-warning-700 text-[10px]">{margin}%</span>
          </div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Taux de marge</p>
          <p className="font-display text-xl font-bold text-slate-900">{margin}%</p>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden mt-2">
            <div className={`h-full rounded-full ${margin >= 50 ? 'bg-success-500' : margin >= 20 ? 'bg-warning-500' : 'bg-danger-500'}`} style={{ width: `${Math.max(0, Math.min(100, margin))}%` }} />
          </div>
        </div>
      </div>

      {/* Bar chart: Revenue vs Expenses per month */}
      <div className="card p-5">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="section-title">Recettes vs Dépenses</h3>
            <p className="text-xs text-slate-400">Évolution mensuelle comparée</p>
          </div>
          <div className="flex gap-3 text-xs">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-success-500" /> Recettes</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-danger-500" /> Dépenses</span>
          </div>
        </div>
        {monthlyData.every(d => d.revenue === 0 && d.expenses === 0) ? (
          <p className="text-sm text-slate-400 text-center py-12">Aucune donnée financière pour cette période.</p>
        ) : (
          <div className="flex items-end gap-2 sm:gap-4 h-56 border-b border-slate-100 px-2 pt-4">
            {monthlyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full flex justify-center gap-1 items-end h-full">
                  <div className="w-1/2 max-w-5 rounded-t-md bg-success-500/80 hover:bg-success-600 transition-all duration-300 cursor-default relative group" style={{ height: `${maxBar > 0 ? (d.revenue / maxBar) * 100 : 0}%`, minHeight: d.revenue > 0 ? '4px' : '0' }}>
                    {d.revenue > 0 && <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-success-700 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">{formatXAF(d.revenue)}</span>}
                  </div>
                  <div className="w-1/2 max-w-5 rounded-t-md bg-danger-500/80 hover:bg-danger-600 transition-all duration-300 cursor-default relative group" style={{ height: `${maxBar > 0 ? (d.expenses / maxBar) * 100 : 0}%`, minHeight: d.expenses > 0 ? '4px' : '0' }}>
                    {d.expenses > 0 && <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-danger-700 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">{formatXAF(d.expenses)}</span>}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400">{d.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Donut: Revenue by fee type */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Recettes par type de frais</h3>
          {donutSegments.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-12">Aucune recette pour cette période.</p>
          ) : (
            <div className="flex items-center gap-6">
              <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0">
                {donutSegments.map((seg, i) => {
                  const r = 42
                  const circumference = 2 * Math.PI * r
                  const dash = (seg.pct / 100) * circumference
                  const offset = (seg.offset / 100) * circumference
                  return (
                    <circle key={i} cx="60" cy="60" r={r} fill="none" stroke={donutColors[i % donutColors.length]} strokeWidth="14"
                      strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-offset}
                      transform="rotate(-90 60 60)" />
                  )
                })}
                <text x="60" y="58" textAnchor="middle" className="fill-slate-900 font-bold" style={{ fontSize: '11px' }}>{margin}%</text>
                <text x="60" y="70" textAnchor="middle" className="fill-slate-400" style={{ fontSize: '7px' }}>marge</text>
              </svg>
              <div className="flex-1 space-y-2 min-w-0">
                {donutSegments.map((seg, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded shrink-0" style={{ backgroundColor: donutColors[i % donutColors.length] }} />
                    <span className="text-sm text-slate-700 truncate flex-1">{seg.label}</span>
                    <span className="text-sm font-semibold text-slate-900">{formatXAF(seg.value)}</span>
                    <span className="text-xs text-slate-400 w-10 text-right">{Math.round(seg.pct)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Horizontal bars: Expenses by category */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Dépenses par catégorie</h3>
          {expenseCats.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-12">Aucune dépense pour cette période.</p>
          ) : (
            <div className="space-y-3">
              {expenseCats.map(([cat, val], i) => {
                const pct = totalExpenses > 0 ? (val / totalExpenses) * 100 : 0
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">{cat}</span>
                      <span className="text-sm font-semibold text-slate-900">{formatXAF(val)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: donutColors[i % donutColors.length] }} />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">{Math.round(pct)}% du total</p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Payment methods breakdown */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Encaissements par méthode</h3>
          {paymentMethods.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Aucune donnée.</p>
          ) : (
            <div className="space-y-3">
              {paymentMethods.map(([method, val], i) => {
                const pct = totalRevenue > 0 ? (val / totalRevenue) * 100 : 0
                return (
                  <div key={method} className="flex items-center gap-3">
                    <span className="text-sm text-slate-600 w-28 shrink-0">{method}</span>
                    <div className="flex-1 h-7 bg-slate-50 rounded-lg overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-lg flex items-center justify-end pr-2 transition-all duration-500" style={{ width: `${Math.max(pct, 15)}%` }}>
                        <span className="text-xs text-white font-medium">{formatXAF(val)}</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 w-10 text-right">{Math.round(pct)}%</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Cash flow summary */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Synthèse financière</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-success-50">
              <div className="flex items-center gap-2"><Wallet className="w-4 h-4 text-success-600" /><span className="text-sm font-medium text-slate-700">Recettes</span></div>
              <span className="font-display font-bold text-success-600">{formatXAF(totalRevenue)}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-danger-50">
              <div className="flex items-center gap-2"><Receipt className="w-4 h-4 text-danger-600" /><span className="text-sm font-medium text-slate-700">Dépenses</span></div>
              <span className="font-display font-bold text-danger-600">{formatXAF(totalExpenses)}</span>
            </div>
            <div className={`flex items-center justify-between p-3 rounded-lg ${netResult >= 0 ? 'bg-brand-50' : 'bg-danger-50'}`}>
              <div className="flex items-center gap-2"><DollarSign className={`w-4 h-4 ${netResult >= 0 ? 'text-brand-600' : 'text-danger-600'}`} /><span className="text-sm font-medium text-slate-700">Résultat net</span></div>
              <span className={`font-display font-bold ${netResult >= 0 ? 'text-brand-600' : 'text-danger-600'}`}>{formatXAF(netResult)}</span>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Solde de trésorerie</span>
                <span className={`font-display text-lg font-bold ${netResult >= 0 ? 'text-success-600' : 'text-danger-600'}`}>{formatXAF(netResult)}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-100 overflow-hidden flex">
                <div className="h-full bg-success-500" style={{ width: `${totalRevenue + totalExpenses > 0 ? (totalRevenue / (totalRevenue + totalExpenses)) * 100 : 50}%` }} />
                <div className="h-full bg-danger-500" style={{ width: `${totalRevenue + totalExpenses > 0 ? (totalExpenses / (totalRevenue + totalExpenses)) * 100 : 50}%` }} />
              </div>
              <div className="flex justify-between mt-1 text-[10px] text-slate-400">
                <span>Recettes {totalRevenue + totalExpenses > 0 ? Math.round((totalRevenue / (totalRevenue + totalExpenses)) * 100) : 0}%</span>
                <span>Dépenses {totalRevenue + totalExpenses > 0 ? Math.round((totalExpenses / (totalRevenue + totalExpenses)) * 100) : 0}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent transactions table */}
      <div className="card p-5">
        <h3 className="section-title mb-4">Transactions récentes</h3>
        {periodPayments.length === 0 && periodExpenses.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">Aucune transaction pour cette période.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-slate-400 text-xs uppercase tracking-wide">
                <tr className="border-b border-slate-100">
                  <th className="text-left py-2.5 px-3 font-semibold">Date</th>
                  <th className="text-left py-2.5 px-3 font-semibold">Type</th>
                  <th className="text-left py-2.5 px-3 font-semibold">Catégorie</th>
                  <th className="text-left py-2.5 px-3 font-semibold hidden sm:table-cell">Description</th>
                  <th className="text-right py-2.5 px-3 font-semibold">Montant</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ...periodPayments.slice(0, 8).map(p => ({ date: p.paid_at, type: 'Recette', cat: p.fee_type, desc: p.payer_name, amount: p.amount, tone: 'text-success-600' })),
                  ...periodExpenses.slice(0, 8).map(e => ({ date: e.expense_date, type: 'Dépense', cat: e.category, desc: e.description || e.recipient, amount: -e.amount, tone: 'text-danger-600' })),
                ].sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime()).slice(0, 12).map((t, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="py-3 px-3 text-slate-500">{formatDate(t.date)}</td>
                    <td className="py-3 px-3"><span className={`badge ${t.type === 'Recette' ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'}`}>{t.type}</span></td>
                    <td className="py-3 px-3 text-slate-600">{t.cat}</td>
                    <td className="py-3 px-3 text-slate-500 hidden sm:table-cell">{t.desc || '—'}</td>
                    <td className={`py-3 px-3 text-right font-semibold ${t.tone}`}>{t.amount >= 0 ? '+' : ''}{formatXAF(Math.abs(t.amount))}</td>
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
