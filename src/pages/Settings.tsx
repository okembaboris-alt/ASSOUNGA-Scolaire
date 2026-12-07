import { useEffect, useState, FormEvent } from 'react'
import { Building2, Loader2, Check, Upload, Image as ImageIcon, Settings as SettingsIcon, Plus, X, Save, Crown } from 'lucide-react'
import { supabase, School, PedagogicalSettings } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { uploadLogo, getLogoUrl } from '../lib/logo'
import WhatsAppSupport from '../components/WhatsAppSupport'

const CURRENT_YEAR = '2026-2027'

export default function Settings() {
  const { user, refreshProfile } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [form, setForm] = useState<Omit<School, 'id' | 'owner_id' | 'created_at' | 'updated_at' | 'logo_path' | 'subscription_plan'>>({
    name: '', short_name: '', address: '', city: 'Brazzaville', country: 'Congo-Brazzaville',
    phone: '', email: '', primary_color: '#1d3263', secondary_color: '#e23b3b', currency: 'XAF',
  })

  const [pedago, setPedago] = useState<PedagogicalSettings | null>(null)
  const [pedagoForm, setPedagoForm] = useState({
    formula_type: 'simple' as 'simple' | 'weighted',
    devoir_pct: 40,
    composition_pct: 60,
    default_max_score: 20,
    allowed_max_scores: ['10', '20', '40', '100'] as string[],
    evaluation_types: ['Devoir 1', 'Devoir 2', 'Devoir 3', 'Devoir 4', 'Composition'] as string[],
    absence_behavior: 'skip' as 'zero' | 'skip',
  })
  const [savingPedago, setSavingPedago] = useState(false)
  const [pedagoSaved, setPedagoSaved] = useState(false)
  const [newEvalType, setNewEvalType] = useState('')
  const [newMaxScore, setNewMaxScore] = useState('')

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      if (s) {
        const sc = s as School
        setSchool(sc)
        setForm({
          name: sc.name, short_name: sc.short_name, address: sc.address, city: sc.city, country: sc.country,
          phone: sc.phone, email: sc.email, primary_color: sc.primary_color, secondary_color: sc.secondary_color, currency: sc.currency, // subscription_plan managed server-side
        })
        if (sc.logo_path) {
          const url = await getLogoUrl(sc.logo_path)
          setLogoUrl(url)
        }
        const { data: ps } = await supabase.from('pedagogical_settings')
          .select('*').eq('school_id', sc.id).eq('academic_year', CURRENT_YEAR)
          .is('class_name', null).is('level_name', null).maybeSingle()
        if (ps) {
          const p = ps as PedagogicalSettings
          setPedago(p)
          setPedagoForm({
            formula_type: p.formula_type,
            devoir_pct: p.devoir_pct,
            composition_pct: p.composition_pct,
            default_max_score: p.default_max_score,
            allowed_max_scores: p.allowed_max_scores,
            evaluation_types: p.evaluation_types,
            absence_behavior: p.absence_behavior,
          })
        }
      }
      setLoading(false)
    })()
  }, [user])

  const handleLogoUpload = async (file: File) => {
    if (!school) return
    setUploadingLogo(true)
    const path = await uploadLogo(school.id, file)
    if (path) {
      await supabase.from('schools').update({ logo_path: path, updated_at: new Date().toISOString() }).eq('id', school.id)
      const url = await getLogoUrl(path)
      setLogoUrl(url)
      setSchool({ ...school, logo_path: path })
    } else {
      setError('Impossible de téléverser le logo.')
    }
    setUploadingLogo(false)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSaving(true); setSaved(false); setError('')
    if (school) {
      const { error: updErr } = await supabase.from('schools').update({ ...form, updated_at: new Date().toISOString() }).eq('id', school.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
    } else {
      // owner_id est rempli par la base (DEFAULT auth.uid()) — jamais envoyé depuis l'application
      const { data, error: insErr } = await supabase.from('schools').insert({ ...form }).select().single()
      if (insErr) { setError(`Échec de la création de l'établissement : ${insErr.message}`); setSaving(false); return }
      setSchool(data as School)
      await refreshProfile()
    }
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const savePedago = async () => {
    if (!school) return
    setSavingPedago(true); setPedagoSaved(false)
    if (pedago) {
      const { error } = await supabase.from('pedagogical_settings').update({
        ...pedagoForm, updated_at: new Date().toISOString(),
      }).eq('id', pedago.id)
      if (error) { setError(error.message); setSavingPedago(false); return }
    } else {
      const { data, error } = await supabase.from('pedagogical_settings').insert({
        school_id: school.id,
        academic_year: CURRENT_YEAR,
        ...pedagoForm,
      }).select().maybeSingle()
      if (error) { setError(error.message); setSavingPedago(false); return }
      setPedago(data as PedagogicalSettings)
    }
    setSavingPedago(false); setPedagoSaved(true)
    setTimeout(() => setPedagoSaved(false), 2500)
  }

  const addEvalType = () => {
    if (!newEvalType.trim()) return
    setPedagoForm(f => ({ ...f, evaluation_types: [...f.evaluation_types, newEvalType.trim()] }))
    setNewEvalType('')
  }
  const removeEvalType = (idx: number) => {
    setPedagoForm(f => ({ ...f, evaluation_types: f.evaluation_types.filter((_, i) => i !== idx) }))
  }
  const addMaxScore = () => {
    if (!newMaxScore.trim()) return
    setPedagoForm(f => ({ ...f, allowed_max_scores: [...f.allowed_max_scores, newMaxScore.trim()] }))
    setNewMaxScore('')
  }
  const removeMaxScore = (idx: number) => {
    setPedagoForm(f => ({ ...f, allowed_max_scores: f.allowed_max_scores.filter((_, i) => i !== idx) }))
  }

  const { isPremium, subscriptionPlan } = useAuth()

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Établissement</h1>
        <p className="text-slate-500 text-sm">{school ? 'Modifier les informations de votre établissement' : 'Créez votre établissement pour démarrer'}</p>
      </div>

      {/* Plan badge */}
      {school && (
        <div className={`card p-4 flex items-center gap-4 ${isPremium ? 'border-accent-300 bg-accent-50/40' : 'border-brand-200 bg-brand-50/40'}`}>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isPremium ? 'bg-accent-100 text-accent-700' : 'bg-brand-100 text-brand-700'}`}>
            {isPremium ? <Crown className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Plan actuel</p>
            <p className="font-display font-bold text-slate-900 text-lg">ASSOUNGA SCOLAIRE {subscriptionPlan?.toUpperCase() ?? 'LITE'}</p>
            {!isPremium && (
              <p className="text-xs text-slate-500 mt-0.5">Passez à PREMIUM pour débloquer l'enseignement supérieur.</p>
            )}
          </div>
          {!isPremium && (
            <a href="https://wa.me/242064396275" target="_blank" rel="noreferrer"
              className="shrink-0 rounded-lg bg-accent-600 px-4 py-2 text-sm font-bold text-white hover:bg-accent-700 transition">
              Passer à PREMIUM
            </a>
          )}
        </div>
      )}

      {/* WhatsApp support for premium upgrade */}
      {school && !isPremium && (
        <div className="card p-5">
          <p className="text-sm font-semibold text-slate-800 mb-1">Découvrir ASSOUNGA SCOLAIRE PREMIUM</p>
          <p className="text-xs text-slate-500 mb-4">Contactez notre assistance WhatsApp pour passer à PREMIUM et accéder à l'enseignement supérieur.</p>
          <WhatsAppSupport compact />
        </div>
      )}

      <form onSubmit={save} className="card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><Building2 className="w-6 h-6" /></div>
          <div><p className="font-display font-semibold text-slate-800">Informations générales</p><p className="text-xs text-slate-400">Visibles sur vos reçus, bulletins et cartes scolaires</p></div>
        </div>

        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="w-20 h-20 rounded-xl object-contain border border-slate-200 bg-white p-1" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-brand-50 text-brand-300 flex items-center justify-center"><ImageIcon className="w-8 h-8" /></div>
          )}
          <div>
            <label className="label">Logo de l'établissement</label>
            <p className="text-xs text-slate-400 mb-2">Affiché sur les bulletins, cartes scolaires et reçus de paiement</p>
            <label className="btn-ghost cursor-pointer">
              {uploadingLogo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {uploadingLogo ? 'Chargement…' : 'Téléverser un logo'}
              <input type="file" accept="image/*" className="hidden" disabled={!school || uploadingLogo} onChange={e => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f) }} />
            </label>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="label">Nom de l'établissement *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Groupe scolaire Lumumba" /></div>
          <div><label className="label">Sigle / Abréviation</label><input className="input" value={form.short_name} onChange={e => setForm({ ...form, short_name: e.target.value })} placeholder="GSL" /></div>
          <div className="sm:col-span-2"><label className="label">Adresse</label><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Av. de l'Indépendance, Brazzaville" /></div>
          <div><label className="label">Ville</label><input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">Pays</label><input className="input" value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} /></div>
          <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+242 06 000 00 00" /></div>
          <div><label className="label">E-mail</label><input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="contact@ecole.cg" /></div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2">
          <div><label className="label">Couleur principale</label><div className="flex items-center gap-2"><input type="color" className="h-10 w-14 rounded-lg border border-slate-200" value={form.primary_color} onChange={e => setForm({ ...form, primary_color: e.target.value })} /><span className="text-sm text-slate-500">{form.primary_color}</span></div></div>
          <div><label className="label">Couleur secondaire</label><div className="flex items-center gap-2"><input type="color" className="h-10 w-14 rounded-lg border border-slate-200" value={form.secondary_color} onChange={e => setForm({ ...form, secondary_color: e.target.value })} /><span className="text-sm text-slate-500">{form.secondary_color}</span></div></div>
          <div><label className="label">Devise</label><select className="input" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}><option value="XAF">FCFA (XAF)</option><option value="USD">USD</option><option value="EUR">EUR</option></select></div>
        </div>

        {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
        {saved && <div className="text-sm text-success-700 bg-success-50 border border-success-200 rounded-lg px-3 py-2 flex items-center gap-2"><Check className="w-4 h-4" /> Enregistré avec succès.</div>}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null} {school ? "Mettre à jour" : "Créer l'établissement"}</button>
        </div>
      </form>

      {/* Paramètres pédagogiques */}
      {school && (
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><SettingsIcon className="w-6 h-6" /></div>
            <div><p className="font-display font-semibold text-slate-800">Paramètres pédagogiques</p><p className="text-xs text-slate-400">Formules de calcul, types d'évaluations et barèmes — {CURRENT_YEAR}</p></div>
          </div>

          <div>
            <label className="label">Formule de calcul de la moyenne matière</label>
            <div className="grid sm:grid-cols-2 gap-3 mt-2">
              <button type="button" onClick={() => setPedagoForm(f => ({ ...f, formula_type: 'simple' }))} className={`rounded-xl border p-4 text-left transition ${pedagoForm.formula_type === 'simple' ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <p className="font-medium text-slate-800 text-sm">Option A : Simple</p>
                <p className="text-xs text-slate-500 mt-1">Moyenne matière = (Moyenne des devoirs + Composition) / 2</p>
              </button>
              <button type="button" onClick={() => setPedagoForm(f => ({ ...f, formula_type: 'weighted' }))} className={`rounded-xl border p-4 text-left transition ${pedagoForm.formula_type === 'weighted' ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <p className="font-medium text-slate-800 text-sm">Option B : Pondérée</p>
                <p className="text-xs text-slate-500 mt-1">Moyenne matière = (Devoirs × %d + Composition × %c)</p>
              </button>
            </div>
          </div>

          {pedagoForm.formula_type === 'weighted' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Poids des devoirs (%)</label>
                <input type="number" min="0" max="100" className="input" value={pedagoForm.devoir_pct} onChange={e => setPedagoForm(f => ({ ...f, devoir_pct: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="label">Poids de la composition (%)</label>
                <input type="number" min="0" max="100" className="input" value={pedagoForm.composition_pct} onChange={e => setPedagoForm(f => ({ ...f, composition_pct: Number(e.target.value) }))} />
              </div>
              {pedagoForm.devoir_pct + pedagoForm.composition_pct !== 100 && (
                <p className="sm:col-span-2 text-xs text-warning-600">Attention : la somme des pourcentages doit être égale à 100% (actuellement {pedagoForm.devoir_pct + pedagoForm.composition_pct}%).</p>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Barème par défaut</label>
              <select className="input" value={pedagoForm.default_max_score} onChange={e => setPedagoForm(f => ({ ...f, default_max_score: Number(e.target.value) }))}>
                {pedagoForm.allowed_max_scores.map(ms => <option key={ms} value={Number(ms)}>{ms}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Comportement en cas d'absence</label>
              <select className="input" value={pedagoForm.absence_behavior} onChange={e => setPedagoForm(f => ({ ...f, absence_behavior: e.target.value as 'zero' | 'skip' }))}>
                <option value="skip">Ignorer (ne compte pas dans la moyenne)</option>
                <option value="zero">Compter comme zéro</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Barèmes autorisés</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {pedagoForm.allowed_max_scores.map((ms, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700">
                  /{ms}
                  <button type="button" onClick={() => removeMaxScore(i)} className="text-slate-400 hover:text-danger-600"><X className="w-3.5 h-3.5" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input className="input flex-1" placeholder="Ajouter un barème (ex. 50)" value={newMaxScore} onChange={e => setNewMaxScore(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addMaxScore() } }} />
              <button type="button" onClick={addMaxScore} className="btn-ghost"><Plus className="w-4 h-4" /> Ajouter</button>
            </div>
          </div>

          <div>
            <label className="label">Types d'évaluations autorisés</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {pedagoForm.evaluation_types.map((et, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-sm text-brand-700">
                  {et}
                  <button type="button" onClick={() => removeEvalType(i)} className="text-brand-400 hover:text-danger-600"><X className="w-3.5 h-3.5" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input className="input flex-1" placeholder="Ajouter un type (ex. Interrogation)" value={newEvalType} onChange={e => setNewEvalType(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addEvalType() } }} />
              <button type="button" onClick={addEvalType} className="btn-ghost"><Plus className="w-4 h-4" /> Ajouter</button>
            </div>
            <p className="text-xs text-slate-400 mt-2">Le type "Composition" est automatiquement reconnu dans les calculs. Tous les autres types sont traités comme des devoirs.</p>
          </div>

          {pedagoSaved && <div className="text-sm text-success-700 bg-success-50 border border-success-200 rounded-lg px-3 py-2 flex items-center gap-2"><Check className="w-4 h-4" /> Paramètres pédagogiques enregistrés.</div>}

          <div className="flex justify-end">
            <button type="button" onClick={savePedago} disabled={savingPedago} className="btn-primary">{savingPedago ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer les paramètres</button>
          </div>
        </div>
      )}
    </div>
  )
}
