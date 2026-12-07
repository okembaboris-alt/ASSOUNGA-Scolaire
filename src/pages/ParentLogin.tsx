import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowLeft, GraduationCap, ShieldCheck, Heart } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function ParentLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const nav = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      nav('/parent')
    } catch (err: any) {
      setError(err.message ?? 'Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e: FormEvent) => {
    e.preventDefault()
    if (!email) { setError('Veuillez saisir votre email'); return }
    setLoading(true)
    setError('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/parent` })
      if (error) throw error
      setResetSent(true)
    } catch (err: any) {
      setError(err.message ?? 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  if (showReset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-accent-50 p-4">
        <div className="w-full max-w-md">
          <div className="card p-8">
            <button onClick={() => setShowReset(false)} className="flex items-center gap-1 text-sm text-slate-400 hover:text-brand-600 mb-6">
              <ArrowLeft className="w-4 h-4" /> Retour
            </button>
            <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">Mot de passe oublié</h1>
            <p className="text-sm text-slate-500 mb-6">Saisissez votre email pour recevoir un lien de réinitialisation.</p>
            {resetSent ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3"><ShieldCheck className="w-6 h-6" /></div>
                <p className="text-sm font-medium text-slate-800">Email envoyé !</p>
                <p className="text-xs text-slate-500 mt-1">Vérifiez votre boîte de réception.</p>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="label">Adresse e-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" className="input pl-10" value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@email.com" required />
                  </div>
                </div>
                {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Envoyer le lien'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-brand-950 relative overflow-hidden">
        <img src="/images/Image_ChatGPT_5_oct._2026,_23_46_32.png" alt="Élèves et enseignant en classe" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/75 to-brand-950/20" />
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-300 via-accent-500 to-accent-300" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center font-bold text-lg">A</div>
            <div>
              <p className="font-display text-xl font-bold">ASSOUNGA</p>
              <p className="text-xs text-brand-300">Portail Parent</p>
            </div>
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight">Suivez la scolarité de vos enfants</h2>
            <p className="text-white/75 mt-4 max-w-md">Notes, bulletins, absences, emploi du temps, paiements — toutes les informations importantes en un seul endroit.</p>
            <div className="mt-8 space-y-3">
              {[
                { icon: GraduationCap, text: 'Notes et bulletins en temps réel' },
                { icon: Heart, text: 'Présences et justifications d\'absence' },
                { icon: ShieldCheck, text: 'Données sécurisées et confidentielles' },
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-white/80">
                  <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-sm"><t.icon className="w-4 h-4 text-accent-300" /></div>
                  {t.text}
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-white/55">© {new Date().getFullYear()} ASSOUNGA — Brazzaville, République du Congo</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-brand-50 via-white to-accent-50">
        <div className="w-full max-w-md animate-fade-in">
          <div className="text-center mb-8 lg:hidden">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-600 text-white shadow-card mb-4 font-bold text-xl">A</div>
            <h1 className="font-display text-2xl font-bold text-slate-900">ASSOUNGA</h1>
            <p className="text-slate-500 mt-1 text-sm">Portail Parent</p>
          </div>

          <div className="card p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900 mb-1">Connexion Parent</h2>
            <p className="text-sm text-slate-500 mb-6">Accédez à l'espace de suivi de vos enfants</p>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label">Adresse e-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" className="input pl-10" value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@email.com" required />
                </div>
              </div>
              <div>
                <label className="label">Mot de passe</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type={showPwd ? 'text' : 'password'} className="input pl-10 pr-10" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
                  <button type="button" onClick={() => setShowPwd(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Se connecter'}
              </button>

              <button type="button" onClick={() => setShowReset(true)} className="w-full text-sm text-brand-600 hover:text-brand-700 font-medium text-center">
                Mot de passe oublié ?
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-400">
                Vous n'avez pas de compte ? Contactez l'établissement de votre enfant pour recevoir une invitation.
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            <Link to="/" className="text-brand-600 hover:underline">Retour à l'accueil</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
