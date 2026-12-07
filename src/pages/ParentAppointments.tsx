import { useState, useEffect } from 'react'
import { useAuth } from '../lib/auth'
import { useParentData } from '../lib/parentData'
import { supabase, ParentAppointment } from '../lib/supabase'
import { CalendarClock, Plus, X, Clock, Calendar, User } from 'lucide-react'
import { formatDate } from '../lib/format'

const STAFF_ROLES = [
  { value: 'teacher', label: 'Enseignant' },
  { value: 'principal_teacher', label: 'Professeur principal' },
  { value: 'surveillant', label: 'Surveillant général' },
  { value: 'director_studies', label: 'Directeur des études' },
  { value: 'direction', label: 'Direction' },
  { value: 'scolarite', label: 'Service de scolarité' },
]

const statusConfig: Record<string, { label: string; badge: string }> = {
  pending: { label: 'En attente', badge: 'bg-amber-100 text-amber-700' },
  accepted: { label: 'Accepté', badge: 'bg-emerald-100 text-emerald-700' },
  refused: { label: 'Refusé', badge: 'bg-red-100 text-red-700' },
  rescheduled: { label: 'Reporté', badge: 'bg-sky-100 text-sky-700' },
  completed: { label: 'Terminé', badge: 'bg-slate-100 text-slate-700' },
  cancelled: { label: 'Annulé', badge: 'bg-red-100 text-red-700' },
}

export default function ParentAppointments() {
  const { user, school } = useAuth()
  const { children: kids, selectedChildId } = useParentData()
  const [appointments, setAppointments] = useState<ParentAppointment[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ staff_role: '', requested_date: '', requested_time: '', motive: '', message: '' })
  const [submitting, setSubmitting] = useState(false)

  const child = kids.find(k => k.id === selectedChildId)

  const load = async () => {
    if (!user) return
    const { data } = await supabase.from('parent_appointments').select('*').eq('parent_user_id', user.id).order('created_at', { ascending: false })
    setAppointments((data ?? []) as ParentAppointment[])
  }

  useEffect(() => { load() }, [user])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !school || !form.staff_role || !form.motive) return
    setSubmitting(true)
    try {
      const staffRole = STAFF_ROLES.find(s => s.value === form.staff_role)
      await supabase.from('parent_appointments').insert({
        school_id: school.id,
        parent_user_id: user.id,
        student_id: child?.id ?? null,
        staff_role: form.staff_role,
        staff_name: staffRole?.label ?? form.staff_role,
        requested_date: form.requested_date || null,
        requested_time: form.requested_time || null,
        motive: form.motive,
        message: form.message || null,
        status: 'pending',
      })
      setForm({ staff_role: '', requested_date: '', requested_time: '', motive: '', message: '' })
      setShowForm(false)
      load()
    } finally {
      setSubmitting(false)
    }
  }

  const cancel = async (id: string) => {
    await supabase.from('parent_appointments').update({ status: 'cancelled' }).eq('id', id)
    load()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Rendez-vous</h1>
          <p className="text-sm text-slate-500">Demandez un rendez-vous avec le personnel de l'établissement</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Demander un RDV
        </button>
      </div>

      {appointments.length === 0 ? (
        <div className="card p-8 text-center">
          <CalendarClock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Aucun rendez-vous pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map(a => {
            const cfg = statusConfig[a.status] ?? statusConfig.pending
            return (
              <div key={a.id} className="card p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{a.staff_name || a.staff_role}</p>
                      <p className="text-xs text-slate-400">{a.motive}</p>
                    </div>
                  </div>
                  <span className={`badge text-[10px] shrink-0 ${cfg.badge}`}>{cfg.label}</span>
                </div>
                {a.message && <p className="text-xs text-slate-500 ml-13 mb-2">{a.message}</p>}
                <div className="flex items-center gap-4 text-xs text-slate-400 ml-13">
                  {a.requested_date && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(a.requested_date)}</span>}
                  {a.requested_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {a.requested_time}</span>}
                </div>
                {a.staff_response && (
                  <div className="mt-3 p-3 rounded-lg bg-slate-50">
                    <p className="text-xs text-slate-600"><span className="font-semibold">Réponse:</span> {a.staff_response}</p>
                  </div>
                )}
                {a.status === 'pending' && (
                  <button onClick={() => cancel(a.id)} className="text-xs text-red-500 hover:text-red-600 font-medium mt-2">
                    Annuler la demande
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Demander un rendez-vous</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              {child && (
                <div className="p-3 rounded-lg bg-brand-50 text-sm text-brand-700">
                  Pour: {child.first_name} {child.last_name} ({child.class_name})
                </div>
              )}
              <div>
                <label className="label">Personne à rencontrer</label>
                <select className="input" value={form.staff_role} onChange={e => setForm(f => ({ ...f, staff_role: e.target.value }))} required>
                  <option value="">Sélectionner...</option>
                  {STAFF_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Date souhaitée</label>
                  <input type="date" className="input" value={form.requested_date} onChange={e => setForm(f => ({ ...f, requested_date: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Heure souhaitée</label>
                  <input type="time" className="input" value={form.requested_time} onChange={e => setForm(f => ({ ...f, requested_time: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Motif</label>
                <input className="input" value={form.motive} onChange={e => setForm(f => ({ ...f, motive: e.target.value }))} placeholder="Ex: Discussion sur les résultats" required />
              </div>
              <div>
                <label className="label">Message (optionnel)</label>
                <textarea className="input min-h-[80px] resize-y" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Précisez votre demande..." />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Envoyer la demande'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
