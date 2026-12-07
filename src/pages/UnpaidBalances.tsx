import { useEffect, useState } from 'react'
import { Search, Bell, Loader2, AlertTriangle, CheckCircle2, Phone, CalendarDays } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, formatXAF, initials } from '../lib/format'

type Unpaid = {
  id: string; student_id: string; amount_due: number; due_date: string | null;
  reminder_count: number; last_reminder_date: string | null; status: string; remarks: string | null
}

const STATUS_LABELS: Record<string, string> = { open: 'Ouvert', reminded: 'Relancé', resolved: 'Résolu', escalated: 'Escaladé' }
const STATUS_TONES: Record<string, string> = { open: 'bg-warning-100 text-warning-700', reminded: 'bg-info-100 text-info-700', resolved: 'bg-success-100 text-success-700', escalated: 'bg-danger-100 text-danger-700' }

export default function UnpaidBalances() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [unpaids, setUnpaids] = useState<Unpaid[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [uRes, stRes] = await Promise.all([
      supabase.from('unpaid_balances').select('*').eq('school_id', s.id).order('due_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setUnpaids(uRes.data as Unpaid[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }
  const studentClass = (id: string) => { const s = students.find(x => x.id === id); return s?.class_name ?? '' }

  const filtered = unpaids.filter(u => {
    const matchQ = studentName(u.student_id).toLowerCase().includes(q.toLowerCase())
    const matchStatus = !filterStatus || u.status === filterStatus
    return matchQ && matchStatus
  })

  const sendReminder = async (u: Unpaid) => {
    await supabase.from('unpaid_balances').update({ reminder_count: u.reminder_count + 1, last_reminder_date: new Date().toISOString().slice(0, 10), status: 'reminded', updated_at: new Date().toISOString() }).eq('id', u.id)
    load()
  }

  const resolve = async (u: Unpaid) => {
    await supabase.from('unpaid_balances').update({ status: 'resolved', updated_at: new Date().toISOString() }).eq('id', u.id)
    load()
  }

  const escalate = async (u: Unpaid) => {
    await supabase.from('unpaid_balances').update({ status: 'escalated', updated_at: new Date().toISOString() }).eq('id', u.id)
    load()
  }

  const totalDue = unpaids.filter(u => u.status !== 'resolved').reduce((sum, u) => sum + Number(u.amount_due), 0)

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div><h1 className="font-display text-2xl font-bold text-slate-900">Impayés & Recouvrement</h1><p className="text-slate-500 text-sm">Restant à recouvrer : <span className="font-bold text-danger-600">{formatXAF(totalDue)}</span> · {school.name}</p></div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4"><p className="text-xs text-slate-400">Ouverts</p><p className="font-display font-bold text-xl text-warning-600">{unpaids.filter(u => u.status === 'open').length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Relancés</p><p className="font-display font-bold text-xl text-info-600">{unpaids.filter(u => u.status === 'reminded').length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Escaladés</p><p className="font-display font-bold text-xl text-danger-600">{unpaids.filter(u => u.status === 'escalated').length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Résolus</p><p className="font-display font-bold text-xl text-success-600">{unpaids.filter(u => u.status === 'resolved').length}</p></div>
      </div>

      <div className="flex flex-wrap gap-3"><div className="relative max-w-md flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher un élève…" value={q} onChange={e => setQ(e.target.value)} /></div><select className="input max-w-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}><option value="">Tous statuts</option>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><CheckCircle2 className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q || filterStatus ? 'Aucun résultat' : 'Aucun impayé enregistré'}</p></div>
      ) : (
        <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">Élève</th><th className="text-left px-4 py-3 font-semibold">Montant dû</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Échéance</th><th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Relances</th><th className="text-left px-4 py-3 font-semibold">Statut</th><th className="px-4 py-3"></th></tr></thead><tbody>
          {filtered.map(u => { const st = students.find(s => s.id === u.student_id); return (
            <tr key={u.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3"><div className="flex items-center gap-2.5">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<div><p className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p><p className="text-xs text-slate-400">{studentClass(u.student_id)}</p></div></div></td>
            <td className="px-4 py-3 font-semibold text-danger-600">{formatXAF(Number(u.amount_due))}</td>
            <td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{u.due_date ? <span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatDate(u.due_date)}</span> : '—'}</td>
            <td className="px-4 py-3 hidden md:table-cell"><span className="text-slate-600">{u.reminder_count}</span>{u.last_reminder_date && <span className="text-xs text-slate-400 block">{formatDate(u.last_reminder_date)}</span>}</td>
            <td className="px-4 py-3"><span className={`badge ${STATUS_TONES[u.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[u.status] ?? u.status}</span></td>
            <td className="px-4 py-3 text-right"><div className="inline-flex gap-1">{u.status !== 'resolved' && u.status !== 'escalated' && <><button onClick={() => sendReminder(u)} className="text-xs text-info-600 hover:text-info-700 font-medium px-1.5 flex items-center gap-1"><Bell className="w-3 h-3" />Relancer</button><button onClick={() => escalate(u)} className="text-xs text-danger-600 hover:text-danger-700 font-medium px-1.5">Escalader</button></>}{u.status !== 'resolved' && <button onClick={() => resolve(u)} className="text-xs text-success-600 hover:text-success-700 font-medium px-1.5">Résoudre</button>}</div></td></tr>
          )})}
        </tbody></table></div></div>
      )}
    </div>
  )
}
