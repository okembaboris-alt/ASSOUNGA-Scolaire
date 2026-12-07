import { useState, FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, MessageCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import BrandLogo from '../components/BrandLogo'

function WhatsAppLine({ label, href }: { label: string; href: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
        <MessageCircle className="h-4 w-4 fill-current" strokeWidth={1.8} />
      </span>
      <span className="flex-1 text-sm font-semibold text-slate-800">{label}</span>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="shrink-0 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1fba59] transition"
      >
        Contacter
      </a>
    </div>
  )
}

function getAuthErrorMessage(err: any, mode: 'signin' | 'signup'): string {
  const msg = String(err?.message ?? '')
  const code = err?.code ?? msg
  if (code === 'EMAIL_ALREADY_REGISTERED') return 'Cette adresse e-mail a déjà un compte. Utilisez l\'onglet « Connexion » pour vous identifier.'
  if (code === 'EMAIL_CONFIRMATION_REQUIRED') return 'Compte créé. Consultez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.'
  if (code === 'PROFILE_CREATE_FAILED') return 'Votre compte a été créé, mais la création de votre profil a échoué. Elle sera complétée automatiquement à votre première connexion.'
  if (code === 'PASSWORD_TOO_SHORT') return 'Le mot de passe doit contenir au moins 6 caractères.'
  if (/rate.?limit|too many/i.test(msg)) return 'Trop de tentatives. Attendez quelques instants avant de réessayer.'
  if (/invalid login|email not confirmed/i.test(msg)) return mode === 'signup'
    ? 'Compte créé. Consultez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.'
    : 'E-mail ou mot de passe incorrect, ou adresse pas encore confirmée.'
  if (/password/i.test(msg) && mode === 'signup') return 'Le mot de passe doit contenir au moins 6 caractères.'
  if (/signed up|already registered|already exists/i.test(msg)) return 'Cette adresse e-mail a déjà un compte. Utilisez l\'onglet « Connexion » pour vous identifier.'
  return msg || 'Une erreur est survenue. Vérifiez votre connexion et réessayez.'
}

export default function Login() {
  const [searchParams] = useSearchParams()
  const [mode, setMode] = useState<'signin' | 'signup'>(() => searchParams.get('signup') === '1' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const nav = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (mode === 'signup') {
        if (password.length < 6) throw Object.assign(new Error('PASSWORD_TOO_SHORT'), { code: 'PASSWORD_TOO_SHORT' })

        // Une session déjà ouverte ne doit pas bloquer la création d'un nouveau compte :
        // on ferme la session locale (sans toucher aux données) avant l'inscription.
        const { data: currentSession } = await supabase.auth.getSession()
        if (currentSession.session) {
          const { error: sessionError } = await supabase.auth.signOut({ scope: 'local' })
          if (sessionError) throw sessionError
        }

        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        })
        if (signupError) throw signupError
        if (!data.user || data.user.identities?.length === 0) {
          throw Object.assign(new Error('EMAIL_ALREADY_REGISTERED'), { code: 'EMAIL_ALREADY_REGISTERED' })
        }
        if (!data.session) {
          throw Object.assign(new Error('EMAIL_CONFIRMATION_REQUIRED'), { code: 'EMAIL_CONFIRMATION_REQUIRED' })
        }

        const { error: profileError } = await supabase.from('profiles').upsert(
          { id: data.user.id, full_name: fullName.trim() },
          { onConflict: 'id' }
        )
        if (profileError) throw Object.assign(new Error('PROFILE_CREATE_FAILED'), { code: 'PROFILE_CREATE_FAILED' })

        nav('/app', { replace: true })
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        nav('/app', { replace: true })
      }
    } catch (err: any) {
      const code = err?.code ?? String(err?.message ?? '')
      if (code === 'EMAIL_CONFIRMATION_REQUIRED') {
        setNotice(getAuthErrorMessage(err, mode))
      } else {
        setError(getAuthErrorMessage(err, mode))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-brand-950 relative overflow-hidden border-r border-brand-900">
        <img src="/images/Image_ChatGPT_5_oct._2026,_23_46_32.png" alt="Élèves et enseignant en classe" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/75 to-brand-950/20" />
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-300 via-accent-400 to-brand-300" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <BrandLogo className="h-24 w-auto self-start" />
          <div>
            <span className="page-kicker text-brand-200">ASSOUNGA SCOLAIRE</span>
            <h2 className="font-display text-3xl font-bold leading-tight mt-2">Gérez votre établissement en toute simplicité</h2>
            <p className="text-white/75 mt-4 max-w-md">Élèves, paiements, bulletins, transport, cantine — tout est réuni dans une seule plateforme sécurisée.</p>
            <div className="mt-8 space-y-3">
              {[
                'Inscriptions et cartes scolaires avec QR code',
                'Paiements en FCFA, Mobile Money et banque',
                'Bulletins avec calcul automatique des moyennes',
                'Gestion du transport et de la cantine',
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-white/80">
                  <CheckCircle2 className="w-5 h-5 text-accent-300 shrink-0" />
                  {t}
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
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white shadow-card mb-4 overflow-hidden">
              <BrandLogo className="h-16 w-16" />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">ASSOUNGA</h1>
            <p className="text-slate-500 mt-1 text-sm">Gestion scolaire — Congo-Brazzaville</p>
          </div>

          <div className="card p-6 sm:p-8">
            <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
              <button onClick={() => setMode('signin')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${mode === 'signin' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Connexion</button>
              <button onClick={() => setMode('signup')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${mode === 'signup' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Créer un compte</button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="label">Nom complet</label>
                  <input className="input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Ex. Jean-Marc ASSOUNGA" required />
                </div>
              )}
              <div>
                <label className="label">Adresse e-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" className="input pl-10" value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@ecole.cg" required />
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
              {notice && <div className="text-sm text-success-700 bg-success-50 border border-success-200 rounded-lg px-3 py-2">{notice}</div>}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (mode === 'signin' ? 'Se connecter' : 'Créer mon compte')}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 text-center">Assistance & Support</p>
              <p className="text-xs text-slate-400 text-center mb-3">Besoin d'aide ? Contactez directement notre assistance sur WhatsApp.</p>
              <div className="space-y-2">
                <WhatsAppLine label="+242 064 396 275" href="https://wa.me/242064396275" />
                <WhatsAppLine label="+242 050 282 178" href="https://wa.me/242050282178" />
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            En continuant, vous acceptez nos conditions d'utilisation. <Link to="/" className="text-brand-600 hover:underline">Retour à l'accueil</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
