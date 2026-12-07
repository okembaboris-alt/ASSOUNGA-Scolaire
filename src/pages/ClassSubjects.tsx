import { useEffect, useState, FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, X, BookOpen, Loader2, ArrowLeft, Layers, Clock, User } from 'lucide-react'
import { supabase, School, SchoolClass, Subject, Teacher, ClassSubject } from '../lib/supabase'
import { useAuth } from '../lib/auth'

const empty = { subject_id: '', coefficient: 1, teacher_id: '', volume_horaire: 0 }

export default function ClassSubjects() {
  const { classId } = useParams<{ classId: string }>()
  const nav = useNavigate()
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [classInfo, setClassInfo] = useState<SchoolClass | null>(null)
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [assignments, setAssignments] = useState<(ClassSubject & { subject?: Subject; teacher?: Teacher })[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [academicYear, setAcademicYear] = useState('2026-2027')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ClassSubject | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user || !classId) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [cls, sub, tch, cs] = await Promise.all([
      supabase.from('classes').select('*').eq('id', classId).maybeSingle(),
      supabase.from('subjects').select('*').eq('school_id', s.id).order('name'),
      supabase.from('teachers').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('class_subjects').select('*').eq('class_id', classId).eq('academic_year', academicYear),
    ])
    setClassInfo(cls.data as SchoolClass | null)
    setSubjects(sub.data as Subject[] ?? [])
    setTeachers(tch.data as Teacher[] ?? [])
    const csData = cs.data as ClassSubject[] ?? []
    setAssignments(csData.map(a => ({
      ...a,
      subject: sub.data?.find((su: Subject) => su.id === a.subject_id),
      teacher: tch.data?.find((t: Teacher) => t.id === a.teacher_id),
    })))
    setLoading(false)
  }

  useEffect(() => { load() }, [user, classId, academicYear])

  const filtered = assignments.filter(a => a.subject?.name?.toLowerCase().includes(q.toLowerCase()))

  const openNew = () => {
    setEditing(null)
    setForm(empty)
    setError('')
    setShowForm(true)
  }

  const openEdit = (a: ClassSubject) => {
    setEditing(a)
    setForm({ subject_id: a.subject_id, coefficient: a.coefficient, teacher_id: a.teacher_id ?? '', volume_horaire: a.volume_horaire })
    setError('')
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !classId) return
    setSaving(true)
    setError('')
    const payload = {
      school_id: school.id,
      academic_year: academicYear,
      class_id: classId,
      subject_id: form.subject_id,
      coefficient: parseFloat(String(form.coefficient)) || 1,
      teacher_id: form.teacher_id || null,
      volume_horaire: parseInt(String(form.volume_horaire)) || 0,
      status: 'active',
    }
    if (editing) {
      const { error: er } = await supabase.from('class_subjects').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('class_subjects').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (a: ClassSubject) => {
    if (!confirm(`Retirer ${assignments.find(x => x.id === a.id)?.subject?.name ?? 'cette matière'} de cette classe ?`)) return
    await supabase.from('class_subjects').delete().eq('id', a.id)
    load()
  }

  const availableSubjects = subjects.filter(s => !assignments.find(a => a.subject_id === s.id))

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>
  if (!classInfo) return <div className="card p-8 text-center"><p className="text-slate-500">Classe introuvable.</p></div>

  const totalCoef = assignments.reduce((sum, a) => sum + Number(a.coefficient), 0)
  const totalHours = assignments.reduce((sum, a) => sum + a.volume_horaire, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => nav('/app/classes')} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2"><Layers className="w-7 h-7 text-brand-600" /> {classInfo.name}</h1>
            <p className="text-slate-500 text-sm">{classInfo.level || 'Niveau non précisé'} · {assignments.length} matière(s) · Coef. total : {totalCoef} · {totalHours}h</p>
          </div>
        </div>
        <button onClick={openNew} disabled={availableSubjects.length === 0} className="btn-primary"><Plus className="w-4 h-4" /> Ajouter une matière</button>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <select className="input max-w-xs" value={academicYear} onChange={e => setAcademicYear(e.target.value)}>
          <option value="2026-2027">2026 - 2027</option>
          <option value="2025-2026">2025 - 2026</option>
          <option value="2024-2025">2024 - 2025</option>
        </select>
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher une matière…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><BookOpen className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucune matière affectée à cette classe pour cette année'}</p>{!q && <button onClick={openNew} className="btn-primary mt-4"><Plus className="w-4 h-4" /> Ajouter une matière</button>}</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Matière</th>
                  <th className="text-left px-4 py-3 font-semibold">Code</th>
                  <th className="text-left px-4 py-3 font-semibold">Coefficient</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Enseignant</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Vol. horaire</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><BookOpen className="w-4 h-4" /></div>
                        <span className="font-medium text-slate-800">{a.subject?.name ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-700">{a.subject?.code || '—'}</td>
                    <td className="px-4 py-3"><span className="badge bg-brand-100 text-brand-700 font-semibold">Coef. {a.coefficient}</span></td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell text-xs">{a.teacher ? `${a.teacher.first_name} ${a.teacher.last_name}` : '—'}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{a.volume_horaire > 0 ? `${a.volume_horaire}h` : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => remove(a)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-100">
                  <td className="px-4 py-3 font-semibold text-slate-700" colSpan={2}>Total</td>
                  <td className="px-4 py-3 font-bold text-brand-700">{totalCoef}</td>
                  <td className="px-4 py-3 hidden sm:table-cell" />
                  <td className="px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">{totalHours}h</td>
                  <td className="px-4 py-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier l\'affectation' : 'Ajouter une matière'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div>
                <label className="label">Matière *</label>
                <select className="input" required value={form.subject_id} onChange={e => setForm({ ...form, subject_id: e.target.value })} disabled={!!editing}>
                  <option value="">— Choisir —</option>
                  {(editing ? subjects : availableSubjects).map(s => <option key={s.id} value={s.id}>{s.name} ({s.code || '—'})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Coefficient *</label><input type="number" step="0.5" min="0.5" className="input" required value={form.coefficient} onChange={e => setForm({ ...form, coefficient: parseFloat(e.target.value) || 1 })} /></div>
                <div><label className="label">Volume horaire (h)</label><input type="number" min={0} className="input" value={form.volume_horaire} onChange={e => setForm({ ...form, volume_horaire: parseInt(e.target.value) || 0 })} /></div>
              </div>
              <div>
                <label className="label">Enseignant</label>
                <select className="input" value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}>
                  <option value="">— Aucun —</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                </select>
              </div>
              <div className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2">Année scolaire : <span className="font-semibold text-slate-600">{academicYear}</span> · Classe : <span className="font-semibold text-slate-600">{classInfo.name}</span></div>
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
