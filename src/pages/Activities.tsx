import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, Ticket, Loader2, CalendarDays, MapPin, Users, CheckCircle2, FileCheck, Pencil } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, formatXAF, initials } from '../lib/format'

type Activity = { id: string; title: string; activity_type: string; description: string | null; start_date: string; end_date: string | null; location: string | null; cost: number; max_participants: number | null }
type Participant = { id: string; activity_id: string; student_id: string; has_parent_authorization: boolean; registered_date: string; status: string }

const TYPE_LABELS: Record<string, string> = { outing: 'Sortie', trip: 'Voyage', excursion: 'Excursion', event: 'Événement', workshop: 'Atelier', competition: 'Compétition' }
const TYPE_TONES: Record<string, string> = { outing: 'bg-brand-100 text-brand-700', trip: 'bg-info-100 text-info-700', excursion: 'bg-accent-100 text-accent-700', event: 'bg-warning-100 text-warning-700', workshop: 'bg-success-100 text-success-700', competition: 'bg-danger-100 text-danger-700' }
const PART_STATUS_LABELS: Record<string, string> = { registered: 'Inscrit', confirmed: 'Confirmé', declined: 'Refusé', attended: 'Présent', absent: 'Absent' }
const PART_STATUS_TONES: Record<string, string> = { registered: 'bg-info-100 text-info-700', confirmed: 'bg-success-100 text-success-700', declined: 'bg-danger-100 text-danger-700', attended: 'bg-brand-100 text-brand-700', absent: 'bg-warning-100 text-warning-700' }

const empty = { title: '', activity_type: 'outing', description: '', start_date: new Date().toISOString().slice(0, 10), end_date: '', location: '', cost: 0, max_participants: 0 }

