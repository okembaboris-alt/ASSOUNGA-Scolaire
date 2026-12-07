import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, UserSearch, Loader2, CalendarDays, Clock, ArrowRight } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Tracking = {
  id: string; student_id: string; tracking_type: string; description: string;
  action_taken: string | null; date: string; follow_up_date: string | null; responsible: string | null
}

const TYPE_LABELS: Record<string, string> = {
  observation: 'Observation', meeting: 'Entretien', support: 'Accompagnement',
  orientation: 'Orientation', warning: 'Signalement', commendation: 'Félicitation'
}
const TYPE_TONES: Record<string, string> = {
  observation: 'bg-slate-100 text-slate-600', meeting: 'bg-info-100 text-info-700',
  support: 'bg-brand-100 text-brand-700', orientation: 'bg-accent-100 text-accent-700',
  warning: 'bg-warning-100 text-warning-700', commendation: 'bg-success-100 text-success-700'
}

const empty = { student_id: '', tracking_type: 'observation', description: '', action_taken: '', date: new Date().toISOString().slice(0, 10), follow_up_date: '', responsible: '' }

export default function StudentTrackingPage() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [trackings, setTrackings] = useState<Tracking[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterType, setFilterType] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<string>('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [tRes, stRes] = await Promise.all([
      supabase.from('student_tracking').select('*').eq('school_id', s.id).order('date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setTrackings(tRes.data as Tracking[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }

  const filtered = trackings.filter(t => {
    const name = studentName(t.student_id).toLowerCase()
    const matchQ = `${name} ${t.description} ${t.tracking_type}`.toLowerCase().includes(q.toLowerCase())
    const matchType = !filterType || t.tracking_type === filterType
    const matchStudent = !selectedStudent || t.student_id === selectedStudent
    return matchQ && matchType && matchStudent
  })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !form.student_id) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('student_tracking').insert({
      school_id: school.id, student_id: form.student_id, tracking_type: form.tracking_type,
      description: form.description, action_taken: form.action_taken || null, date: form.date,
      follow_up_date: form.follow_up_date || null, responsible: form.responsible || null
    })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowForm(false); setForm(empty); load()
  }

  const remove = async (t: Tracking) => {
    if (!confirm('Supprimer ce suivi ?')) return
    await supabase.from('student_tracking').delete().eq('id', t.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Suivi individuel</h1>
          <p className="text-slate-500 text-sm">{trackings.length} suivi(s) · {school.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau suivi</button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-xs" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
          <option value="">Tous les élèves</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="input max-w-xs" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">Tous les types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><UserSearch className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q || filterType || selectedStudent ? 'Aucun résultat' : 'Aucun suivi enregistré'}</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => {
            const st = students.find(s => s.id === t.student_id)
            return (
              <div key={t.id} className="card p-4 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-10 h-10 rounded-full object-cover shrink-0" /> : <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold shrink-0">{st ? initials(st.first_name, st.last_name) : '?'}</div>}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-display font-semibold text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p>
                        <span className={`badge ${TYPE_TONES[t.tracking_type] ?? 'bg-slate-100 text-slate-600'}`}>{TYPE_LABELS[t.tracking_type] ?? t.tracking_type}</span>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1"><CalendarDays className="w-3.5 h-3.5" />{formatDate(t.date)}{t.responsible && ` · ${t.responsible}`}</p>
                      <p className="text-sm text-slate-600 mt-2">{t.description}</p>
                      {t.action_taken && <p className="text-sm text-slate-500 mt-1.5 bg-brand-50 border border-brand-100 rounded-lg px-3 py-1.5"><span className="font-medium text-brand-700">Action : </span>{t.action_taken}</p>}
                      {t.follow_up_date && <p className="text-xs text-warning-700 flex items-center gap-1.5 mt-2"><Clock className="w-3.5 h-3.5" />Suivi prévu le {formatDate(t.follow_up_date)}</p>}
                    </div>
                  </div>
                  <button onClick={() => remove(t)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600 shrink-0"><Trash2 className="w-4 h-4" /></button>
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
              <h3 className="font-display font-semibold text-slate-800">Nouveau suivi</h3>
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
                  <select className="input" value={form.tracking_type} onChange={e => setForm({ ...form, tracking_type: e.target.value })}>
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div><label className="label">Date</label><input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
              </div>
              <div><label className="label">Description *</label><textarea className="input min-h-[80px]" required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Observation, motif…" /></div>
              <div><label className="label">Action menée</label><textarea className="input min-h-[60px]" value={form.action_taken} onChange={e => setForm({ ...form, action_taken: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Suivi prévu le</label><input type="date" className="input" value={form.follow_up_date} onChange={e => setForm({ ...form, follow_up_date: e.target.value })} /></div>
                <div><label className="label">Responsable</label><input className="input" value={form.responsible} onChange={e => setForm({ ...form, responsible: e.target.value })} placeholder="Nom du responsable" /></div>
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
