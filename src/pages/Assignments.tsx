import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, ClipboardCheck, Loader2, CalendarDays, FileText } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Assignment = {
  id: string; school_id: string; class_name: string; subject_name: string; title: string;
  assignment_type: string; assigned_date: string; due_date: string | null; max_score: number; description: string | null
}
type AssignmentGrade = {
  id: string; assignment_id: string; student_id: string; score: number; comment: string | null
}

const empty = {
  class_name: '', subject_name: '', title: '', assignment_type: 'devoir',
  assigned_date: new Date().toISOString().slice(0, 10), due_date: '', max_score: 20, description: ''
}

const TYPE_LABELS: Record<string, string> = {
  devoir: 'Devoir', controle: 'Contrôle', examen: 'Examen', tp: 'TP', projet: 'Projet', oral: 'Oral'
}
const TYPE_TONES: Record<string, string> = {
  devoir: 'bg-brand-100 text-brand-700', controle: 'bg-info-100 text-info-700', examen: 'bg-danger-100 text-danger-700',
  tp: 'bg-accent-100 text-accent-700', projet: 'bg-warning-100 text-warning-700', oral: 'bg-success-100 text-success-700'
}

export default function Assignments() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [grades, setGrades] = useState<AssignmentGrade[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<{ name: string }[]>([])
  const [subjects, setSubjects] = useState<{ name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Assignment | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [gradeMap, setGradeMap] = useState<Record<string, number>>({})

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [aRes, cRes, subRes, stRes] = await Promise.all([
      supabase.from('assignments').select('*').eq('school_id', s.id).order('assigned_date', { ascending: false }),
      supabase.from('classes').select('name').eq('school_id', s.id).order('name'),
      supabase.from('subjects').select('name').eq('school_id', s.id).order('name'),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setAssignments(aRes.data as Assignment[] ?? [])
    setClasses(cRes.data ?? [])
    setSubjects(subRes.data ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = assignments.filter(a =>
    `${a.title} ${a.class_name} ${a.subject_name}`.toLowerCase().includes(q.toLowerCase())
  )

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (a: Assignment) => {
    setEditing(a)
    setForm({ class_name: a.class_name, subject_name: a.subject_name, title: a.title, assignment_type: a.assignment_type, assigned_date: a.assigned_date, due_date: a.due_date ?? '', max_score: a.max_score, description: a.description ?? '' })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, due_date: form.due_date || null, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('assignments').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('assignments').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (a: Assignment) => {
    if (!confirm(`Supprimer le devoir « ${a.title} » ?`)) return
    await supabase.from('assignments').delete().eq('id', a.id)
    load()
  }

  const openGrades = async (a: Assignment) => {
    setSelectedAssignment(a)
    const { data } = await supabase.from('assignment_grades').select('*').eq('assignment_id', a.id)
    const existing = (data as AssignmentGrade[]) ?? []
    const map: Record<string, number> = {}
    existing.forEach(g => { map[g.student_id] = g.score })
    setGradeMap(map)
  }

  const classStudents = students.filter(s => s.class_name === selectedAssignment?.class_name)

  const saveGrade = async (studentId: string, score: number) => {
    if (!school || !selectedAssignment) return
    const existing = await supabase.from('assignment_grades').select('id').eq('assignment_id', selectedAssignment.id).eq('student_id', studentId).maybeSingle()
    if (existing.data) {
      await supabase.from('assignment_grades').update({ score, updated_at: new Date().toISOString() }).eq('id', existing.data.id)
    } else {
      await supabase.from('assignment_grades').insert({ school_id: school.id, assignment_id: selectedAssignment.id, student_id: studentId, score })
    }
  }

  const saveAllGrades = async () => {
    for (const [studentId, score] of Object.entries(gradeMap)) {
      await saveGrade(studentId, score)
    }
    setSelectedAssignment(null)
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  if (selectedAssignment) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{selectedAssignment.title}</h1>
            <p className="text-slate-500 text-sm">{selectedAssignment.class_name} — {selectedAssignment.subject_name} · Noté sur {selectedAssignment.max_score}</p>
          </div>
          <button onClick={() => setSelectedAssignment(null)} className="btn-ghost">Retour</button>
        </div>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Élève</th>
                  <th className="text-left px-4 py-3 font-semibold">Note / {selectedAssignment.max_score}</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map(s => (
                  <tr key={s.id} className="border-t border-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {s.photo_url ? <img src={s.photo_url} alt={s.first_name} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">{initials(s.first_name, s.last_name)}</div>}
                        <span className="font-medium text-slate-800">{s.first_name} {s.last_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input type="number" min={0} max={selectedAssignment.max_score} step={0.5} className="input max-w-[100px]" value={gradeMap[s.id] ?? ''} onChange={e => setGradeMap({ ...gradeMap, [s.id]: parseFloat(e.target.value) || 0 })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <button onClick={saveAllGrades} className="btn-primary">Enregistrer les notes</button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Devoirs & Évaluations</h1>
          <p className="text-slate-500 text-sm">{assignments.length} devoir(s) · {school.name}</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau devoir</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher un devoir…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8">
          <ClipboardCheck className="w-12 h-12 text-slate-300" />
          <p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun devoir créé'}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Devoir</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Classe</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Type</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Sur</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><FileText className="w-4 h-4" /></div>
                        <div><p className="font-medium text-slate-800">{a.title}</p><p className="text-xs text-slate-400">{a.subject_name}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{a.class_name}</td>
                    <td className="px-4 py-3 hidden md:table-cell"><span className={`badge ${TYPE_TONES[a.assignment_type] ?? 'bg-slate-100 text-slate-600'}`}>{TYPE_LABELS[a.assignment_type] ?? a.assignment_type}</span></td>
                    <td className="px-4 py-3 text-slate-500 hidden lg:table-cell text-xs"><span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatDate(a.assigned_date)}</span></td>
                    <td className="px-4 py-3 text-slate-600 font-medium">{a.max_score}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openGrades(a)} className="btn-ghost text-xs px-2 py-1">Notes</button>
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => remove(a)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier le devoir' : 'Nouveau devoir'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Titre *</label><input className="input" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Ex. Devoir 1 — Algèbre" /></div>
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
                <div><label className="label">Type</label>
                  <select className="input" value={form.assignment_type} onChange={e => setForm({ ...form, assignment_type: e.target.value })}>
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div><label className="label">Barème</label><input type="number" min={1} className="input" value={form.max_score} onChange={e => setForm({ ...form, max_score: parseInt(e.target.value) || 20 })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Date donnée</label><input type="date" className="input" value={form.assigned_date} onChange={e => setForm({ ...form, assigned_date: e.target.value })} /></div>
                <div><label className="label">À rendre le</label><input type="date" className="input" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
              </div>
              <div><label className="label">Description</label><textarea className="input min-h-[80px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Détails du devoir…" /></div>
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