export default function Activities() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [activities, setActivities] = useState<Activity[]>([])
  const [participants, setParticipants] = useState<Participant[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null)
  const [addStudent, setAddStudent] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [aRes, pRes, stRes] = await Promise.all([
      supabase.from('school_activities').select('*').eq('school_id', s.id).order('start_date', { ascending: false }),
      supabase.from('activity_participants').select('*').eq('school_id', s.id),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setActivities(aRes.data as Activity[] ?? [])
    setParticipants(pRes.data as Participant[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = activities.filter(a => `${a.title} ${a.activity_type} ${a.location}`.toLowerCase().includes(q.toLowerCase()))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, description: form.description || null, end_date: form.end_date || null, location: form.location || null, max_participants: form.max_participants || null, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('school_activities').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('school_activities').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); setForm(empty); load()
  }

  const remove = async (a: Activity) => { if (!confirm(`Supprimer « ${a.title} » ?`)) return; await supabase.from('school_activities').delete().eq('id', a.id); if (selectedActivity?.id === a.id) setSelectedActivity(null); load() }

  const addParticipant = async () => {
    if (!school || !selectedActivity || !addStudent) return
    const { error: er } = await supabase.from('activity_participants').insert({ school_id: school.id, activity_id: selectedActivity.id, student_id: addStudent, has_parent_authorization: false, status: 'registered' })
    if (er) { setError(er.message); return }
    setAddStudent(''); load()
  }

  const toggleAuth = async (p: Participant) => { await supabase.from('activity_participants').update({ has_parent_authorization: !p.has_parent_authorization }).eq('id', p.id); load() }
  const updatePartStatus = async (p: Participant, status: string) => { await supabase.from('activity_participants').update({ status }).eq('id', p.id); load() }
  const removeParticipant = async (p: Participant) => { await supabase.from('activity_participants').delete().eq('id', p.id); load() }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  if (selectedActivity) {
    const parts = participants.filter(p => p.activity_id === selectedActivity.id)
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between"><div><h1 className="font-display text-2xl font-bold text-slate-900">{selectedActivity.title}</h1><p className="text-slate-500 text-sm flex items-center gap-2"><span className={`badge ${TYPE_TONES[selectedActivity.activity_type] ?? 'bg-slate-100 text-slate-600'}`}>{TYPE_LABELS[selectedActivity.activity_type] ?? selectedActivity.activity_type}</span>{formatDate(selectedActivity.start_date)}{selectedActivity.location && ` · ${selectedActivity.location}`}</p></div><button onClick={() => setSelectedActivity(null)} className="btn-ghost">Retour</button></div>

        {selectedActivity.description && <div className="card p-5"><p className="text-sm text-slate-600">{selectedActivity.description}</p><div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-500"><span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{selectedActivity.location ?? '—'}</span><span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{parts.length} participant(s)</span>{selectedActivity.cost > 0 && <span>{formatXAF(selectedActivity.cost)}</span>}</div></div>}

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4"><h3 className="section-title">Participants</h3><div className="flex gap-2"><select className="input max-w-[200px]" value={addStudent} onChange={e => setAddStudent(e.target.value)}><option value="">— Ajouter un élève —</option>{students.filter(s => !parts.find(p => p.student_id === s.id)).map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select><button onClick={addParticipant} disabled={!addStudent} className="btn-primary text-sm"><Plus className="w-4 h-4" /> Inscrire</button></div></div>
          {parts.length === 0 ? <p className="text-sm text-slate-400 text-center py-4">Aucun participant inscrit</p> : (
            <div className="space-y-2">{parts.map(p => { const st = students.find(s => s.id === p.student_id); return (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                <div className="flex items-center gap-3">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-9 h-9 rounded-full object-cover" /> : <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<div><p className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p><p className="text-xs text-slate-400">{st?.class_name}</p></div></div>
                <div className="flex items-center gap-2"><button onClick={() => toggleAuth(p)} className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition ${p.has_parent_authorization ? 'bg-success-100 text-success-700' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}><FileCheck className="w-3 h-3" />{p.has_parent_authorization ? 'Autorisé' : 'Autoriser'}</button><select className="input max-w-[110px] text-xs py-1" value={p.status} onChange={e => updatePartStatus(p, e.target.value)}>{Object.entries(PART_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button onClick={() => removeParticipant(p)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div>
              </div>
            )})}</div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-display text-2xl font-bold text-slate-900">Activités scolaires</h1><p className="text-slate-500 text-sm">{activities.length} activité(s) · {school.name}</p></div><button onClick={() => { setEditing(null); setForm(empty); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle activité</button></div>

      <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>

      {filtered.length === 0 ? <div className="empty-state card p-8"><Ticket className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucune activité programmée'}</p></div> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{filtered.map(a => { const partCount = participants.filter(p => p.activity_id === a.id).length; return (
          <div key={a.id} className="card p-5 hover:shadow-card transition-shadow cursor-pointer" onClick={() => setSelectedActivity(a)}>
            <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center"><Ticket className="w-5 h-5" /></div><div><p className="font-display font-semibold text-slate-800">{a.title}</p><span className={`badge mt-0.5 ${TYPE_TONES[a.activity_type] ?? 'bg-slate-100 text-slate-600'}`}>{TYPE_LABELS[a.activity_type] ?? a.activity_type}</span></div></div><div className="flex gap-1" onClick={e => e.stopPropagation()}><button onClick={() => { setEditing(a); setForm({ title: a.title, activity_type: a.activity_type, description: a.description ?? '', start_date: a.start_date, end_date: a.end_date ?? '', location: a.location ?? '', cost: a.cost, max_participants: a.max_participants ?? 0 }); setShowForm(true) }} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button><button onClick={() => remove(a)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div></div>
            <div className="mt-3 space-y-1 text-sm text-slate-500"><p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-slate-400" />{formatDate(a.start_date)}{a.end_date && ` → ${formatDate(a.end_date)}`}</p>{a.location && <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" />{a.location}</p>}<p className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" />{partCount} participant(s){a.max_participants && ` / ${a.max_participants}`}</p>{a.cost > 0 && <p className="text-slate-600 font-medium">{formatXAF(a.cost)}</p>}</div>
          </div>
        )})}</div>
      )}

      {showForm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md max-h-[90vh] overflow-y-auto"><div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white"><h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier' : 'Nouvelle activité'}</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><form onSubmit={save} className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Titre *</label><input className="input" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Type</label><select className="input" value={form.activity_type} onChange={e => setForm({ ...form, activity_type: e.target.value })}>{Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div><div><label className="label">Coût (FCFA)</label><input type="number" min={0} className="input" value={form.cost} onChange={e => setForm({ ...form, cost: parseFloat(e.target.value) || 0 })} /></div></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Date de début</label><input type="date" className="input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div><div><label className="label">Date de fin</label><input type="date" className="input" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div></div><div><label className="label">Lieu</label><input className="input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div><div><label className="label">Max participants (0 = illimité)</label><input type="number" min={0} className="input" value={form.max_participants} onChange={e => setForm({ ...form, max_participants: parseInt(e.target.value) || 0 })} /></div><div><label className="label">Description</label><textarea className="input min-h-[60px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></form></div></div>)}
    </div>
  )
}
