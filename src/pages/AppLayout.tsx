import { ReactNode, useState, useEffect } from 'react'
import { NavLink, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard, Users, Wallet, CalendarCheck, ClipboardList, FileText,
  LogOut, Menu, X, Building2, UserCog, CalendarDays, Mail, UsersRound,
  UserCircle, Bus, Utensils, Receipt, IdCard, Search, Bell, GraduationCap,
  ChevronDown, Plus, HelpCircle, Settings, ShieldCheck, BookOpen, TrendingUp,
  UserPlus, Printer, Megaphone, Layers, BarChart3, Trophy,
  GraduationCap as GradCap, BookMarked, Award, FlaskConical, School, FileSpreadsheet,
  ScrollText, CalendarRange, DoorOpen, Briefcase, RefreshCw,
  WifiOff, CloudOff,
  NotebookPen, ClipboardCheck, Target, UserSearch, ShieldAlert, Gavel,
  Users2, ArrowLeftRight,
  Coins, Receipt as ReceiptIcon, AlertTriangle, BookMarked as BookIcon, Stethoscope, Backpack, Ticket,
  Fingerprint, Calculator,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { can as canLegacy, roleLabels, roleTones } from '../lib/permissions'
import { supabase } from '../lib/supabase'
import { getLogoUrl } from '../lib/logo'
import { useOnlineStatus } from '../lib/offline'
import SyncStatusBadge from '../components/SyncStatusBadge'
import OfflineSimulatorToggle from '../components/OfflineSimulatorToggle'
import BrandLogo from '../components/BrandLogo'
import { ModuleKey, PermissionAction } from '../lib/rbac'

type NavItem = { to: string; label: string; icon: any; end: boolean; action: string; module?: ModuleKey; perm?: PermissionAction; badge?: string; premium?: boolean }
type NavGroup = { title: string; items: NavItem[] }

const navGroups: NavGroup[] = [
  {
    title: '',
    items: [
      { to: '/app', label: 'Tableau de bord', icon: LayoutDashboard, end: true, action: 'view' },
    ],
  },
  {
    title: 'Scolarité',
    items: [
      { to: '/app/students', label: 'Élèves', icon: Users, end: false, action: 'students', module: 'students', perm: 'view' },
      { to: '/app/enrollments', label: 'Inscriptions', icon: GraduationCap, end: false, action: 'students', module: 'enrollments', perm: 'view' },
      { to: '/app/cards', label: 'Cartes scolaires', icon: IdCard, end: false, action: 'cards', module: 'students', perm: 'view' },
      { to: '/app/teachers', label: 'Enseignants', icon: UserCog, end: false, action: 'teachers', module: 'teachers', perm: 'view' },
      { to: '/app/classes', label: 'Classes & Matières', icon: Layers, end: false, action: 'view', module: 'classes', perm: 'view' },
      { to: '/app/guardians', label: 'Parents & Tuteurs', icon: Users2, end: false, action: 'view', module: 'guardians', perm: 'view' },
      { to: '/app/transfers', label: 'Transferts', icon: ArrowLeftRight, end: false, action: 'view', module: 'students', perm: 'view' },
    ],
  },
  {
    title: 'Pédagogie',
    items: [
      { to: '/app/lesson-log', label: 'Cahier de textes', icon: NotebookPen, end: false, action: 'view', module: 'grades', perm: 'view' },
      { to: '/app/assignments', label: 'Devoirs & Évaluations', icon: ClipboardCheck, end: false, action: 'grades', module: 'grades', perm: 'view' },
      { to: '/app/grades', label: 'Notes', icon: ClipboardList, end: false, action: 'grades', module: 'grades', perm: 'view' },
      { to: '/app/reports', label: 'Bulletins', icon: FileText, end: false, action: 'reports', module: 'reports', perm: 'view' },
      { to: '/app/documents', label: 'Documents PDF', icon: Printer, end: false, action: 'view', module: 'documents', perm: 'view' },
      { to: '/app/schedule', label: 'Emploi du temps', icon: CalendarDays, end: false, action: 'schedule', module: 'schedule', perm: 'view' },
      { to: '/app/attendance', label: 'Présences & Retards', icon: CalendarCheck, end: false, action: 'attendance', module: 'attendance', perm: 'view' },
      { to: '/app/competencies', label: 'Compétences', icon: Target, end: false, action: 'view', module: 'grades', perm: 'view' },
      { to: '/app/tracking', label: 'Suivi individuel', icon: UserSearch, end: false, action: 'view', module: 'students', perm: 'view' },
      { to: '/app/discipline', label: 'Discipline', icon: ShieldAlert, end: false, action: 'view', module: 'discipline', perm: 'view' },
      { to: '/app/council', label: 'Conseil de classe', icon: Gavel, end: false, action: 'view', module: 'grades', perm: 'view' },
      { to: '/app/global-results', label: 'Résultats & Statistiques', icon: Trophy, end: false, action: 'view', module: 'grades', perm: 'view' },
    ],
  },
  {
    title: 'Finances',
    items: [
      { to: '/app/payments', label: 'Paiements', icon: Wallet, end: false, action: 'payments', module: 'payments', perm: 'view' },
      { to: '/app/fee-types', label: 'Frais & Tarifs', icon: Coins, end: false, action: 'view', module: 'fee_types', perm: 'view' },
      { to: '/app/invoices', label: 'Factures & Reçus', icon: ReceiptIcon, end: false, action: 'view', module: 'invoices', perm: 'view' },
      { to: '/app/unpaid', label: 'Impayés & Recouvrement', icon: AlertTriangle, end: false, action: 'view', module: 'unpaid', perm: 'view' },
      { to: '/app/expenses', label: 'Dépenses', icon: Receipt, end: false, action: 'expenses', module: 'expenses', perm: 'view' },
      { to: '/app/financial-report', label: 'Rapports financiers', icon: BarChart3, end: false, action: 'view', module: 'financial_report', perm: 'view' },
    ],
  },
  {
    title: 'Services',
    items: [
      { to: '/app/transport', label: 'Transport', icon: Bus, end: false, action: 'transport', module: 'transport', perm: 'view' },
      { to: '/app/canteen', label: 'Cantine', icon: Utensils, end: false, action: 'canteen', module: 'canteen', perm: 'view' },
      { to: '/app/library', label: 'Bibliothèque', icon: BookIcon, end: false, action: 'view', module: 'library', perm: 'view' },
      { to: '/app/infirmary', label: 'Infirmerie', icon: Stethoscope, end: false, action: 'view', module: 'infirmary', perm: 'view' },
      { to: '/app/supplies', label: 'Fournitures', icon: Backpack, end: false, action: 'view', module: 'supplies', perm: 'view' },
      { to: '/app/activities', label: 'Activités scolaires', icon: Ticket, end: false, action: 'view', module: 'activities', perm: 'view' },
      { to: '/app/messages', label: 'Communications', icon: Megaphone, end: false, action: 'messages', module: 'messages', perm: 'view' },
    ],
  },
  {
    title: 'Enseignement supérieur',
    items: [
      { to: '/app/higher', label: 'Dashboard Sup.', icon: School, end: true, action: 'higher', premium: true },
      { to: '/app/higher/years', label: 'Années académiques', icon: CalendarRange, end: false, action: 'higher', premium: true },
      { to: '/app/higher/programs', label: 'Filières & Facultés', icon: BookMarked, end: false, action: 'higher', premium: true },
      { to: '/app/higher/students', label: 'Étudiants', icon: GradCap, end: false, action: 'higher', premium: true },
      { to: '/app/higher/enrollments', label: 'Inscriptions', icon: GraduationCap, end: false, action: 'higher', premium: true },
      { to: '/app/higher/units', label: 'Unités d\'enseignement', icon: BookOpen, end: false, action: 'higher', premium: true },
      { to: '/app/higher/cycles', label: 'Cycles & Niveaux', icon: Layers, end: false, action: 'higher', premium: true },
      { to: '/app/higher/semesters', label: 'Semestres', icon: CalendarDays, end: false, action: 'higher', premium: true },
      { to: '/app/higher/assignments', label: 'Affect. enseignants', icon: UserCog, end: false, action: 'higher', premium: true },
      { to: '/app/higher/grades', label: 'Notes & Résultats', icon: ClipboardCheck, end: false, action: 'higher', premium: true },
      { to: '/app/higher/retakes', label: 'Rattrapages', icon: RefreshCw, end: false, action: 'higher', premium: true },
      { to: '/app/higher/transcripts', label: 'Relevés de notes', icon: ScrollText, end: false, action: 'higher', premium: true },
      { to: '/app/higher/finance', label: 'Frais académiques', icon: Wallet, end: false, action: 'higher', premium: true },
      { to: '/app/higher/attendance', label: 'Absences', icon: CalendarCheck, end: false, action: 'higher', premium: true },
      { to: '/app/higher/timetable', label: 'Emploi du temps', icon: CalendarRange, end: false, action: 'higher', premium: true },
      { to: '/app/higher/rooms', label: 'Salles', icon: DoorOpen, end: false, action: 'higher', premium: true },
      { to: '/app/higher/internships', label: 'Stages', icon: Briefcase, end: false, action: 'higher', premium: true },
      { to: '/app/higher/theses', label: 'Mémoires', icon: FileText, end: false, action: 'higher', premium: true },
      { to: '/app/higher/diplomas', label: 'Diplômes', icon: Award, end: false, action: 'higher', premium: true },
      { to: '/app/higher/settings', label: 'Paramètres acad.', icon: FlaskConical, end: false, action: 'higher', premium: true },
    ],
  },
  {
    title: 'Ressources humaines',
    items: [
      { to: '/app/teacher-schedule', label: 'Emploi du temps ens.', icon: CalendarDays, end: false, action: 'teachers', module: 'teacher_schedule', perm: 'view' },
      { to: '/app/teacher-attendance', label: 'Pointage & Validation', icon: Fingerprint, end: false, action: 'teachers', module: 'teacher_attendance', perm: 'view' },
      { to: '/app/teacher-payroll', label: 'Paie des enseignants', icon: Calculator, end: false, action: 'view', module: 'teacher_payroll', perm: 'view' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/app/members', label: 'Équipe & rôles', icon: UsersRound, end: false, action: 'members', module: 'members', perm: 'view' },
      { to: '/app/doc-templates', label: 'Modèles de documents', icon: FileText, end: false, action: 'view', module: 'documents', perm: 'view' },
      { to: '/app/profile', label: 'Mon profil', icon: UserCircle, end: false, action: 'view' },
      { to: '/app/settings', label: 'Établissement', icon: Building2, end: false, action: 'settings', module: 'settings', perm: 'view' },
    ],
  },
]

const quickMenu = [
  { to: '/app/students', label: 'Ajouter un élève', icon: Users },
  { to: '/app/enrollments', label: 'Nouvelle inscription', icon: GraduationCap },
  { to: '/app/teachers', label: 'Ajouter un enseignant', icon: UserCog },
  { to: '/app/payments', label: 'Enregistrer un paiement', icon: Wallet },
  { to: '/app/expenses', label: 'Ajouter une dépense', icon: Receipt },
]

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, profile, role, signOut, can: canPerm, isPremium } = useAuth()
  const { isOnline } = useOnlineStatus()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [unread, setUnread] = useState(0)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [showQuick, setShowQuick] = useState(false)
  const [showNotif, setShowNotif] = useState(false)
  const [academicYear, setAcademicYear] = useState('2026-2027')
  const nav2 = useNavigate()

  useEffect(() => {
    if (!user) return
    const loadUnread = async () => {
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('recipient_id', user.id)
        .is('read_at', null)
      setUnread(count ?? 0)
    }
    loadUnread()
    const interval = setInterval(loadUnread, 30000)
    return () => clearInterval(interval)
  }, [user])

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('logo_path').eq('owner_id', user.id).maybeSingle()
      if (s?.logo_path) setLogoUrl(await getLogoUrl(s.logo_path))
    })()
  }, [user])

  const logout = async () => { await signOut(); nav2('/') }
  const displayRole: string = role ?? 'parent'

  const filteredGroups = navGroups
    .map(g => ({ ...g, items: g.items.filter(n => {
      if (n.premium && !isPremium) return false
      if (n.module && n.perm) return canPerm(n.module, n.perm)
      return canLegacy(role, n.action)
    }) }))
    .filter(g => g.items.length > 0)

  const sidebarW = collapsed ? 'lg:w-16' : 'lg:w-60'

  return (
    <div className="min-h-screen flex bg-[radial-gradient(circle_at_top_right,_rgba(220,232,247,0.42),_transparent_34%),linear-gradient(180deg,#f8fbff_0%,#eef3f9_100%)]">
      <aside className={`fixed lg:sticky top-0 z-40 h-screen ${sidebarW} w-60 bg-gradient-to-b from-brand-950 via-brand-900 to-brand-900 text-white border-r border-brand-800 flex flex-col transition-all duration-200 ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className={`h-20 flex items-center px-4 border-b border-brand-800/60 ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}>
          {logoUrl ? <img src={logoUrl} alt="ASSOUNGA" className={`${collapsed ? 'h-10 w-10' : 'h-14 w-full'} object-contain rounded-lg`} /> : <BrandLogo compact={collapsed} className={collapsed ? 'rounded-lg' : 'h-14 w-full'} />}
        </div>

        {!collapsed && (
          <div className="px-4 py-3 border-b border-brand-800/60">
            <p className="text-[10px] uppercase tracking-wide text-brand-300 mb-1">Année scolaire</p>
            <select
              value={academicYear}
              onChange={e => setAcademicYear(e.target.value)}
              className="w-full rounded-lg bg-brand-800/50 border border-brand-700 text-brand-100 text-xs font-semibold px-2 py-1.5 outline-none cursor-pointer"
            >
              <option value="2026-2027">2026 - 2027</option>
              <option value="2025-2026">2025 - 2026</option>
              <option value="2024-2025">2024 - 2025</option>
            </select>
          </div>
        )}

        <nav className="flex-1 px-2 py-3 space-y-3 overflow-y-auto">
          {filteredGroups.map((g, gi) => (
            <div key={gi}>
              {!collapsed && g.title && <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-400/60">{g.title}</p>}
              <div className="space-y-0.5">
                {g.items.map(n => (
                  <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? 'bg-brand-700/40 text-white font-semibold border-l-2 border-accent-400' : 'text-brand-200 hover:bg-brand-800/40 hover:text-white'} ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}
                    title={collapsed ? n.label : undefined}>
                    <n.icon className="w-[18px] h-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{n.label}</span>}
                    {!collapsed && n.to === '/app/messages' && unread > 0 && (
                      <span className="ml-auto bg-accent-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">{unread}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-brand-800/60">
          {!collapsed && (
            <div className="px-3 py-2 mb-1.5">
              <p className="text-sm font-semibold text-white truncate">{profile?.full_name || 'Administrateur'}</p>
              <span className={`badge ${roleTones[displayRole]} mt-1`}>{roleLabels[displayRole]}</span>
              <span className={`badge mt-1 ml-1 ${isPremium ? 'bg-accent-100 text-accent-700' : 'bg-brand-100 text-brand-700'}`}>ASSOUNGA SCOLAIRE {isPremium ? 'PREMIUM' : 'LITE'}</span>
            </div>
          )}
          <div className="flex gap-1">
            <Link to="/app/profile" className={`nav-link text-brand-200 hover:bg-brand-800/40 hover:text-white flex-1 ${collapsed ? 'lg:justify-center lg:px-2' : ''}`} title="Profil">
              <UserCircle className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span>Profil</span>}
            </Link>
            <Link to="/app/settings" className={`nav-link text-brand-200 hover:bg-brand-800/40 hover:text-white ${collapsed ? 'lg:justify-center lg:px-2' : ''}`} title="Paramètres">
              <Settings className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span>Paramètres</span>}
            </Link>
            <button onClick={logout} className={`nav-link text-brand-200 hover:bg-brand-800/40 hover:text-white ${collapsed ? 'lg:justify-center lg:px-2' : ''}`} title="Déconnexion">
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span>Déconnexion</span>}
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 min-w-0 flex flex-col">
        {!isOnline && (
          <div className="bg-warning-500 text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2 animate-fade-in">
            <WifiOff className="w-4 h-4" />
            Mode hors-ligne — Les données sont en lecture seule. Les modifications seront synchronisées au retour de la connexion.
          </div>
        )}
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center gap-3 px-4 sm:px-6 sticky top-0 z-20">
          <button className="text-brand-700" onClick={() => setOpen(o => !o)}>
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <button onClick={() => setCollapsed(c => !c)} className="hidden lg:block text-slate-400 hover:text-brand-600 transition">
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un élève, une inscription, une classe…"
              className="w-full rounded-lg bg-slate-50 border border-slate-200 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 transition"
            />
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-50 border border-brand-100">
              <span className="text-[10px] font-bold uppercase tracking-wide text-brand-400">Année</span>
              <span className="text-xs font-bold text-brand-700">{academicYear}</span>
            </div>

            <div className="hidden lg:block">
              <SyncStatusBadge />
            </div>
            {import.meta.env.DEV && (
              <div className="hidden lg:block">
                <OfflineSimulatorToggle />
              </div>
            )}

            <div className="relative">
              <button onClick={() => setShowNotif(s => !s)} className="relative p-2 rounded-lg hover:bg-slate-50 text-slate-500">
                <Bell className="w-5 h-5" />
                {unread > 0 && <span className="absolute top-1 right-1 bg-accent-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">{unread}</span>}
              </button>
              {showNotif && (
                <div className="absolute right-0 mt-2 w-80 card p-4 z-50 animate-scale-in">
                  <p className="section-title text-sm mb-3">Notifications</p>
                  {unread > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50">
                        <div className="w-8 h-8 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center shrink-0"><Megaphone className="w-4 h-4" /></div>
                        <div><p className="text-sm font-medium text-slate-800">{unread} message(s) non lu(s)</p><p className="text-xs text-slate-400">Cliquez pour consulter</p></div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 text-center py-4">Aucune notification</p>
                  )}
                </div>
              )}
            </div>

            <Link to="/app/messages" className="p-2 rounded-lg hover:bg-slate-50 text-slate-500">
              <Mail className="w-5 h-5" />
            </Link>

            <button className="hidden sm:block p-2 rounded-lg hover:bg-slate-50 text-slate-500" title="Aide">
              <HelpCircle className="w-5 h-5" />
            </button>

            <div className="relative">
              <button onClick={() => setShowQuick(s => !s)} className="btn-primary px-3 py-2 text-sm">
                <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Action</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {showQuick && (
                <div className="absolute right-0 mt-2 w-64 card p-2 z-50 animate-scale-in">
                  {quickMenu.map((q, i) => (
                    <Link key={i} to={q.to} onClick={() => setShowQuick(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-50 transition group">
                      <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 group-hover:bg-brand-100">
                        <q.icon className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{q.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link to="/app/profile" className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-sm hover:bg-brand-200 transition shrink-0">
              {(profile?.full_name?.[0] ?? 'A').toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">{children}</main>
      </div>
    </div>
  )
}
