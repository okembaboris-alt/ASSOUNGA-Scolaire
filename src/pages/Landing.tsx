import { Link } from 'react-router-dom'
import {
  Users, Wallet, CalendarCheck, ShieldCheck, BarChart3, ArrowRight, CheckCircle2,
  Layers, GraduationCap, IdCard, Bus, Utensils, ClipboardList, MessageSquare, Receipt,
  Crown, Sparkles, Heart, PlayCircle,
} from 'lucide-react'
import BrandLogo from '../components/BrandLogo'

/* Official WhatsApp glyph (simplified path) */
function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.001 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.6 4.47 1.73 6.4L3.2 28.8l6.55-1.71a12.74 12.74 0 0 0 6.25 1.6h.01c7.06 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.63-3.75-9.05A12.72 12.72 0 0 0 16 3.2zm0 23.04h-.01a10.6 10.6 0 0 1-5.4-1.48l-.39-.23-3.89 1.02 1.04-3.79-.25-.39a10.58 10.58 0 0 1-1.62-5.65c0-5.85 4.76-10.61 10.62-10.61 2.84 0 5.5 1.11 7.51 3.12a10.54 10.54 0 0 1 3.11 7.5c0 5.85-4.76 10.61-10.62 10.61zm5.82-7.94c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.57-.94-.84-1.58-1.88-1.76-2.2-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.71-.97-2.34-.26-.62-.52-.54-.71-.55l-.61-.01c-.21 0-.56.08-.85.4-.29.32-1.11 1.08-1.11 2.64 0 1.56 1.14 3.07 1.3 3.28.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.14-1.51.26-.74.26-1.38.19-1.51-.07-.13-.27-.21-.59-.37z" />
    </svg>
  )
}

function WhatsAppButton({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#25D366] hover:shadow-card w-full"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition group-hover:scale-110 group-hover:shadow-lg">
        <WhatsAppIcon className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#25D366]">WhatsApp</p>
        <p className="text-sm font-bold text-slate-800">{label}</p>
      </div>
      <span className="shrink-0 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition group-hover:bg-[#1fba59]">
        Contacter
      </span>
    </a>
  )
}

const liteFeatures = [
  'Maternelle, Primaire, Collège, Lycée',
  'Gestion des élèves & inscriptions',
  'Notes, évaluations et bulletins',
  'Paiements en FCFA',
  'Absences & emplois du temps',
  'Gestion administrative complète',
]

