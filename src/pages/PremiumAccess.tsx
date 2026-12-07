import { Crown, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import WhatsAppSupport from '../components/WhatsAppSupport'

export default function PremiumAccess() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-accent-50 p-4 sm:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl items-center justify-center">
        <div className="card relative w-full overflow-hidden p-6 text-center sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent-100/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-40 w-40 rounded-full bg-brand-100/60 blur-3xl" />
          <div className="relative">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-50 text-accent-600 shadow-soft">
            <Crown className="h-8 w-8" />
          </div>
          <p className="page-kicker mt-5">ASSOUNGA SCOLAIRE PREMIUM</p>
          <h1 className="mx-auto mt-2 max-w-xl font-display text-2xl font-bold text-slate-900 sm:text-3xl">Passez à une gestion scolaire encore plus complète.</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-500">
            Passez à la version PREMIUM pour accéder à l’enseignement supérieur et à toutes les fonctionnalités avancées de gestion universitaire.
          </p>
          <div className="mt-7 grid gap-2 text-left sm:grid-cols-3">
            {['Gestion universitaire', 'Suivi administratif avancé', 'Accompagnement prioritaire'].map(item => (
              <div key={item} className="flex items-start gap-2 rounded-xl border border-slate-100 bg-white/80 p-3 text-xs font-medium text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/#premium" className="btn-primary">
              Découvrir PREMIUM <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="/#support" className="btn-ghost">Contacter l’assistance WhatsApp</a>
          </div>
          <div className="mt-8 border-t border-slate-100 pt-6 text-left">
            <p className="mb-3 text-sm font-semibold text-slate-800">Besoin d’informations ?</p>
            <WhatsAppSupport compact />
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}
