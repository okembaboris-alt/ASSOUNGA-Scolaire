import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { FlaskConical, Save } from 'lucide-react'

type AcademicSettings = {
  id?: string;
  grading_scale: number; pass_threshold: number; retake_threshold: number;
  matricule_prefix: string; matricule_format: string; next_sequence: number;
  number_of_semesters: number; ranking_enabled: boolean;
  validation_rule: string; min_credits_to_pass: number
}

export default function HigherSettings() {
  const { user } = useAuth()
  const [settings, setSettings] = useState<AcademicSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const { data } = await supabase.from('academic_settings').select('*').eq('school_id', school.id).maybeSingle()
    if (data) {
      setSettings(data)
    } else {
      setSettings({
        grading_scale: 20, pass_threshold: 10, retake_threshold: 8,
        matricule_prefix: 'ASS', matricule_format: '{PREFIX}-{YEAR}-{SEQ}',
        next_sequence: 1, number_of_semesters: 2, ranking_enabled: true,
        validation_rule: 'credits', min_credits_to_pass: 180,
      })
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError(''); setSuccess(false)
    if (!schoolId || !settings) { setSaving(false); return }
    if (settings.id) {
      const { error: e } = await supabase.from('academic_settings').update({
        grading_scale: settings.grading_scale,
        pass_threshold: settings.pass_threshold,
        retake_threshold: settings.retake_threshold,
        matricule_prefix: settings.matricule_prefix,
        matricule_format: settings.matricule_format,
        number_of_semesters: settings.number_of_semesters,
        ranking_enabled: settings.ranking_enabled,
        validation_rule: settings.validation_rule,
        min_credits_to_pass: settings.min_credits_to_pass,
      }).eq('id', settings.id)
      if (e) setError(e.message); else setSuccess(true)
    } else {
      const { error: e } = await supabase.from('academic_settings').insert({
        school_id: schoolId,
        grading_scale: settings.grading_scale,
        pass_threshold: settings.pass_threshold,
        retake_threshold: settings.retake_threshold,
        matricule_prefix: settings.matricule_prefix,
        matricule_format: settings.matricule_format,
        next_sequence: settings.next_sequence,
        number_of_semesters: settings.number_of_semesters,
        ranking_enabled: settings.ranking_enabled,
        validation_rule: settings.validation_rule,
        min_credits_to_pass: settings.min_credits_to_pass,
      })
      if (e) setError(e.message); else { setSuccess(true); load() }
    }
    setSaving(false)
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>
  if (!settings) return <div className="empty-state card p-8"><FlaskConical className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun établissement configuré</p></div>

  const upd = (key: keyof AcademicSettings, val: any) => setSettings({ ...settings, [key]: val })

  return (
    <div className="space-y-6">
      <div>
        <span className="page-kicker">Enseignement supérieur</span>
        <h1 className="page-heading mt-1">Paramètres académiques</h1>
        <p className="text-sm text-slate-500 mt-1">Configurez les règles académiques de votre établissement</p>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}
      {success && <div className="card p-3 border-success-200 bg-success-50 text-sm text-success-700">Paramètres enregistrés</div>}

      <div className="card p-6 space-y-6">
        <div>
          <h3 className="section-title mb-4">Notation</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className="label">Barème</label><input type="number" className="input" value={settings.grading_scale} onChange={e => upd('grading_scale', parseFloat(e.target.value))} /></div>
            <div><label className="label">Seuil de réussite</label><input type="number" step="0.5" className="input" value={settings.pass_threshold} onChange={e => upd('pass_threshold', parseFloat(e.target.value))} /></div>
            <div><label className="label">Seuil de rattrapage</label><input type="number" step="0.5" className="input" value={settings.retake_threshold} onChange={e => upd('retake_threshold', parseFloat(e.target.value))} /></div>
          </div>
        </div>

        <div>
          <h3 className="section-title mb-4">Matricule</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Préfixe</label><input className="input" value={settings.matricule_prefix} onChange={e => upd('matricule_prefix', e.target.value)} /></div>
            <div><label className="label">Format</label><input className="input font-mono" value={settings.matricule_format} onChange={e => upd('matricule_format', e.target.value)} /></div>
          </div>
          <p className="text-xs text-slate-400 mt-2">Variables disponibles: {'{PREFIX}, {YEAR}, {SEQ}'}</p>
        </div>

        <div>
          <h3 className="section-title mb-4">Organisation</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className="label">Nombre de semestres</label><select className="input" value={settings.number_of_semesters} onChange={e => upd('number_of_semesters', parseInt(e.target.value))}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></div>
            <div><label className="label">Règle de validation</label><select className="input" value={settings.validation_rule} onChange={e => upd('validation_rule', e.target.value)}><option value="credits">Par crédits</option><option value="average">Par moyenne</option><option value="both">Les deux</option></select></div>
            <div><label className="label">Crédits min. pour valider</label><input type="number" className="input" value={settings.min_credits_to_pass} onChange={e => upd('min_credits_to_pass', parseInt(e.target.value))} /></div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settings.ranking_enabled} onChange={e => upd('ranking_enabled', e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
              <span className="text-sm text-slate-700">Activer le classement des étudiants</span>
            </label>
          </div>
        </div>

        <button onClick={save} disabled={saving} className="btn-primary"><Save className="w-4 h-4" /> {saving ? 'Enregistrement…' : 'Enregistrer les paramètres'}</button>
      </div>
    </div>
  )
}
