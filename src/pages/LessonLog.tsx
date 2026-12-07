import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, NotebookPen, Loader2, CalendarDays, BookOpen } from 'lucide-react'
import { supabase, School, Teacher } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate } from '../lib/format'

type LessonLog = {
  id: string; school_id: string; class_name: string; subject_name: string;
  teacher_id: string | null; lesson_date: string; content: string; homework: string | null; status: string
}

const empty = {
  class_name: '', subject_name: '', teacher_id: null as string | null,
  lesson_date: new Date().toISOString().slice(0, 10), content: '', homework: '', status: 'done'
}

const STATUS_LABELS: Record<string, string> = { done: 'Fait', planned: 'Planifié', cancelled: 'Annulé' }
const STATUS_TONES: Record<string, string> = {
  done: 'bg-success-100 text-success-700', planned: 'bg-info-100 text-info-700', cancelled: 'bg-danger-100 text-danger-700'
}

export default function LessonLogPage() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [logs, setLogs] = useState<LessonLog[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [classes, setClasses] = useState<{ name: string; level: string }[]>([])
  const [subjects, setSubjects] = useState<{ name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterClass, setFilterClass] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<LessonLog | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [lRes, tRes, cRes, subRes] = await Promise.all([
      supabase.from('lesson_logs').select('*').eq('school_id', s.id).order('lesson_date', { ascending: false }),
      supabase.from('teachers').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('classes').select('name, level').eq('school_id', s.id).order('name'),
      supabase.from('subjects').select('name').eq('school_id', s.id).order('name'),
    ])
    setLogs(lRes.data as LessonLog[] ?? [])
    setTeachers(tRes.data as Teacher[] ?? [])
    setClasses(cRes.data ?? [])
    setSubjects(subRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = logs.filter(l => {
    const matchQ = `${l.class_name} ${l.subject_name} ${l.content}`.toLowerCase().includes(q.toLowerCase())
    const matchClass = !filterClass || l.class_name === filterClass
    return matchQ && matchClass
  })

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (l: LessonLog) => {
    setEditing(l)
    setForm({ class_name: l.class_name, subject_name: l.subject_name, teacher_id: l.teacher_id, lesson_date: l.lesson_date, content: l.content, homework: l.homework ?? '', status: l.status })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('lesson_logs').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('lesson_logs').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (l: LessonLog) => {
    if (!confirm('Supprimer cette séance ?')) return
    await supabase.from('lesson_logs').delete().eq('id', l.id)
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Cahier de textes</h1>
          <p className="text-slate-500 text-sm">{logs.length} séance(s) enregistrée(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle séance</button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-xs" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">Toutes les classes</option>
          {classes.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8">
          <NotebookPen className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">{q || filterClass ? 'Aucun résultat' : 'Aucune séance enregistrée'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(l => {
            const teacher = teachers.find(t => t.id === l.teacher_id)
            return (
              <div key={l.id} className="card p-4 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5" /></div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-display font-semibold text-slate-800">{l.class_name} — {l.subject_name}</p>
                        <span className={`badge ${STATUS_TONES[l.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[l.status] ?? l.status}</span>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1"><CalendarDays className="w-3.5 h-3.5" />{formatDate(l.lesson_date)}{teacher && ` · ${teacher.first_name} ${teacher.last_name}`}</p>
                      <p className="text-sm text-slate-600 mt-2">{l.content}</p>
                      {l.homework && <p className="text-sm text-slate-500 mt-1.5 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5"><span className="font-medium text-amber-700">À faire : </span>{l.homework}</p>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => openEdit(l)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(l)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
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
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier la séance' : 'Nouvelle séance'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Classe *</label>
                  <select className="input" required value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {classes.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div><label className="label">Matière *</label>
                  <select className="input" required value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Enseignant</label>
                  <select className="input" value={form.teacher_id ?? ''} onChange={e => setForm({ ...form, teacher_id: e.target.value || null })}>
                    <option value="">— Aucun —</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                  </select>
                </div>
                <div><label className="label">Date *</label><input type="date" className="input" required value={form.lesson_date} onChange={e => setForm({ ...form, lesson_date: e.target.value })} /></div>
              </div>
              <div><label className="label">Statut</label>
                <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="done">Fait</option><option value="planned">Planifié</option><option value="cancelled">Annulé</option>
                </select>
              </div>
              <div><label className="label">Contenu de la séance *</label><textarea className="input min-h-[100px]" required value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Chapitre traité, activités, exercices…" /></div>
              <div><label className="label">Travail à faire à la maison</label><textarea className="input min-h-[60px]" value={form.homework} onChange={e => setForm({ ...form, homework: e.target.value })} placeholder="Exercices, lectures…" /></div>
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
