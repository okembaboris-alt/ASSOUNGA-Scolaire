import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Award, Plus, X, FileText, Printer } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type Program = { id: string; name: string }
type Diploma = {
  id: string; student_id: string; diploma_name: string; diploma_number: string;
  issuance_date: string | null; mention: string; program_id: string | null
}

export default function HigherDiplomas() {
  const { user } = useAuth()
  const [diplomas, setDiplomas] = useState<Diploma[]>([])
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [dRes, sRes, pRes] = await Promise.all([
      supabase.from('diplomas').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id),
      supabase.from('programs').select('id, name').eq('school_id', school.id),
    ])
    setDiplomas(dRes.data ?? [])
    setStudents(sRes.data ?? [])
    setPrograms(pRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const num = `DIP-${Date.now().toString().slice(-6)}`
    const { error: e } = await supabase.from('diplomas').insert({
      school_id: schoolId,
      student_id: form.student_id,
      diploma_name: form.diploma_name,
      program_id: form.program_id || null,
      diploma_number: num,
      issuance_date: form.issuance_date || null,
      mention: form.mention ?? '',
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce diplôme ?')) return
    await supabase.from('diplomas').delete().eq('id', id)
    load()
  }

  const [certStudent, setCertStudent] = useState<string>('')
  const [certType, setCertType] = useState<'attestation' | 'certificate'>('attestation')
  const [showCert, setShowCert] = useState(false)

  const printCertificate = () => {
    const s = students.find(st => st.id === certStudent)
    if (!s) return
    const w = window.open('', '_blank')
    if (!w) return
    const title = certType === 'attestation' ? 'ATTESTATION DE SCOLARITÉ' : 'CERTIFICAT DE RÉUSSITE'
    w.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>
      body{font-family:Georgia,serif;padding:60px;max-width:800px;margin:auto;color:#1e293b}
      h1{text-align:center;font-size:28px;color:#1d4e89;margin-bottom:10px;text-transform:uppercase}
      .line{border-bottom:3px solid #1d4e89;width:120px;margin:0 auto 30px}
      .body{font-size:18px;line-height:2;text-align:justify;margin:40px 0}
      .name{font-size:24px;font-weight:bold;text-align:center;margin:20px 0;color:#1d4e89}
      .footer{margin-top:60px;display:flex;justify-content:space-between}
      .sig{text-align:center;font-size:14px;color:#64748b}
      .sig-line{border-bottom:1px solid #94a3b8;width:200px;margin-bottom:5px;height:30px}
      .stamp{text-align:center;margin-top:20px;font-size:12px;color:#94a3b8}
    </style></head><body>
      <h1>${title}</h1><div class="line"></div>
      <div class="body">
        <p>Je soussigné(e), Directeur de l'établissement, certifie que :</p>
        <div class="name">${s.first_name} ${s.last_name}</div>
        <p>Matricule: <strong>${s.matricule}</strong></p>
        <p>est régulièrement ${certType === 'attestation' ? 'inscrit(e) dans notre établissement pour l\'année académique en cours' : 'inscrit(e) et a réussi son parcours académique'}.</p>
        <p>En foi de quoi, la présente ${certType === 'attestation' ? 'attestation' : 'certificat'} est délivrée pour servir et valoir ce que de droit.</p>
      </div>
      <div class="footer">
        <div class="sig"><div class="sig-line"></div>Fait à ___________, le ${new Date().toLocaleDateString('fr-FR')}</div>
        <div class="sig"><div class="sig-line"></div>Le Directeur</div>
      </div>
      <div class="stamp">Document généré par ASSOUNGA SCOLAIRE</div>
    </body></html>`)
    w.document.close()
    w.print()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div><span className="page-kicker">Enseignement supérieur</span><h1 className="page-heading mt-1">Diplômes</h1><p className="text-sm text-slate-500 mt-1">{diplomas.length} diplôme(s) délivré(s)</p></div>
        <div className="flex gap-2">
          <button onClick={() => { setError(''); setCertStudent(''); setShowCert(true) }} className="btn-ghost"><FileText className="w-4 h-4" /> Attestation</button>
          <button onClick={() => { setError(''); setForm({ student_id: '', diploma_name: '', program_id: '', issuance_date: '', mention: '' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau diplôme</button>
        </div>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {diplomas.length === 0 ? (
        <div className="empty-state card p-8"><Award className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun diplôme délivré</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {diplomas.map(d => {
            const s = students.find(st => st.id === d.student_id)
            const p = programs.find(pp => pp.id === d.program_id)
            return (
              <div key={d.id} className="card p-5">
                <div className="w-10 h-10 rounded-lg bg-gold-50 text-gold-600 flex items-center justify-center mb-3"><Award className="w-5 h-5" /></div>
                <p className="font-display font-bold text-slate-900">{d.diploma_name}</p>
                <p className="text-sm text-slate-500 mt-1">{s ? `${s.first_name} ${s.last_name}` : '—'}</p>
                <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                  <p className="font-mono">N° {d.diploma_number}</p>
                  {p && <p>Filière: {p.name}</p>}
                  {d.issuance_date && <p>Délivré le: {d.issuance_date}</p>}
                  {d.mention && <p className="font-semibold text-slate-700">Mention: {d.mention}</p>}
                </div>
                <button onClick={() => remove(d.id)} className="btn-danger text-xs px-2 py-1 mt-3">Supprimer</button>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouveau diplôme</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Diplôme</label><input className="input" placeholder="Licence en Informatique" value={form.diploma_name} onChange={e => setForm({ ...form, diploma_name: e.target.value })} /></div>
              <div><label className="label">Filière</label><select className="input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}><option value="">—</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div><label className="label">Date de délivrance</label><input type="date" className="input" value={form.issuance_date} onChange={e => setForm({ ...form, issuance_date: e.target.value })} /></div>
              <div><label className="label">Mention</label><input className="input" placeholder="Très bien" value={form.mention} onChange={e => setForm({ ...form, mention: e.target.value })} /></div>
              <button onClick={save} disabled={saving || !form.student_id || !form.diploma_name} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Délivrer'}</button>
            </div>
          </div>
        </div>
      )}
      {showCert && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowCert(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Attestation / Certificat</h3><button onClick={() => setShowCert(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div><label className="label">Étudiant</label><select className="input" value={certStudent} onChange={e => setCertStudent(e.target.value)}><option value="">—</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule})</option>)}</select></div>
              <div><label className="label">Type de document</label><select className="input" value={certType} onChange={e => setCertType(e.target.value as 'attestation' | 'certificate')}><option value="attestation">Attestation de scolarité</option><option value="certificate">Certificat de réussite</option></select></div>
              <button onClick={printCertificate} disabled={!certStudent} className="btn-primary w-full"><Printer className="w-4 h-4" /> Imprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
