import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { Session, User } from '@supabase/supabase-js'
import { supabase, Profile, School, SchoolMember } from './supabase'
import { ModuleKey, PermissionAction, legacyRoleToPerms } from './rbac'
import { isPremium, SubscriptionPlan } from './subscription'

type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: Profile | null
  school: School | null
  member: SchoolMember | null
  role: string | null
  permissions: Partial<Record<ModuleKey, PermissionAction[]>>
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  can: (module: ModuleKey, action: PermissionAction) => boolean
  subscriptionPlan: SubscriptionPlan | null
  isPremium: boolean
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  profile: null,
  school: null,
  member: null,
  role: null,
  permissions: {},
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
  can: () => false,
  subscriptionPlan: null,
  isPremium: false,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [school, setSchool] = useState<School | null>(null)
  const [member, setMember] = useState<SchoolMember | null>(null)
  const [permissions, setPermissions] = useState<Partial<Record<ModuleKey, PermissionAction[]>>>({})
  const [loading, setLoading] = useState(true)
  const [subscriptionPlan, setSubscriptionPlan] = useState<SubscriptionPlan | null>(null)

  const clearUserData = () => {
    setProfile(null)
    setSchool(null)
    setMember(null)
    setPermissions({})
    setSubscriptionPlan(null)
  }

  const loadPermissions = async (schoolId: string, roleId: string | null, fallbackRole: string) => {
    let perms: Partial<Record<ModuleKey, PermissionAction[]>> = {}
    if (roleId) {
      const { data: rp } = await supabase.from('role_permissions').select('*').eq('role_id', roleId)
      if (rp && rp.length > 0) {
        for (const p of rp) {
          perms[p.module as ModuleKey] = (p.actions as string[]) as PermissionAction[]
        }
      } else {
        perms = legacyRoleToPerms(fallbackRole)
      }
    } else {
      perms = legacyRoleToPerms(fallbackRole)
    }
    setPermissions(perms)
  }

  const loadProfile = async (uid: string) => {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
      if (!data) {
        const { data: userData } = await supabase.auth.getUser()
        const metadataName = (userData?.user?.user_metadata?.full_name as string | undefined) ?? ''
        // Colonnes autorisées à l'insertion côté base : id et full_name uniquement
        await supabase.from('profiles').upsert({ id: uid, full_name: metadataName }, { onConflict: 'id' })
        const { data: fresh } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
        setProfile(fresh as Profile | null)
      } else {
        setProfile(data as Profile)
      }

      const prof = data as Profile | null

      // Check if user is a parent (has parent_student_links)
      const { data: psl } = await supabase
        .from('parent_student_links')
        .select('id')
        .eq('parent_user_id', uid)
        .limit(1)
      if (psl && psl.length > 0) {
        // Parent user - load school from first link
        const { data: firstLink } = await supabase
          .from('parent_student_links')
          .select('school_id')
          .eq('parent_user_id', uid)
          .limit(1)
        if (firstLink && firstLink[0]) {
          const { data: s } = await supabase.from('schools').select('*').eq('id', firstLink[0].school_id).maybeSingle()
          if (s) {
            setSchool(s as School)
            setSubscriptionPlan((s as School).subscription_plan ?? 'lite')
            setMember(null)
            setPermissions(legacyRoleToPerms('parent'))
            return
          }
        }
        setPermissions(legacyRoleToPerms('parent'))
        return
      }

      // Établissements possédés : on charge le premier créé comme établissement actif.
      // Le produit fonctionne aujourd'hui avec un établissement par compte ;
      // la liste complète est conservée pour une future notion d'établissement actif.
      const { data: ownedSchools, error: schoolsError } = await supabase
        .from('schools')
        .select('*')
        .eq('owner_id', uid)
        .order('created_at', { ascending: true })
      if (schoolsError) throw schoolsError
      const s = ownedSchools?.[0] ?? null
      if (s) {
        setSchool(s as School)
        setSubscriptionPlan((s as School).subscription_plan ?? 'lite')
        setMember(null)
        await loadPermissions((s as School).id, null, 'school_admin')
        return
      }
      const { data: m } = await supabase.from('school_members').select('*, schools!inner(*)').eq('user_id', uid).maybeSingle()
      if (m) {
        setMember(m as any)
        setSchool((m as any).schools as School)
        setSubscriptionPlan(((m as any).schools as School).subscription_plan ?? 'lite')
        await loadPermissions((m as any).school_id, (m as any).role_id, (m as any).role)
      } else {
        setSchool(null)
        setMember(null)
        setSubscriptionPlan(null)
        setPermissions({})
      }
    } catch {
      clearUserData()
    }
  }

  useEffect(() => {
    let mounted = true

    const initialize = async () => {
      try {
        const { data } = await supabase.auth.getSession()
        if (!mounted) return
        setSession(data.session)
        setUser(data.session?.user ?? null)
        if (data.session?.user) await loadProfile(data.session.user.id)
      } catch {
        if (mounted) {
          setSession(null)
          setUser(null)
          clearUserData()
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initialize()

    const safetyTimeout = setTimeout(() => {
      if (mounted) setLoading(false)
    }, 10000)

    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
      if (event === 'INITIAL_SESSION') return
      setSession(sess)
      setUser(sess?.user ?? null)
      if (sess?.user) {
        ;(async () => { await loadProfile(sess.user.id); if (mounted) setLoading(false) })()
      } else {
        clearUserData()
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      clearTimeout(safetyTimeout)
      sub.subscription.unsubscribe()
    }
  }, [])

  const role: string | null = member?.role ?? (school ? 'school_admin' : null)

  const can = (module: ModuleKey, action: PermissionAction): boolean => {
    const actions = permissions[module]
    if (!actions) return false
    return actions.includes(action)
  }

  const signOut = async () => { await supabase.auth.signOut() }
  const refreshProfile = async () => { if (user) await loadProfile(user.id) }

  return (
    <AuthContext.Provider value={{ session, user, profile, school, member, role, permissions, loading, signOut, refreshProfile, can, subscriptionPlan, isPremium: isPremium(subscriptionPlan) }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
