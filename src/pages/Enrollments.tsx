import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, Loader2, Trash2, Check, FileText, FileDown, UserPlus, Clock, CheckCircle2, XCircle } from 'lucide-react'
import { supabase, School, Enrollment, Student } from '../lib/supabase'
import { makeEnrollmentRepo, makeStudentRepo, cacheAllForSchool } from '../lib/repository'
import type { LocalEnrollment } from '../lib/localdb'
import { useAuth } from '../lib/auth'
import { formatDate, formatXAF } from '../lib/format'

const emptyForm: Omit<LocalEnrollment, 'id' | 'school_id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty' | 'enrollment_number' | 'status'> = {
  academic_year: '2026-2027',
  enrollment_type: 'Nouvelle',
  first_name: '', last_name: '', registration_number: '', gender: 'F',
  birth_date: null, birth_place: '', nationality: '', address: '', phone: '',
  requested_class: '', previous_class: '', previous_school: '', previous_year: '',
  regime: 'Externat',
  father_name: '', father_profession: '', father_phone: '', father_address: '',
  mother_name: '', mother_profession: '', mother_phone: '', mother_address: '',
  emergency_name: '', emergency_relation: '', emergency_phone: '', emergency_address: '',
  registration_fee: 0, tuition_fee: 0, amount_paid: 0,
  payment_method: 'Espèces', payment_reference: '',
  documents: [], notes: '',
}

const statusLabel = (s: string) => s === 'pending' ? 'En attente' : s === 'approved' ? 'Approuvé' : s === 'rejected' ? 'Rejeté' : 'Converti'
const statusTone = (s: string) => s === 'pending' ? 'bg-warning-100 text-warning-700' : s === 'approved' ? 'bg-success-100 text-success-700' : s === 'rejected' ? 'bg-danger-100 text-danger-700' : 'bg-brand-100 text-brand-700'
const statusIcon = (s: string) => s === 'pending' ? Clock : s === 'approved' ? CheckCircle2 : s === 'rejected' ? XCircle : UserPlus

const genNumber = () => 'INS-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase()

