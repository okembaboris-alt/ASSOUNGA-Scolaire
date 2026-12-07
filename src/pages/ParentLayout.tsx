import { ReactNode, useState } from 'react'
import { NavLink, useNavigate, Link, Navigate } from 'react-router-dom'
import {
  Home, User, BarChart3, Clock, Calendar, Wallet, FileText,
  Bell, MessageSquare, UserCircle, LogOut, Menu, X, ChevronDown,
  CalendarClock, Users, Megaphone,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useParentData } from '../lib/parentData'
import { initials, greeting } from '../lib/format'

type NavItem = { to: string; label: string; icon: any; end: boolean }

const navItems: NavItem[] = [
  { to: '/parent', label: 'Accueil', icon: Home, end: true },
  { to: '/parent/child', label: 'Mon enfant', icon: User, end: false },
  { to: '/parent/grades', label: 'Résultats', icon: BarChart3, end: false },
  { to: '/parent/attendance', label: 'Présences', icon: Clock, end: false },
  { to: '/parent/schedule', label: 'Emploi du temps', icon: Calendar, end: false },
  { to: '/parent/finance', label: 'Finances', icon: Wallet, end: false },
  { to: '/parent/documents', label: 'Documents', icon: FileText, end: false },
  { to: '/parent/appointments', label: 'Rendez-vous', icon: CalendarClock, end: false },
  { to: '/parent/announcements', label: 'Annonces', icon: Megaphone, end: false },
  { to: '/parent/notifications', label: 'Notifications', icon: Bell, end: false },
  { to: '/parent/messages', label: 'Messages', icon: MessageSquare, end: false },
  { to: '/parent/profile', label: 'Profil', icon: UserCircle, end: false },
]

export default function ParentLayout({ children }: { children: ReactNode }) {
  const { user, profile, session, loading: authLoading, signOut } = useAuth()
  const { children: kids, selectedChildId, setSelectedChildId, notifications, loading: dataLoading } = useParentData()
  const [open, setOpen] = useState(false)
  const [childDropdown, setChildDropdown] = useState(false)
  const nav = useNavigate()

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400"><div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" /></div>
  }
  if (!session) return <Navigate to="/parent/login" replace />

  const selectedChild = kids.find(k => k.id === selectedChildId)
  const unreadCount = notifications.filter(n => !n.is_read).length

  const logout = async () => { await signOut(); nav('/parent/login') }

  return (
    <div className="min-h-screen flex bg-[radial-gradient(circle_at_top_right,_rgba(220,232,247,0.42),_transparent_34%),linear-gradient(180deg,#f8fbff_0%,#eef3f9_100%)]">
      {/* Sidebar - desktop */}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-64 bg-gradient-to-b from-brand-950 via-brand-900 to-brand-900 text-white flex flex-col transition-transform ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-16 flex items-center px-5 border-b border-brand-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center font-bold text-sm">A</div>
            <div>
              <p className="font-display font-bold text-sm leading-tight">ASSOUNGA</p>
              <p className="text-[10px] text-brand-300">Portail Parent</p>
            </div>
          </div>
        </div>

        {/* Child selector in sidebar */}
        {kids.length > 0 && (
          <div className="px-3 py-3 border-b border-brand-800/60">
            <p className="text-[10px] uppercase tracking-wide text-brand-300 mb-1.5 px-2">Enfant sélectionné</p>
            <div className="relative">
              <button
                onClick={() => setChildDropdown(d => !d)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-800/50 hover:bg-brand-800 transition text-left"
              >
                <div className="w-8 h-8 rounded-full bg-accent-500 flex items-center justify-center text-xs font-bold shrink-0">
                  {selectedChild ? initials(selectedChild.first_name, selectedChild.last_name) : '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{selectedChild ? `${selectedChild.first_name} ${selectedChild.last_name}` : 'Sélectionner'}</p>
                  <p className="text-[10px] text-brand-300 truncate">{selectedChild?.class_name ?? '—'}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-brand-300 shrink-0" />
              </button>
              {childDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg overflow-hidden z-50 max-h-60 overflow-y-auto">
                  {kids.map(k => (
                    <button
                      key={k.id}
                      onClick={() => { setSelectedChildId(k.id); setChildDropdown(false); setOpen(false) }}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 text-left transition ${k.id === selectedChildId ? 'bg-brand-50' : ''}`}
                    >
                      <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                        {initials(k.first_name, k.last_name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-800 truncate">{k.first_name} {k.last_name}</p>
                        <p className="text-[10px] text-slate-400">{k.class_name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'bg-brand-700/50 text-white font-semibold border-l-2 border-accent-400' : 'text-brand-200 hover:bg-brand-800/40 hover:text-white'}`
              }
            >
              <n.icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{n.label}</span>
              {n.to === '/parent/notifications' && unreadCount > 0 && (
                <span className="ml-auto bg-accent-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">{unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-brand-800/60">
          <div className="px-3 py-2 mb-1.5">
            <p className="text-sm font-semibold text-white truncate">{profile?.full_name || 'Parent'}</p>
            <span className="badge bg-accent-500/20 text-accent-300 mt-1">Parent</span>
          </div>
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-brand-200 hover:bg-brand-800/40 hover:text-white w-full transition">
            <LogOut className="w-[18px] h-[18px]" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="h-14 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center gap-3 px-4 sticky top-0 z-20">
          <button className="text-brand-700 lg:hidden" onClick={() => setOpen(o => !o)}>
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {greeting()}, {profile?.full_name?.split(' ')[0] || 'Parent'}
            </p>
            <p className="text-[11px] text-slate-400">Année scolaire 2026-2027</p>
          </div>
          <Link to="/parent/notifications" className="relative p-2 rounded-lg hover:bg-slate-50 text-slate-500">
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && <span className="absolute top-1 right-1 bg-accent-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">{unreadCount}</span>}
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto pb-20 lg:pb-6">
          {dataLoading && kids.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-slate-400">
              <div className="w-8 h-8 border-3 border-slate-200 border-t-brand-600 rounded-full animate-spin" />
            </div>
          ) : kids.length === 0 ? (
            <div className="card p-8 text-center">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h2 className="text-lg font-bold text-slate-800 mb-2">Aucun enfant rattaché</h2>
              <p className="text-sm text-slate-500">Votre compte n'a pas encore été lié à un élève. Veuillez contacter l'établissement pour le rattachement.</p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Bottom nav - mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-around px-1 py-1 z-30 lg:hidden">
        {navItems.slice(0, 5).map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition ${isActive ? 'text-brand-600' : 'text-slate-400'}`}>
            <n.icon className="w-5 h-5" />
            <span className="text-[9px] font-medium">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
