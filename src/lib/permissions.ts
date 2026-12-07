import { ModuleKey, PermissionAction } from './rbac'

// Legacy role labels for backward compatibility in AppLayout
export const roleLabels: Record<string, string> = {
  school_admin: 'Administrateur',
  director: 'Directeur',
  secretary: 'Secrétaire',
  accountant: 'Comptable',
  teacher: 'Enseignant',
  parent: 'Parent',
}

export const roleTones: Record<string, string> = {
  school_admin: 'bg-brand-100 text-brand-700',
  director: 'bg-info-100 text-info-700',
  secretary: 'bg-warning-100 text-warning-700',
  accountant: 'bg-gold-100 text-gold-700',
  teacher: 'bg-success-100 text-success-700',
  parent: 'bg-slate-100 text-slate-600',
}

// Legacy can() — now delegates to auth context's can()
// This is kept for AppLayout's nav filtering which calls can(role, action)
// The new system uses auth.can(module, action) directly
export const can = (role: string | null, action: string): boolean => {
  if (!role) return false
  const permissions: Record<string, string[]> = {
    school_admin: ['*'],
    director: ['view', 'students', 'cards', 'grades', 'reports', 'attendance', 'schedule', 'teachers', 'members', 'messages', 'payments', 'transport', 'canteen', 'expenses', 'settings', 'higher'],
    secretary: ['view', 'students', 'cards', 'attendance', 'schedule', 'messages', 'payments', 'transport', 'canteen', 'higher', 'grades', 'reports', 'teachers'],
    accountant: ['view', 'payments', 'students', 'cards', 'messages', 'transport', 'canteen', 'expenses', 'higher'],
    teacher: ['view', 'students', 'grades', 'attendance', 'schedule', 'messages', 'higher', 'cards'],
    parent: ['view', 'messages', 'students', 'grades', 'attendance', 'payments'],
  }
  const allowed = permissions[role] ?? []
  return allowed.includes('*') || allowed.includes(action)
}

export type { ModuleKey, PermissionAction }
