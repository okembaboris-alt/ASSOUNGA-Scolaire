import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, ShieldAlert, Loader2, CalendarDays } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Discipline = {
  id: string; student_id: string; incident_date: string; incident_type: string;
  description: string; severity: string; sanction: string | null; reported_by: string | null; status: string
}

const TYPE_LABELS: Record<string, string> = {
  late: 'Retard', absence: 'Absence', disruption: 'Trouble ordre', fight: 'Bagarre',
  cheating: 'Triche', dress_code: 'Tenue', disrespect: 'Incivilité', other: 'Autre'
}
const SEVERITY_LABELS: Record<string, string> = { low: 'Faible', medium: 'Moyenne', high: 'Grave', critical: 'Très grave' }
const SEVERITY_TONES: Record<string, string> = {
  low: 'bg-slate-100 text-slate-600', medium: 'bg-warning-100 text-warning-700',
  high: 'bg-danger-100 text-danger-700', critical: 'bg-danger-200 text-danger-800'
}
const STATUS_LABELS: Record<string, string> = { open: 'Ouvert', resolved: 'Résolu', escalated: 'Escaladé' }
const STATUS_TONES: Record<string, string> = { open: 'bg-warning-100 text-warning-700', resolved: 'bg-success-100 text-success-700', escalated: 'bg-danger-100 text-danger-700' }

const empty = { student_id: '', incident_date: new Date().toISOString().slice(0, 10), incident_type: 'other', description: '', severity: 'low', sanction: '', reported_by: '', status: 'open' }

export default function DisciplinePage() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [incidents, setIncidents] = useState<Discipline[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterSeverity, setFilterSeverity] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [dRes, stRes] = await Promise.all([
      supabase.from('discipline').select('*').eq('school_id', s.id).order('incident_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setIncidents(dRes.data as Discipline[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }

  const filtered = incidents.filter(d => {
    const name = studentName(d.student_id).toLowerCase()
    const matchQ = `${name} ${d.description} ${d.incident_type}`.toLowerCase().includes(q.toLowerCase())
    const matchSeverity = !filterSeverity || d.severity === filterSeverity
    const matchStatus = !filterStatus || d.status === filterStatus
    return matchQ && matchSeverity && matchStatus
  })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !form.student_id) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('discipline').insert({
      school_id: school.id, student_id: form.student_id, incident_date: form.incident_date,
      incident_type: form.incident_type, description: form.description, severity: form.severity,
      sanction: form.sanction || null, reported_by: form.reported_by || null, status: form.status
    })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowForm(false); setForm(empty); load()
  }

  const updateStatus = async (d: Discipline, status: string) => {
    await supabase.from('discipline').update({ status, updated_at: new Date().toISOString() }).eq('id', d.id)
    load()
  }

  const remove = async (d: Discipline) => {
    if (!confirm('Supprimer cet incident ?')) return
    await supabase.from('discipline').delete().eq('id', d.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Discipline</h1>
          <p className="text-slate-500 text-sm">{incidents.length} incident(s) · {school.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Signaler</button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-xs" value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}>
          <option value="">Toutes gravités</option>
          {Object.entries(SEVERITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input max-w-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Tous statuts</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><ShieldAlert className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q || filterSeverity || filterStatus ? 'Aucun résultat' : 'Aucun incident signalé'}</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(d => {
            const st = students.find(s => s.id === d.student_id)
            return (
              <div key={d.id} className="card p-4 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-10 h-10 rounded-full object-cover shrink-0" /> : <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold shrink-0">{st ? initials(st.first_name, st.last_name) : '?'}</div>}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-display font-semibold text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p>
                        <span className="badge bg-slate-100 text-slate-600">{TYPE_LABELS[d.incident_type] ?? d.incident_type}</span>
                        <span className={`badge ${SEVERITY_TONES[d.severity] ?? 'bg-slate-100 text-slate-600'}`}>{SEVERITY_LABELS[d.severity] ?? d.severity}</span>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1"><CalendarDays className="w-3.5 h-3.5" />{formatDate(d.incident_date)}{d.reported_by && ` · Signalé par ${d.reported_by}`}</p>
                      <p className="text-sm text-slate-600 mt-2">{d.description}</p>
                      {d.sanction && <p className="text-sm text-slate-500 mt-1.5 bg-danger-50 border border-danger-100 rounded-lg px-3 py-1.5"><span className="font-medium text-danger-700">Sanction : </span>{d.sanction}</p>}
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`badge ${STATUS_TONES[d.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[d.status] ?? d.status}</span>
                        {d.status === 'open' && <button onClick={() => updateStatus(d, 'resolved')} className="text-xs text-success-600 hover:text-success-700 font-medium">Marquer résolu</button>}
                        {d.status === 'resolved' && <button onClick={() => updateStatus(d, 'escalated')} className="text-xs text-danger-600 hover:text-danger-700 font-medium">Escalader</button>}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => remove(d)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600 shrink-0"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">Signaler un incident</h3>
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
                <div><label className="label">Type d'incident</label>
                  <select className="input" value={form.incident_type} onChange={e => setForm({ ...form, incident_type: e.target.value })}>
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div><label className="label">Gravité</label>
                  <select className="input" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}>
                    {Object.entries(SEVERITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="label">Date</label><input type="date" className="input" value={form.incident_date} onChange={e => setForm({ ...form, incident_date: e.target.value })} /></div>
              <div><label className="label">Description *</label><textarea className="input min-h-[80px]" required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">Sanction</label><input className="input" value={form.sanction} onChange={e => setForm({ ...form, sanction: e.target.value })} placeholder="Ex. Avertissement, convocation…" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Signalé par</label><input className="input" value={form.reported_by} onChange={e => setForm({ ...form, reported_by: e.target.value })} /></div>
                <div><label className="label">Statut</label>
                  <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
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
