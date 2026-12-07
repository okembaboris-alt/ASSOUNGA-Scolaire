import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Trash2, X, Gavel, Loader2, CalendarDays, Users } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Council = {
  id: string; school_id: string; class_name: string; term: string;
  council_date: string; president: string | null; decisions: string | null; remarks: string | null
}
type CouncilDecision = {
  id: string; council_id: string; student_id: string; decision: string; appreciation: string | null; remarks: string | null
}

const TERM_LABELS: Record<string, string> = { T1: 'Trimestre 1', T2: 'Trimestre 2', T3: 'Trimestre 3' }
const DECISION_LABELS: Record<string, string> = {
  pass: 'Passe', fail: 'Redouble', warning: 'Avertissement', praise: 'Félicitations', orientation: 'Orientation', retake: 'Rattrapage'
}
const DECISION_TONES: Record<string, string> = {
  pass: 'bg-success-100 text-success-700', fail: 'bg-danger-100 text-danger-700',
  warning: 'bg-warning-100 text-warning-700', praise: 'bg-accent-100 text-accent-700',
  orientation: 'bg-info-100 text-info-700', retake: 'bg-warning-100 text-warning-700'
}

export default function ClassCouncil() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [councils, setCouncils] = useState<Council[]>([])
  const [decisions, setDecisions] = useState<CouncilDecision[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<{ name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ class_name: '', term: 'T1', council_date: new Date().toISOString().slice(0, 10), president: '', decisions: '', remarks: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedCouncil, setSelectedCouncil] = useState<Council | null>(null)
  const [decisionForm, setDecisionForm] = useState<Record<string, { decision: string; appreciation: string; remarks: string }>>({})

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [cRes, dRes, stRes, clsRes] = await Promise.all([
      supabase.from('class_councils').select('*').eq('school_id', s.id).order('council_date', { ascending: false }),
      supabase.from('class_council_decisions').select('*').eq('school_id', s.id),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('classes').select('name').eq('school_id', s.id).order('name'),
    ])
    setCouncils(cRes.data as Council[] ?? [])
    setDecisions(dRes.data as CouncilDecision[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setClasses(clsRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = councils.filter(c => `${c.class_name} ${c.term}`.toLowerCase().includes(q.toLowerCase()))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school || !form.class_name) return
    setSaving(true); setError('')
    const { error: er } = await supabase.from('class_councils').insert({
      school_id: school.id, class_name: form.class_name, term: form.term, council_date: form.council_date,
      president: form.president || null, decisions: form.decisions || null, remarks: form.remarks || null
    })
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowForm(false); setForm({ class_name: '', term: 'T1', council_date: new Date().toISOString().slice(0, 10), president: '', decisions: '', remarks: '' }); load()
  }

  const remove = async (c: Council) => {
    if (!confirm('Supprimer ce conseil de classe ?')) return
    await supabase.from('class_councils').delete().eq('id', c.id)
    load()
  }

  const openCouncil = async (c: Council) => {
    setSelectedCouncil(c)
    const classStudents = students.filter(s => s.class_name === c.class_name)
    const existingDecs = decisions.filter(d => d.council_id === c.id)
    const map: Record<string, { decision: string; appreciation: string; remarks: string }> = {}
    classStudents.forEach(s => {
      const existing = existingDecs.find(d => d.student_id === s.id)
      map[s.id] = { decision: existing?.decision ?? 'pass', appreciation: existing?.appreciation ?? '', remarks: existing?.remarks ?? '' }
    })
    setDecisionForm(map)
  }

  const classStudents = selectedCouncil ? students.filter(s => s.class_name === selectedCouncil.class_name) : []

  const saveDecision = async (studentId: string) => {
    if (!school || !selectedCouncil) return
    const d = decisionForm[studentId]
    if (!d) return
    const existing = decisions.find(dec => dec.council_id === selectedCouncil.id && dec.student_id === studentId)
    if (existing) {
      await supabase.from('class_council_decisions').update({ decision: d.decision, appreciation: d.appreciation || null, remarks: d.remarks || null, updated_at: new Date().toISOString() }).eq('id', existing.id)
    } else {
      await supabase.from('class_council_decisions').insert({ school_id: school.id, council_id: selectedCouncil.id, student_id: studentId, decision: d.decision, appreciation: d.appreciation || null, remarks: d.remarks || null })
    }
  }

  const saveAllDecisions = async () => {
    for (const studentId of Object.keys(decisionForm)) { await saveDecision(studentId) }
    await load()
    setSelectedCouncil(null)
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  if (selectedCouncil) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Conseil — {selectedCouncil.class_name}</h1>
            <p className="text-slate-500 text-sm">{TERM_LABELS[selectedCouncil.term]} · {formatDate(selectedCouncil.council_date)}</p>
          </div>
          <button onClick={() => setSelectedCouncil(null)} className="btn-ghost">Retour</button>
        </div>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Élève</th>
                  <th className="text-left px-4 py-3 font-semibold">Décision</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Appréciation</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Remarques</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map(s => (
                  <tr key={s.id} className="border-t border-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {s.photo_url ? <img src={s.photo_url} alt={s.first_name} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{initials(s.first_name, s.last_name)}</div>}
                        <span className="font-medium text-slate-800">{s.first_name} {s.last_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select className="input max-w-[140px]" value={decisionForm[s.id]?.decision ?? 'pass'} onChange={e => setDecisionForm({ ...decisionForm, [s.id]: { ...decisionForm[s.id], decision: e.target.value } })}>
                        {Object.entries(DECISION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <input className="input max-w-[200px]" value={decisionForm[s.id]?.appreciation ?? ''} onChange={e => setDecisionForm({ ...decisionForm, [s.id]: { ...decisionForm[s.id], appreciation: e.target.value } })} placeholder="Très bien, bien…" />
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <input className="input max-w-[200px]" value={decisionForm[s.id]?.remarks ?? ''} onChange={e => setDecisionForm({ ...decisionForm, [s.id]: { ...decisionForm[s.id], remarks: e.target.value } })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <button onClick={saveAllDecisions} className="btn-primary">Enregistrer les décisions</button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Conseil de classe</h1>
          <p className="text-slate-500 text-sm">{councils.length} conseil(s) · {school.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau conseil</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card p-8"><Gavel className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun conseil de classe programmé'}</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(c => {
            const classDecs = decisions.filter(d => d.council_id === c.id)
            return (
              <div key={c.id} className="card p-5 hover:shadow-card transition-shadow cursor-pointer" onClick={() => openCouncil(c)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><Gavel className="w-5 h-5" /></div>
                    <div>
                      <p className="font-display font-semibold text-slate-800">{c.class_name}</p>
                      <p className="text-xs text-slate-400">{TERM_LABELS[c.term]} · {formatDate(c.council_date)}</p>
                    </div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); remove(c) }} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                </div>
                {c.president && <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Président : {c.president}</p>}
                <p className="text-xs text-slate-400 mt-2">{classDecs.length} décision(s) enregistrée(s)</p>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Nouveau conseil de classe</h3>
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
                <div><label className="label">Trimestre</label>
                  <select className="input" value={form.term} onChange={e => setForm({ ...form, term: e.target.value })}>
                    {Object.entries(TERM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="label">Date du conseil</label><input type="date" className="input" value={form.council_date} onChange={e => setForm({ ...form, council_date: e.target.value })} /></div>
              <div><label className="label">Président</label><input className="input" value={form.president} onChange={e => setForm({ ...form, president: e.target.value })} placeholder="Nom du président" /></div>
              <div><label className="label">Décisions générales</label><textarea className="input min-h-[60px]" value={form.decisions} onChange={e => setForm({ ...form, decisions: e.target.value })} /></div>
              <div><label className="label">Remarques</label><textarea className="input min-h-[60px]" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} /></div>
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