const premiumFeatures = [
  'Tout le contenu LITE inclus',
  'Enseignement supérieur (Université, Institut)',
  'Facultés, Départements, Filières',
  'Licence, Master, Doctorat',
  'Semestres, Unités d\'enseignement, Crédits',
  'Délibérations & Relevés de notes',
  'Gestion universitaire avancée',
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandLogo className="h-12 w-auto" />
          </div>
          <nav className="hidden lg:flex items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="hover:text-brand-600 transition">Fonctionnalités</a>
            <a href="#plans" className="hover:text-brand-600 transition">Tarifs</a>
            <a href="#support" className="hover:text-brand-600 transition">À propos</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="btn-ghost text-sm shrink-0">Se connecter</Link>
            <Link to="/login?signup=1" className="btn-primary text-sm shrink-0">Démarrer</Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-white via-brand-50/50 to-accent-50/70">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-accent-200/25 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:pb-28 lg:pt-20">
          <div className="animate-fade-in lg:pl-3">
            <span className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" /> Édition Congo-Brazzaville
            </span>
            <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.04] tracking-[-0.045em] text-slate-950 sm:text-5xl lg:text-[4.35rem]">
              La gestion scolaire enfin <span className="text-brand-600">simple, fiable</span> et <span className="text-accent-600">accessible.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              ASSOUNGA centralise élèves, paiements, présences, notes, bulletins et administration dans une seule interface pensée pour les établissements congolais.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login?signup=1" className="btn-primary px-6 py-3.5 text-base shadow-lg shadow-brand-200/50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-300/50">
                Créer mon établissement <ArrowRight className="h-5 w-5" />
              </Link>
              <a href="#features" className="btn-ghost px-6 py-3.5 text-base">
                <PlayCircle className="h-5 w-5 text-brand-600" /> Voir une démo
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-500" /> Sans installation</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-500" /> Données sécurisées</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-500" /> Paiements en FCFA</span>
            </div>
          </div>

          <div className="relative animate-scale-in lg:-mr-10">
            <div className="relative min-h-[390px] overflow-hidden rounded-[2rem] bg-brand-950 shadow-[0_32px_80px_-32px_rgba(10,34,62,0.55)] ring-1 ring-white/60 sm:min-h-[520px] lg:min-h-[620px]">
              <img
                src="/images/Image_ChatGPT_5_oct._2026,_23_46_32.png"
                alt="Élèves africains accompagnés par leur enseignant en classe"
                className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-950/45 via-brand-950/5 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 sm:bottom-7 sm:left-7 sm:right-7">
                <div className="rounded-2xl border border-white/25 bg-white/90 px-4 py-3 shadow-xl backdrop-blur-md sm:px-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-500">Une seule interface</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 sm:text-base">Tout votre établissement, au même endroit.</p>
                </div>
                <div className="hidden rounded-2xl border border-white/20 bg-brand-950/75 px-4 py-3 text-right text-white shadow-xl backdrop-blur-md sm:block">
                  <p className="text-2xl font-extrabold leading-none">360°</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-100">Pilotage scolaire</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Micro-copy strip */}
      <div className="border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm font-medium text-slate-500 text-center">
          <span>Moins de paperasse. Plus de contrôle.</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span className="hidden sm:inline">Gagnez du temps dans la gestion quotidienne de votre école.</span>
          <span className="hidden md:inline text-slate-300">•</span>
          <span className="hidden md:inline">Centralisez élèves, enseignants, notes et paiements en un seul endroit.</span>
        </div>
      </div>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="page-kicker">Pourquoi ASSOUNGA</span>
          <h2 className="font-display text-3xl font-bold text-slate-900 mt-2">Tout ce dont votre établissement a besoin</h2>
          <p className="text-slate-500 mt-3">Des modules pensés pour le quotidien des secrétariats, directeurs et comptables.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: Users, title: 'Élèves & classes', desc: 'Fiches complètes, inscriptions, transferts, photos, tuteurs.' },
            { icon: Wallet, title: 'Paiements & scolarité', desc: 'Reçus en FCFA, Mobile Money, banque, suivi des impayés.' },
            { icon: CalendarCheck, title: 'Présences', desc: 'Appel rapide par classe, justifications, statistiques.' },
            { icon: BarChart3, title: 'Bulletins & notes', desc: 'Calcul automatique des moyennes et rangs par trimestre.' },
            { icon: ShieldCheck, title: 'Sécurité des données', desc: 'Chaque établissement ne voit que ses propres données.' },
            { icon: Layers, title: 'Multi-niveaux', desc: 'Maternelle, primaire, secondaire et supérieur.' },
          ].map((f, i) => (
            <div key={i} className="card p-5 hover:shadow-card hover:border-brand-200 transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                <f.icon className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-slate-900">{f.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULES */}
      <section className="bg-slate-50 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="page-kicker">Modules complets</span>
            <h2 className="font-display text-3xl font-bold text-slate-900 mt-2">Une suite complète pour votre établissement</h2>
            <p className="text-slate-500 mt-3">Du bureau du directeur à la cantine, tout est intégré.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: GraduationCap, label: 'Inscriptions', desc: "Dossiers d'admission complets" },
              { icon: IdCard, label: 'Cartes scolaires', desc: 'Génération et impression QR code' },
              { icon: ClipboardList, label: 'Notes & bulletins', desc: 'Calcul des moyennes et rangs' },
              { icon: Bus, label: 'Transport', desc: 'Itinéraires, chauffeurs, tarifs' },
              { icon: Utensils, label: 'Cantine', desc: 'Menus, tickets, fréquentation' },
              { icon: Receipt, label: 'Comptabilité', desc: 'Recettes, dépenses, reçus' },
              { icon: MessageSquare, label: 'Communications', desc: 'Messages et annonces' },
              { icon: ShieldCheck, label: 'Rôles & accès', desc: 'Directeur, secrétaire, comptable' },
            ].map((m, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200/60 p-4 hover:border-brand-300 hover:shadow-soft transition-all">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                  <m.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-semibold text-slate-900 text-sm">{m.label}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLANS LITE / PREMIUM */}
      <section id="plans" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="page-kicker">Choisissez votre plan</span>
          <h2 className="font-display text-3xl font-bold text-slate-900 mt-2">LITE ou PREMIUM — selon vos besoins</h2>
          <p className="text-slate-500 mt-3">Deux versions pensées pour tous les établissements du Congo.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* LITE */}
          <div className="card p-6 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm">L</div>
              <div>
                <p className="font-display font-bold text-slate-900">ASSOUNGA SCOLAIRE</p>
                <span className="badge bg-brand-100 text-brand-700 text-xs">LITE</span>
              </div>
            </div>
            <p className="text-sm text-slate-500 mb-5">La gestion scolaire essentielle de la maternelle au secondaire.</p>
            <ul className="space-y-2.5 flex-1 mb-6">
              {liteFeatures.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/login?signup=1" className="btn-ghost w-full text-center justify-center">Commencer avec LITE</Link>
          </div>

          {/* PREMIUM */}
          <div className="relative card p-6 flex flex-col border-accent-300 ring-2 ring-accent-200 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-500 via-accent-400 to-accent-500" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-accent-100 text-accent-700 flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-slate-900">ASSOUNGA SCOLAIRE</p>
                <span className="badge bg-accent-100 text-accent-700 text-xs">PREMIUM</span>
              </div>
            </div>
            <p className="text-sm text-slate-500 mb-5">La solution complète pour les établissements allant jusqu'à l'enseignement supérieur.</p>
            <ul className="space-y-2.5 flex-1 mb-6">
              {premiumFeatures.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-accent-600 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <a href="https://wa.me/242064396275" target="_blank" rel="noreferrer" className="btn-primary w-full text-center justify-center">
              Découvrir PREMIUM <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* POLITIQUE */}
      <section className="bg-brand-900 text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-400 via-accent-500 to-accent-400" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-10">
            <span className="badge bg-brand-700 text-brand-200 mb-3 px-3 py-1">POLITIQUE ASSOUNGA SCOLAIRE</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-2">LITE et PREMIUM — quelle différence ?</h2>
          </div>
          <div className="max-w-3xl mx-auto space-y-4 text-brand-100 text-sm leading-7">
            <p>
              ASSOUNGA SCOLAIRE propose une version <strong className="text-white">LITE</strong> destinée à la gestion des établissements de la maternelle au secondaire.
            </p>
            <p>
              Les fonctionnalités liées à l'enseignement supérieur sont réservées à la version <strong className="text-white">PREMIUM</strong>.
            </p>
            <p>
              Avec ASSOUNGA SCOLAIRE PREMIUM, votre établissement conserve toutes les fonctionnalités de la version LITE et bénéficie en plus d'une plateforme complète dédiée à l'enseignement supérieur.
            </p>
          </div>
          <div className="mt-8 text-center">
            <Link to="/login?signup=1" className="btn-accent px-6 py-3 text-base">Créer mon établissement <ArrowRight className="w-5 h-5" /></Link>
          </div>
        </div>
      </section>

      {/* CONFIDENCE PHRASE */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Heart className="w-5 h-5 text-brand-400" />
        </div>
        <p className="font-display text-lg sm:text-xl font-semibold text-slate-800 leading-relaxed max-w-2xl mx-auto">
          ASSOUNGA SCOLAIRE accompagne votre établissement vers une gestion plus simple, plus rapide et plus organisée.
        </p>
        <p className="mt-2 text-sm text-slate-500">Une solution pensée pour simplifier la gestion quotidienne des établissements scolaires.</p>
      </section>

      {/* CONTACT / WHATSAPP — premium section at bottom */}
      <section id="support" className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-accent-50 border-t border-slate-100">
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#25D366]/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center mb-10">
            <span className="page-kicker">Contact & Assistance</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2">Parlons de votre établissement</h2>
            <p className="text-slate-500 mt-3 text-sm max-w-lg mx-auto">
              Une question ? Besoin d'une démonstration ? Notre équipe est disponible sur WhatsApp pour vous accompagner dans la découverte et l'utilisation d'ASSOUNGA SCOLAIRE.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 max-w-xl mx-auto">
            <WhatsAppButton label="+242 064 396 275" href="https://wa.me/242064396275" />
            <WhatsAppButton label="+242 050 282 178" href="https://wa.me/242050282178" />
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">
            Besoin d'aide ? Contactez directement notre assistance sur WhatsApp.
          </p>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} ASSOUNGA Gestion scolaire — Brazzaville, République du Congo.
      </footer>
    </div>
  )
}
