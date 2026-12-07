import { useState, FormEvent } from 'react'
import { User, Lock, Loader2, Save, Check, Crown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { roleLabels, roleTones } from '../lib/permissions'

export default function Profile() {
  const { user, profile, role, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [savingName, setSavingName] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)

  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [savingPwd, setSavingPwd] = useState(false)
  const [pwdError, setPwdError] = useState('')
  const [pwdSaved, setPwdSaved] = useState(false)

  const saveName = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSavingName(true); setNameSaved(false)
    await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id)
    await refreshProfile()
    setSavingName(false); setNameSaved(true)
    setTimeout(() => setNameSaved(false), 3000)
  }

  const savePwd = async (e: FormEvent) => {
    e.preventDefault()
    setPwdError(''); setPwdSaved(false)
    if (newPwd.length < 6) { setPwdError('Le nouveau mot de passe doit faire au moins 6 caractères.'); return }
    if (newPwd !== confirmPwd) { setPwdError('Les mots de passe ne correspondent pas.'); return }
    setSavingPwd(true)
    const { error } = await supabase.auth.updateUser({ password: newPwd })
    setSavingPwd(false)
    if (error) { setPwdError(error.message); return }
    setNewPwd(''); setConfirmPwd(''); setPwdSaved(true)
    setTimeout(() => setPwdSaved(false), 3000)
  }

  const { isPremium, subscriptionPlan } = useAuth()
  const displayRole = role ?? 'parent'

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Mon profil</h1>
        <p className="text-slate-500 text-sm">Modifiez votre nom et votre mot de passe.</p>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg">
            {(fullName?.[0] ?? user?.email?.[0] ?? '?').toUpperCase()}
          </div>
          <div>
            <p className="font-display font-semibold text-slate-800">{fullName || 'Sans nom'}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <span className={`badge ${roleTones[displayRole]} mt-1`}>{roleLabels[displayRole]}</span>
            <span className={`badge mt-1 ml-1 inline-flex items-center gap-1 ${isPremium ? 'bg-accent-100 text-accent-700' : 'bg-brand-100 text-brand-700'}`}>
              {isPremium && <Crown className="w-3 h-3" />}
              {subscriptionPlan?.toUpperCase() ?? 'LITE'}
            </span>
          </div>
        </div>

        <form onSubmit={saveName} className="space-y-4">
          <div>
            <label className="label">Nom complet</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input className="input pl-10" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Votre nom" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={savingName} className="btn-primary">
              {savingName ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer
            </button>
            {nameSaved && <span className="text-sm text-success-600 flex items-center gap-1"><Check className="w-4 h-4" /> Enregistré</span>}
          </div>
        </form>
      </div>

      <div className="card p-5">
        <h3 className="font-display font-semibold text-slate-800 mb-4 flex items-center gap-2"><Lock className="w-5 h-5 text-brand-600" /> Changer le mot de passe</h3>
        <form onSubmit={savePwd} className="space-y-4">
          <div>
            <label className="label">Nouveau mot de passe</label>
            <input type="password" className="input" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="••••••••" required minLength={6} />
          </div>
          <div>
            <label className="label">Confirmer le mot de passe</label>
            <input type="password" className="input" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="•••••••••" required minLength={6} />
          </div>
          {pwdError && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{pwdError}</div>}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={savingPwd} className="btn-primary">
              {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Mettre à jour
            </button>
            {pwdSaved && <span className="text-sm text-success-600 flex items-center gap-1"><Check className="w-4 h-4" /> Mot de passe modifié</span>}
          </div>
        </form>
      </div>
    </div>
  )
}
