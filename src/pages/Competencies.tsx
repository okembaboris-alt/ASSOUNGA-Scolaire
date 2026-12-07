import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, Target, Loader2, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Competency = {
  id: string; school_id: string; subject_name: string; code: string; name: string; description: string | null
}
type CompetencyEval = {
  id: string; student_id: string; competency_id: string; class_name: string | null;
  level: string; evaluation_date: string; comment: string | null
}

const empty = { subject_name: '', code: '', name: '', description: '' }

const LEVEL_LABELS: Record<string, string> = {
  not_acquired: 'Non acquise', in_progress: 'En cours', acquired: 'Acquise', mastered: 'Maîtrisée'
}
const LEVEL_TONES: Record<string, string> = {
  not_acquired: 'bg-danger-100 text-danger-700', in_progress: 'bg-warning-100 text-warning-700',
  acquired: 'bg-success-100 text-success-700', mastered: 'bg-accent-100 text-accent-700'
}
const LEVEL_ICONS: Record<string, any> = {
  not_acquired: AlertCircle, in_progress: TrendingUp, acquired: CheckCircle2, mastered: Target
}

export default function Competencies() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [competencies, setCompetencies] = useState<Competency[]>([])
  const [evals, setEvals] = useState<CompetencyEval[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [subjects, setSubjects] = useState<{ name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'competencies' | 'evaluations'>('competencies')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Competency | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showEvalForm, setShowEvalForm] = useState(false)
  const [evalForm, setEvalForm] = useState({ student_id: '', competency_id: '', level: 'acquired', evaluation_date: new Date().toISOString().slice(0, 10), comment: '' })

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [cRes, eRes, stRes, subRes] = await Promise.all([
      supabase.from('competencies').select('*').eq('school_id', s.id).order('subject_name'),
      supabase.from('competency_evaluations').select('*').eq('school_id', s.id).order('evaluation_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('subjects').select('name').eq('school_id', s.id).order('name'),
    ])
    setCompetencies(cRes.data as Competency[] ?? [])
    setEvals(eRes.data as CompetencyEval[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setSubjects(subRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filteredComp = competencies.filter(c => `${c.name} ${c.code} ${c.subject_name}`.toLowerCase().includes(q.toLowerCase()))

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true) }
  const openEdit = (c: Competency) => { setEditing(c); setForm({ subject_name: c.subject_name, code: c.code, name: c.name, description: c.description ?? '' }); setShowForm(true) }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...form, school_id: school.id }
    if (editing) {
      const { error: er } = await supabase.from('competencies').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
    } else {
      const { error: er } = await supabase.from('competencies').insert(payload)
      if (er) { setError(er.message); setSaving(false); return }
    }
    setSaving(false); setShowForm(false); load()
  }

  const remove = async (c: Competency) => {
    if (!confirm(`Supprimer la compétence « ${c.name} » ?`)) return
    await supabase.from('competencies').delete().eq('id', c.id)
    load()
  }

  const saveEval = async () => {
    if (!school || !evalForm.student_id || !evalForm.competency_id) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('competency_evaluations').insert({
      school_id: school.id, student_id: evalForm.student_id, competency_id: evalForm.competency_id,
      level: evalForm.level, evaluation_date: evalForm.evaluation_date, comment: evalForm.comment || null
    })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowEvalForm(false); setEvalForm({ student_id: '', competency_id: '', level: 'acquired', evaluation_date: new Date().toISOString().slice(0, 10), comment: '' }); load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Compétences</h1>
          <p className="text-slate-500 text-sm">{competencies.length} compétence(s) · {evals.length} évaluation(s) · {school.name}</p>
        </div>
        {tab === 'competencies' ? (
          <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle compétence</button>
        ) : (
          <button onClick={() => setShowEvalForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Évaluer</button>
        )}
      </div>

      <div className="flex bg-slate-100 rounded-xl p-1 max-w-xs">
        <button onClick={() => setTab('competencies')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'competencies' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Compétences</button>
        <button onClick={() => setTab('evaluations')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === 'evaluations' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Évaluations</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {tab === 'competencies' ? (
        filteredComp.length === 0 ? (
          <div className="empty-state card p-8"><Target className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucune compétence définie'}</p></div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredComp.map(c => (
              <div key={c.id} className="card p-5 hover:shadow-card transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center"><Target className="w-5 h-5" /></div>
                    <div>
                      <p className="font-display font-semibold text-slate-800">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.code || '—'} · {c.subject_name}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(c)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                {c.description && <p className="text-sm text-slate-500 mt-3">{c.description}</p>}
              </div>
            ))}
          </div>
        )
      ) : (
        evals.length === 0 ? (
          <div className="empty-state card p-8"><CheckCircle2 className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune évaluation enregistrée</p></div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Élève</th>
                    <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Compétence</th>
                    <th className="text-left px-4 py-3 font-semibold">Niveau</th>
                    <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {evals.map(e => {
                    const st = students.find(s => s.id === e.student_id)
                    const comp = competencies.find(c => c.id === e.competency_id)
                    const Icon = LEVEL_ICONS[e.level] ?? CheckCircle2
                    return (
                      <tr key={e.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}
                            <span className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{comp?.name ?? '—'}</td>
                        <td className="px-4 py-3"><span className={`badge ${LEVEL_TONES[e.level] ?? 'bg-slate-100 text-slate-600'} inline-flex items-center gap-1`}><Icon className="w-3 h-3" />{LEVEL_LABELS[e.level] ?? e.level}</span></td>
                        <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{formatDate(e.evaluation_date)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">{editing ? 'Modifier la compétence' : 'Nouvelle compétence'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Matière *</label>
                <select className="input" required value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div><label className="label">Code</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Ex. COMP-MATH-01" /></div>
              <div><label className="label">Nom *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Résoudre des équations du 1er degré" /></div>
              <div><label className="label">Description</label><textarea className="input min-h-[60px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEvalForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Évaluer une compétence</h3>
              <button onClick={() => setShowEvalForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Élève *</label>
                <select className="input" value={evalForm.student_id} onChange={e => setEvalForm({ ...evalForm, student_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div><label className="label">Compétence *</label>
                <select className="input" value={evalForm.competency_id} onChange={e => setEvalForm({ ...evalForm, competency_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {competencies.map(c => <option key={c.id} value={c.id}>{c.name} ({c.subject_name})</option>)}
                </select>
              </div>
              <div><label className="label">Niveau</label>
                <select className="input" value={evalForm.level} onChange={e => setEvalForm({ ...evalForm, level: e.target.value })}>
                  {Object.entries(LEVEL_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div><label className="label">Date</label><input type="date" className="input" value={evalForm.evaluation_date} onChange={e => setEvalForm({ ...evalForm, evaluation_date: e.target.value })} /></div>
              <div><label className="label">Commentaire</label><textarea className="input min-h-[60px]" value={evalForm.comment} onChange={e => setEvalForm({ ...evalForm, comment: e.target.value })} /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowEvalForm(false)} className="btn-ghost">Annuler</button>
                <button onClick={saveEval} disabled={saving || !evalForm.student_id || !evalForm.competency_id} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