export default function Enrollments() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [enrollments, setEnrollments] = useState<LocalEnrollment[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [viewing, setViewing] = useState<LocalEnrollment | null>(null)

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    await cacheAllForSchool(s.id)
    setEnrollments(await makeEnrollmentRepo().list(s.id))
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = enrollments.filter(e =>
    `${e.first_name} ${e.last_name} ${e.enrollment_number} ${e.requested_class}`.toLowerCase().includes(q.toLowerCase())
  )

  const counts = {
    total: enrollments.length,
    pending: enrollments.filter(e => e.status === 'pending').length,
    approved: enrollments.filter(e => e.status === 'approved').length,
    converted: enrollments.filter(e => e.status === 'converted').length,
  }

  const openNew = () => { setForm(emptyForm); setError(''); setShowForm(true) }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const enrollmentNumber = genNumber()
    try {
      await makeEnrollmentRepo().insert({
        ...form,
        school_id: school.id,
        enrollment_number: enrollmentNumber,
        status: 'pending',
        birth_date: form.birth_date || null,
      } as any)
      setError(''); setSaving(false); setShowForm(false); load()
    } catch (err: any) {
      setError(err?.message ?? "Une erreur est survenue lors de l'enregistrement.")
      setSaving(false)
    }
  }

  const updateStatus = async (e: LocalEnrollment, status: Enrollment['status']) => {
    try {
      await makeEnrollmentRepo().update(e.id, { status, updated_at: new Date().toISOString() })
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la mise à jour.')
    }
  }

  const convertToStudent = async (e: LocalEnrollment) => {
    if (!school) return
    if (!confirm(`Convertir l'inscription de ${e.first_name} ${e.last_name} en élève ?`)) return
    const studentData = {
      registration_number: e.registration_number || e.enrollment_number,
      first_name: e.first_name, last_name: e.last_name, gender: e.gender,
      birth_date: e.birth_date, class_name: e.requested_class, level_name: '',
      status: 'active' as const, guardian_name: e.father_name || e.mother_name || e.emergency_name,
      guardian_phone: e.father_phone || e.mother_phone || e.emergency_phone,
      photo_url: null,
    }
    try {
      await makeStudentRepo().insert({ ...studentData, school_id: school.id })
      await makeEnrollmentRepo().update(e.id, { status: 'converted', updated_at: new Date().toISOString() })
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la conversion.')
    }
  }

  const remove = async (e: LocalEnrollment) => {
    if (!confirm(`Supprimer l'inscription de ${e.first_name} ${e.last_name} ?`)) return
    try {
      await makeEnrollmentRepo().remove(e.id)
      load()
    } catch (err: any) {
      setError(err?.message ?? 'Erreur lors de la suppression.')
    }
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="page-kicker">Admissions</p>
          <h1 className="page-heading mt-0.5">Inscriptions</h1>
          <p className="text-slate-500 text-sm mt-1">{counts.total} demande(s) · {counts.pending} en attente · {counts.approved} approuvée(s)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/documents/inscription/Fiche_inscription_scolaire_ASSOUNGA_2026_2027.pdf" target="_blank" rel="noreferrer" className="btn-ghost"><FileDown className="w-4 h-4" /> Modèle de fiche</a>
          <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle inscription</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><FileText className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Total demandes</p><p className="font-display text-lg font-bold text-slate-900">{counts.total}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-warning-50 text-warning-600 flex items-center justify-center"><Clock className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">En attente</p><p className="font-display text-lg font-bold text-slate-900">{counts.pending}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-success-50 text-success-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Approuvées</p><p className="font-display text-lg font-bold text-slate-900">{counts.approved}</p></div>
        <div className="stat-card min-h-[100px]"><div className="w-8 h-8 rounded-lg bg-info-50 text-info-600 flex items-center justify-center"><UserPlus className="w-4 h-4" /></div><p className="text-[11px] text-slate-500 font-medium mt-2">Converties</p><p className="font-display text-lg font-bold text-slate-900">{counts.converted}</p></div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher par nom, numéro, classe…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Élève</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">N° inscription</th>
                <th className="text-left px-4 py-3 font-semibold">Classe</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Type</th>
                <th className="text-center px-4 py-3 font-semibold">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-slate-400 py-10">Aucune inscription.</td></tr>
              ) : filtered.map(e => {
                const Icon = statusIcon(e.status)
                return (
                  <tr key={e.id} className="border-t border-slate-100 hover:bg-brand-50/30">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{e.first_name} {e.last_name}</p>
                      <p className="text-xs text-slate-400">{e.birth_date ? formatDate(e.birth_date) : '—'} · {e.gender === 'F' ? 'Fille' : e.gender === 'M' ? 'Garçon' : 'Autre'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-700 hidden sm:table-cell">{e.enrollment_number}</td>
                    <td className="px-4 py-3 text-slate-600">{e.requested_class || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{e.enrollment_type}</td>
                    <td className="px-4 py-3 text-center"><span className={`badge ${statusTone(e.status)} inline-flex items-center gap-1`}><Icon className="w-3 h-3" /> {statusLabel(e.status)}</span></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => setViewing(e)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Voir"><FileText className="w-4 h-4" /></button>
                        {e.status === 'pending' && <button onClick={() => updateStatus(e, 'approved')} className="p-1.5 rounded-lg hover:bg-success-50 text-success-600" title="Approuver"><Check className="w-4 h-4" /></button>}
                        {e.status === 'approved' && <button onClick={() => convertToStudent(e)} className="p-1.5 rounded-lg hover:bg-info-50 text-info-600" title="Convertir en élève"><UserPlus className="w-4 h-4" /></button>}
                        {e.status !== 'rejected' && e.status !== 'converted' && <button onClick={() => updateStatus(e, 'rejected')} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600" title="Rejeter"><XCircle className="w-4 h-4" /></button>}
                        <button onClick={() => remove(e)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="font-display font-semibold text-slate-800">Nouvelle inscription</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 flex-1 mx-4">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-6">
              <section>
                <h4 className="section-title mb-3">Identité de l'élève</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Prénom *</label><input className="input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                  <div><label className="label">Nom *</label><input className="input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
                  <div><label className="label">Sexe</label><select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as any })}><option value="F">Fille</option><option value="M">Garçon</option><option value="X">Autre</option></select></div>
                  <div><label className="label">Date de naissance</label><input type="date" className="input" value={form.birth_date ?? ''} onChange={e => setForm({ ...form, birth_date: e.target.value || null })} /></div>
                  <div><label className="label">Lieu de naissance</label><input className="input" value={form.birth_place} onChange={e => setForm({ ...form, birth_place: e.target.value })} /></div>
                  <div><label className="label">Nationalité</label><input className="input" value={form.nationality} onChange={e => setForm({ ...form, nationality: e.target.value })} /></div>
                  <div><label className="label">Matricule</label><input className="input" value={form.registration_number} onChange={e => setForm({ ...form, registration_number: e.target.value })} /></div>
                  <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="label">Adresse</label><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Scolarité demandée</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Classe demandée *</label><input className="input" required value={form.requested_class} onChange={e => setForm({ ...form, requested_class: e.target.value })} placeholder="6ème A" /></div>
                  <div><label className="label">Type d'inscription</label><select className="input" value={form.enrollment_type} onChange={e => setForm({ ...form, enrollment_type: e.target.value as any })}><option value="Nouvelle">Nouvelle</option><option value="Réinscription">Réinscription</option></select></div>
                  <div><label className="label">Régime</label><select className="input" value={form.regime} onChange={e => setForm({ ...form, regime: e.target.value as any })}><option value="Externat">Externat</option><option value="Internat">Internat</option></select></div>
                  <div><label className="label">Année scolaire</label><input className="input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Établissement précédent</h4>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div><label className="label">École précédente</label><input className="input" value={form.previous_school} onChange={e => setForm({ ...form, previous_school: e.target.value })} /></div>
                  <div><label className="label">Classe précédente</label><input className="input" value={form.previous_class} onChange={e => setForm({ ...form, previous_class: e.target.value })} /></div>
                  <div><label className="label">Année précédente</label><input className="input" value={form.previous_year} onChange={e => setForm({ ...form, previous_year: e.target.value })} placeholder="2025-2026" /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Père</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Nom et prénom</label><input className="input" value={form.father_name} onChange={e => setForm({ ...form, father_name: e.target.value })} /></div>
                  <div><label className="label">Profession</label><input className="input" value={form.father_profession} onChange={e => setForm({ ...form, father_profession: e.target.value })} /></div>
                  <div><label className="label">Téléphone</label><input className="input" value={form.father_phone} onChange={e => setForm({ ...form, father_phone: e.target.value })} /></div>
                  <div><label className="label">Adresse</label><input className="input" value={form.father_address} onChange={e => setForm({ ...form, father_address: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Mère</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Nom et prénom</label><input className="input" value={form.mother_name} onChange={e => setForm({ ...form, mother_name: e.target.value })} /></div>
                  <div><label className="label">Profession</label><input className="input" value={form.mother_profession} onChange={e => setForm({ ...form, mother_profession: e.target.value })} /></div>
                  <div><label className="label">Téléphone</label><input className="input" value={form.mother_phone} onChange={e => setForm({ ...form, mother_phone: e.target.value })} /></div>
                  <div><label className="label">Adresse</label><input className="input" value={form.mother_address} onChange={e => setForm({ ...form, mother_address: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Contact d'urgence</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Nom</label><input className="input" value={form.emergency_name} onChange={e => setForm({ ...form, emergency_name: e.target.value })} /></div>
                  <div><label className="label">Lien de parenté</label><input className="input" value={form.emergency_relation} onChange={e => setForm({ ...form, emergency_relation: e.target.value })} /></div>
                  <div><label className="label">Téléphone</label><input className="input" value={form.emergency_phone} onChange={e => setForm({ ...form, emergency_phone: e.target.value })} /></div>
                  <div><label className="label">Adresse</label><input className="input" value={form.emergency_address} onChange={e => setForm({ ...form, emergency_address: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <h4 className="section-title mb-3">Informations financières</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><label className="label">Frais d'inscription (FCFA)</label><input type="number" className="input" value={form.registration_fee} onChange={e => setForm({ ...form, registration_fee: parseInt(e.target.value) || 0 })} /></div>
                  <div><label className="label">Scolarité (FCFA)</label><input type="number" className="input" value={form.tuition_fee} onChange={e => setForm({ ...form, tuition_fee: parseInt(e.target.value) || 0 })} /></div>
                  <div><label className="label">Montant versé (FCFA)</label><input type="number" className="input" value={form.amount_paid} onChange={e => setForm({ ...form, amount_paid: parseInt(e.target.value) || 0 })} /></div>
                  <div><label className="label">Méthode de paiement</label><select className="input" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as any })}><option value="Espèces">Espèces</option><option value="Mobile Money">Mobile Money</option><option value="Banque">Banque</option><option value="Carte">Carte</option></select></div>
                  <div className="sm:col-span-2"><label className="label">Référence de paiement</label><input className="input" value={form.payment_reference} onChange={e => setForm({ ...form, payment_reference: e.target.value })} /></div>
                </div>
              </section>

              <section>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                  <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Enregistrer l'inscription</button>
                </div>
              </section>
            </form>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">Détails de l'inscription</h3>
              <button onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg font-bold text-slate-900">{viewing.first_name} {viewing.last_name}</p>
                  <p className="text-sm text-slate-500">{viewing.enrollment_number} · {viewing.enrollment_type}</p>
                </div>
                <span className={`badge ${statusTone(viewing.status)}`}>{statusLabel(viewing.status)}</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm bg-slate-50 rounded-lg p-4">
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Classe demandée</span><span className="font-semibold text-slate-800">{viewing.requested_class || '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Date de naissance</span><span className="font-semibold text-slate-800">{viewing.birth_date ? formatDate(viewing.birth_date) : '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Lieu de naissance</span><span className="font-semibold text-slate-800">{viewing.birth_place || '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Nationalité</span><span className="font-semibold text-slate-800">{viewing.nationality || '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Régime</span><span className="font-semibold text-slate-800">{viewing.regime}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Téléphone</span><span className="font-semibold text-slate-800">{viewing.phone || '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">École précédente</span><span className="font-semibold text-slate-800">{viewing.previous_school || '—'}</span></div>
                <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Année précédente</span><span className="font-semibold text-slate-800">{viewing.previous_year || '—'}</span></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="card p-4 bg-slate-50"><p className="text-xs font-bold text-brand-700 uppercase mb-2">Père</p><p className="text-sm text-slate-600">{viewing.father_name || '—'}</p><p className="text-xs text-slate-400">{viewing.father_profession} · {viewing.father_phone}</p></div>
                <div className="card p-4 bg-slate-50"><p className="text-xs font-bold text-brand-700 uppercase mb-2">Mère</p><p className="text-sm text-slate-600">{viewing.mother_name || '—'}</p><p className="text-xs text-slate-400">{viewing.mother_profession} · {viewing.mother_phone}</p></div>
              </div>
              <div className="card p-4 bg-slate-50"><p className="text-xs font-bold text-brand-700 uppercase mb-2">Contact d'urgence</p><p className="text-sm text-slate-600">{viewing.emergency_name || '—'} ({viewing.emergency_relation})</p><p className="text-xs text-slate-400">{viewing.emergency_phone} · {viewing.emergency_address}</p></div>
              <div className="card p-4 bg-slate-50">
                <p className="text-xs font-bold text-brand-700 uppercase mb-2">Finances</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-slate-400">Inscription :</span> <span className="font-semibold text-slate-800">{viewing.registration_fee} FCFA</span></div>
                  <div><span className="text-slate-400">Scolarité :</span> <span className="font-semibold text-slate-800">{viewing.tuition_fee} FCFA</span></div>
                  <div><span className="text-slate-400">Versé :</span> <span className="font-semibold text-success-600">{formatXAF(viewing.amount_paid)}</span></div>
                  <div><span className="text-slate-400">Méthode :</span> <span className="font-semibold text-slate-800">{viewing.payment_method}</span></div>
                </div>
              </div>
              {viewing.notes && <div className="card p-4 bg-slate-50"><p className="text-xs font-bold text-brand-700 uppercase mb-2">Notes</p><p className="text-sm text-slate-600">{viewing.notes}</p></div>}
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {viewing.status === 'pending' && <button onClick={() => { updateStatus(viewing, 'approved'); setViewing(null) }} className="btn-primary"><Check className="w-4 h-4" /> Approuver</button>}
                {viewing.status === 'approved' && <button onClick={() => { convertToStudent(viewing); setViewing(null) }} className="btn-primary"><UserPlus className="w-4 h-4" /> Convertir en élève</button>}
                {viewing.status !== 'rejected' && viewing.status !== 'converted' && <button onClick={() => { updateStatus(viewing, 'rejected'); setViewing(null) }} className="btn-ghost text-danger-600"><XCircle className="w-4 h-4" /> Rejeter</button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
