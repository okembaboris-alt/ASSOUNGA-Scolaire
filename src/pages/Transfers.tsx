import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, ArrowLeftRight, Loader2, CalendarDays, FileText, CheckCircle2, Clock, XCircle, ArrowRight, ArrowLeftRight as ArrowLeft } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Transfer = {
  id: string; student_id: string; transfer_type: string; transfer_date: string;
  origin_school: string | null; destination_school: string | null; reason: string | null;
  status: string; academic_year: string; reference_number: string | null;
  document_received: boolean; remarks: string | null
}

const empty = {
  student_id: '', transfer_type: 'outgoing', transfer_date: new Date().toISOString().slice(0, 10),
  origin_school: '', destination_school: '', reason: '', status: 'pending',
  academic_year: '2026-2027', reference_number: '', document_received: false, remarks: ''
}

const TYPE_LABELS: Record<string, string> = { incoming: 'Entrée', outgoing: 'Sortie' }
const TYPE_TONES: Record<string, string> = { incoming: 'bg-success-100 text-success-700', outgoing: 'bg-warning-100 text-warning-700' }
const STATUS_LABELS: Record<string, string> = { pending: 'En attente', approved: 'Approuvé', rejected: 'Rejeté', completed: 'Terminé' }
const STATUS_TONES: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700', approved: 'bg-info-100 text-info-700',
  rejected: 'bg-danger-100 text-danger-700', completed: 'bg-success-100 text-success-700'
}

export default function Transfers() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Transfer | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [tRes, stRes] = await Promise.all([
      supabase.from('transfers').select('*').eq('school_id', s.id).order('transfer_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setTransfers(tRes.data as Transfer[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }

  const filtered = transfers.filter(t => {
    const name = studentName(t.student_id).toLowerCase()
    const matchQ = `${name} ${t.origin_school} ${t.destination_school} ${t.reason}`.toLowerCase().includes(q.toLowerCase())
    const matchType = !filterType || t.transfer_type === filterType
    const matchStatus = !filterStatus || t.status === filterStatus
    return matchQ && matchType && matchStatus
  })

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (t: Transfer) => {
    setEditing(t)
    setForm({
      student_id: t.student_id, transfer_type: t.transfer_type, transfer_date: t.transfer_date,
      origin_school: t.origin_school ?? '', destination_school: t.destination_school ?? '',
      reason: t.reason ?? '', status: t.status, academic_year: t.academic_year,
      reference_number: t.reference_number ?? '', document_received: t.document_received, remarks: t.remarks ?? ''
    })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !form.student_id) return
    setSaving(true); setError('')
    const payload = {
      ...form, school_id: school.id,
      origin_school: form.origin_school || null, destination_school: form.destination_school || null,
      reason: form.reason || null, reference_number: form.reference_number || null, remarks: form.remarks || null
    }
    if (editing) {
      const { error: er } = await supabase.from('transfers').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('transfers').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (t: Transfer) => {
    if (!confirm('Supprimer ce transfert ?')) return
    await supabase.from('transfers').delete().eq('id', t.id)
    load()
  }

  const updateStatus = async (t: Transfer, status: string) => {
    await supabase.from('transfers').update({ status, updated_at: new Date().toISOString() }).eq('id', t.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const incoming = transfers.filter(t => t.transfer_type === 'incoming').length
  const outgoing = transfers.filter(t => t.transfer_type === 'outgoing').length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Transferts</h1>
          <p className="text-slate-500 text-sm">{incoming} entrée(s) · {outgoing} sortie(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau transfert</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4"><p className="text-xs text-slate-400">Entrées</p><p className="font-display font-bold text-xl text-success-600">{incoming}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Sorties</p><p className="font-display font-bold text-xl text-warning-600">{outgoing}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">En attente</p><p className="font-display font-bold text-xl text-slate-600">{transfers.filter(t => t.status === 'pending').length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-400">Terminés</p><p className="font-display font-bold text-xl text-brand-600">{transfers.filter(t => t.status === 'completed').length}</p></div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-xs" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">Tous types</option>
          <option value="incoming">Entrées</option>
          <option value="outgoing">Sorties</option>
        </select>
        <select className="input max-w-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Tous statuts</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><ArrowLeftRight className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q || filterType || filterStatus ? 'Aucun résultat' : 'Aucun transfert enregistré'}</p></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Élève</th>
                  <th className="text-left px-4 py-3 font-semibold">Type</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Établissement</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const st = students.find(s => s.id === t.student_id)
                  return (
                    <tr key={t.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}
                          <div>
                            <p className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p>
                            <p className="text-xs text-slate-400">{st?.class_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className={`badge inline-flex items-center gap-1 ${TYPE_TONES[t.transfer_type] ?? 'bg-slate-100 text-slate-600'}`}>{t.transfer_type === 'incoming' ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}{TYPE_LABELS[t.transfer_type] ?? t.transfer_type}</span></td>
                      <td className="px-4 py-3 text-slate-600 hidden sm:table-cell text-xs">
                        {t.transfer_type === 'incoming' ? (t.origin_school ?? '—') : (t.destination_school ?? '—')}
                      </td>
                      <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs"><span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatDate(t.transfer_date)}</span></td>
                      <td className="px-4 py-3"><span className={`badge ${STATUS_TONES[t.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[t.status] ?? t.status}</span></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {t.status === 'pending' && <button onClick={() => updateStatus(t, 'approved')} className="text-xs text-info-600 hover:text-info-700 font-medium px-1.5">Approuver</button>}
                          {t.status === 'approved' && <button onClick={() => updateStatus(t, 'completed')} className="text-xs text-success-600 hover:text-success-700 font-medium px-1.5">Terminer</button>}
                          <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => remove(t)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier le transfert' : 'Nouveau transfert'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Élève *</label>
                <select className="input" required value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Type</label>
                  <select className="input" value={form.transfer_type} onChange={e => setForm({ ...form, transfer_type: e.target.value })}>
                    <option value="outgoing">Sortie (départ)</option>
                    <option value="incoming">Entrée (arrivée)</option>
                  </select>
                </div>
                <div><label className="label">Statut</label>
                  <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Date</label><input type="date" className="input" value={form.transfer_date} onChange={e => setForm({ ...form, transfer_date: e.target.value })} /></div>
                <div><label className="label">Année scolaire</label><input className="input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{form.transfer_type === 'incoming' ? 'Établissement d\'origine' : 'Établissement de destination'}</label><input className="input" value={form.transfer_type === 'incoming' ? form.origin_school : form.destination_school} onChange={e => form.transfer_type === 'incoming' ? setForm({ ...form, origin_school: e.target.value }) : setForm({ ...form, destination_school: e.target.value })} /></div>
                <div><label className="label">Référence / N°</label><input className="input" value={form.reference_number} onChange={e => setForm({ ...form, reference_number: e.target.value })} /></div>
              </div>
              <div><label className="label">Motif</label><textarea className="input min-h-[60px]" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
              <div><label className="label">Remarques</label><textarea className="input min-h-[60px]" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.document_received} onChange={e => setForm({ ...form, document_received: e.target.checked })} className="rounded" /> Dossier / documents reçus</label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
