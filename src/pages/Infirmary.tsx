import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, Stethoscope, Loader2, CalendarDays, Clock, Phone } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Visit = { id: string; student_id: string; visit_date: string; visit_time: string | null; reason: string; observation: string | null; treatment: string | null; parent_contacted: boolean; parent_contact_time: string | null }

const empty = { student_id: '', visit_date: new Date().toISOString().slice(0, 10), visit_time: '', reason: '', observation: '', treatment: '', parent_contacted: false, parent_contact_time: '' }

export default function Infirmary() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [visits, setVisits] = useState<Visit[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [vRes, stRes] = await Promise.all([
      supabase.from('infirmary_visits').select('*').eq('school_id', s.id).order('visit_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setVisits(vRes.data as Visit[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }
  const filtered = visits.filter(v => `${studentName(v.student_id)} ${v.reason}`.toLowerCase().includes(q.toLowerCase()))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !form.student_id) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('infirmary_visits').insert({ school_id: school.id, student_id: form.student_id, visit_date: form.visit_date, visit_time: form.visit_time || null, reason: form.reason, observation: form.observation || null, treatment: form.treatment || null, parent_contacted: form.parent_contacted, parent_contact_time: form.parent_contact_time || null })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowForm(false); setForm(empty); load()
  }

  const remove = async (v: Visit) => { if (!confirm('Supprimer ce passage ?')) return; await supabase.from('infirmary_visits').delete().eq('id', v.id); load() }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><span className="page-kicker">Vie scolaire</span><h1 className="page-heading mt-0.5">Infirmerie</h1><p className="text-slate-500 text-sm mt-1">{visits.length} passage(s) enregistré(s) · {school.name}</p></div><button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau passage</button></div>

      <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>

      {filtered.length === 0 ? <div className="empty-state card p-8"><Stethoscope className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun passage enregistré'}</p></div> : (
        <div className="space-y-3">{filtered.map(v => { const st = students.find(s => s.id === v.student_id); return (
          <div key={v.id} className="card p-4 hover:-translate-y-0.5 hover:shadow-card transition"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 min-w-0">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-10 h-10 rounded-full object-cover shrink-0" /> : <div className="w-10 h-10 rounded-full bg-danger-100 text-danger-700 flex items-center justify-center shrink-0"><Stethoscope className="w-5 h-5" /></div>}<div className="min-w-0"><div className="flex items-center gap-2 flex-wrap"><p className="font-display font-semibold text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</p><span className="text-xs text-slate-400 flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatDate(v.visit_date)}{v.visit_time && <><Clock className="w-3.5 h-3.5 ml-1" />{v.visit_time}</>}</span></div><p className="text-sm text-slate-600 mt-1.5"><span className="font-medium">Motif : </span>{v.reason}</p>{v.observation && <p className="text-sm text-slate-500 mt-1"><span className="font-medium">Observation : </span>{v.observation}</p>}{v.treatment && <p className="text-sm text-slate-500 mt-1 bg-brand-50 border border-brand-100 rounded-xl px-3 py-1.5"><span className="font-medium text-brand-700">Soin : </span>{v.treatment}</p>}{v.parent_contacted && <p className="text-xs text-info-700 flex items-center gap-1.5 mt-2"><Phone className="w-3.5 h-3.5" />Parent contacté{v.parent_contact_time && ` à ${v.parent_contact_time}`}</p>}</div></div><button onClick={() => remove(v)} className="p-1.5 rounded-xl hover:bg-danger-50 text-danger-600 shrink-0"><Trash2 className="w-4 h-4" /></button></div></div>
        )})}</div>
      )}

      {showForm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto"><div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white"><h3 className="font-display font-semibold text-slate-800">Nouveau passage à l'infirmerie</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><form onSubmit={save} className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Élève *</label><select className="input" required value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">— Choisir —</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Date *</label><input type="date" className="input" required value={form.visit_date} onChange={e => setForm({ ...form, visit_date: e.target.value })} /></div><div><label className="label">Heure</label><input type="time" className="input" value={form.visit_time} onChange={e => setForm({ ...form, visit_time: e.target.value })} /></div></div><div><label className="label">Motif *</label><input className="input" required value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Ex. Mal de tête, blessure…" /></div><div><label className="label">Observation</label><textarea className="input min-h-[60px]" value={form.observation} onChange={e => setForm({ ...form, observation: e.target.value })} /></div><div><label className="label">Soin / Traitement</label><textarea className="input min-h-[60px]" value={form.treatment} onChange={e => setForm({ ...form, treatment: e.target.value })} /></div><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.parent_contacted} onChange={e => setForm({ ...form, parent_contacted: e.target.checked })} className="rounded" /> Parent contacté</label>{form.parent_contacted && <div><label className="label">Heure du contact</label><input type="time" className="input" value={form.parent_contact_time} onChange={e => setForm({ ...form, parent_contact_time: e.target.value })} /></div>}<div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></form></div></div>)}
    </div>
  )
}
