import { useState } from 'react'
import { useParentData } from '../lib/parentData'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatDate } from '../lib/format'
import { Clock, CheckCircle2, XCircle, Plus, X, Upload } from 'lucide-react'
import { AbsenceJustification } from '../lib/supabase'

export default function ParentAttendance() {
  const { user, school } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, childData, CURRENT_YEAR } = useParentData()
  const [showJustify, setShowJustify] = useState(false)
  const [justifications, setJustifications] = useState<AbsenceJustification[]>([])
  const [form, setForm] = useState({ reason: '', comment: '' })
  const [submitting, setSubmitting] = useState(false)
  const [selectedAbsenceId, setSelectedAbsenceId] = useState<string | null>(null)

  const child = kids.find(k => k.id === selectedChildId)
  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  const absences = childData?.attendance.filter(a => a.status === 'absent' || a.status === 'late') ?? []
  const unjustified = absences.filter(a => a.status === 'absent' && !a.note?.toLowerCase().includes('justif'))

  const loadJustifications = async () => {
    if (!user || !school) return
    const { data } = await supabase.from('absence_justifications').select('*').eq('parent_user_id', user.id).eq('student_id', child.id).order('created_at', { ascending: false })
    setJustifications((data ?? []) as AbsenceJustification[])
  }

  const openJustify = (absenceId?: string) => {
    setSelectedAbsenceId(absenceId ?? null)
    setShowJustify(true)
    setForm({ reason: '', comment: '' })
    loadJustifications()
  }

  const submitJustification = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !school || !form.reason) return
    setSubmitting(true)
    try {
      await supabase.from('absence_justifications').insert({
        school_id: school.id,
        parent_user_id: user.id,
        student_id: child.id,
        attendance_id: selectedAbsenceId,
        reason: form.reason,
        comment: form.comment || null,
        status: 'pending',
      })
      setShowJustify(false)
      setForm({ reason: '', comment: '' })
      loadJustifications()
    } finally {
      setSubmitting(false)
    }
  }

  const statusConfig = {
    absent: { label: 'Absence', icon: XCircle, color: 'bg-red-50 text-red-600', badge: 'bg-red-100 text-red-700' },
    late: { label: 'Retard', icon: Clock, color: 'bg-amber-50 text-amber-600', badge: 'bg-amber-100 text-amber-700' },
    present: { label: 'Présent', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', badge: 'bg-emerald-100 text-emerald-700' },
    justified: { label: 'Justifié', icon: CheckCircle2, color: 'bg-sky-50 text-sky-600', badge: 'bg-sky-100 text-sky-700' },
  }

  const justStatusConfig = {
    pending: { label: 'En attente', badge: 'bg-amber-100 text-amber-700' },
    accepted: { label: 'Acceptée', badge: 'bg-emerald-100 text-emerald-700' },
    refused: { label: 'Refusée', badge: 'bg-red-100 text-red-700' },
  }

  return (
    <div className="space-y-5">
      {/* Child selector */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button key={k.id} onClick={() => setSelectedChildId(k.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-300'}`}>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Présences & Retards</h1>
          <p className="text-sm text-slate-500">{child.first_name} {child.last_name}</p>
        </div>
        {unjustified.length > 0 && (
          <button onClick={() => openJustify()} className="btn-primary text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> Justifier une absence
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Absences</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{absences.filter(a => a.status === 'absent').length}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Retards</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{absences.filter(a => a.status === 'late').length}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Non justifiées</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{unjustified.length}</p>
        </div>
      </div>

      {/* Attendance list */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-sm">Historique des présences</h2>
        </div>
        {absences.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm text-slate-500">Aucune absence ou retard enregistré.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {absences.map(a => {
              const cfg = statusConfig[a.status as keyof typeof statusConfig] ?? statusConfig.absent
              return (
                <div key={a.id} className="flex items-center gap-3 p-4 hover:bg-slate-50/50">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.color}`}>
                    <cfg.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-800">{formatDate(a.attendance_date)}</p>
                      <span className={`badge text-[10px] ${cfg.badge}`}>{cfg.label}</span>
                    </div>
                    {a.note && <p className="text-xs text-slate-400 mt-0.5 truncate">{a.note}</p>}
                  </div>
                  {a.status === 'absent' && (
                    <button onClick={() => openJustify(a.id)} className="text-xs text-brand-600 font-medium hover:underline shrink-0">
                      Justifier
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Justifications */}
      {justifications.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-900 text-sm">Mes justifications d'absence</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {justifications.map(j => (
              <div key={j.id} className="p-4">
                <div className="flex items-start justify-between gap-3 mb-1">
                  <p className="text-sm font-medium text-slate-800">{j.reason}</p>
                  <span className={`badge text-[10px] shrink-0 ${(justStatusConfig[j.status as keyof typeof justStatusConfig] ?? justStatusConfig.pending).badge}`}>
                    {(justStatusConfig[j.status as keyof typeof justStatusConfig] ?? justStatusConfig.pending).label}
                  </span>
                </div>
                {j.comment && <p className="text-xs text-slate-500">{j.comment}</p>}
                {j.review_note && <p className="text-xs text-slate-400 mt-1 italic">Réponse: {j.review_note}</p>}
                <p className="text-[10px] text-slate-400 mt-1">{formatDate(j.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Justification modal */}
      {showJustify && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowJustify(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Justifier une absence</h2>
              <button onClick={() => setShowJustify(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={submitJustification} className="space-y-4">
              <div>
                <label className="label">Motif de l'absence</label>
                <select className="input" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required>
                  <option value="">Sélectionner un motif...</option>
                  <option value="Maladie">Maladie</option>
                  <option value="Rendez-vous médical">Rendez-vous médical</option>
                  <option value="Décès d'un proche">Décès d'un proche</option>
                  <option value="Événement familial">Événement familial</option>
                  <option value="Problème de transport">Problème de transport</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="label">Commentaire (optionnel)</label>
                <textarea className="input min-h-[80px] resize-y" value={form.comment} onChange={e => setForm(f => ({ ...f, comment: e.target.value }))} placeholder="Ajoutez des détails..." />
              </div>
              <div>
                <label className="label">Pièce justificative (optionnel)</label>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center cursor-pointer hover:border-brand-300 transition">
                  <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">Cliquez pour téléverser un document</p>
                </div>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Envoyer la justification'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
