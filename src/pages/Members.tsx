import { useEffect, useState, FormEvent } from 'react'
import {
  Plus, X, UserCog, Loader2, Trash2, Mail, Shield, Search, Pencil,
  Users, Building2, Layers, Network, ScrollText, ClipboardList,
  ChevronDown, ChevronRight, Phone, Calendar, Eye, Edit, Lock,
  CheckCircle2, AlertCircle, Crown, Briefcase, UserCheck,
} from 'lucide-react'
import { supabase, School, SchoolMember, SchoolService, SchoolFunction, RoleDefinition, RolePermission, ActivityLog, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import {
  DEFAULT_SERVICES, DEFAULT_FUNCTIONS, ROLE_TEMPLATES, ALL_MODULES, ALL_ACTIONS,
  ModuleKey, PermissionAction, STATUS_LABELS, STATUS_TONES,
  hasPermission, canAccessModule,
} from '../lib/rbac'
import { roleLabels, roleTones } from '../lib/permissions'
import { formatDate } from '../lib/format'

type Tab = 'members' | 'services' | 'roles' | 'organigram' | 'permissions' | 'activity' | 'surveillance'

export default function Members() {
  const { user, can: canPerm } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [tab, setTab] = useState<Tab>('members')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (s) await ensureDefaults((s as School).id)
      setLoading(false)
    })()
  }, [user])

  const ensureDefaults = async (schoolId: string) => {
    const { data: existingSvcs } = await supabase.from('school_services').select('code').eq('school_id', schoolId)
    const existingCodes = (existingSvcs ?? []).map((s: any) => s.code)
    const newSvcs = DEFAULT_SERVICES.filter(s => !existingCodes.includes(s.code))
    if (newSvcs.length > 0) {
      await supabase.from('school_services').insert(newSvcs.map(s => ({
        school_id: schoolId, name: s.name, code: s.code, description: s.description, sort_order: s.sort_order,
      })))
    }
    const { data: existingFns } = await supabase.from('school_functions').select('code').eq('school_id', schoolId)
    const existingFnCodes = (existingFns ?? []).map((f: any) => f.code)
    const { data: svcs } = await supabase.from('school_services').select('id, code').eq('school_id', schoolId)
    const svcMap: Record<string, string> = {}
    ;(svcs ?? []).forEach((s: any) => { svcMap[s.code] = s.id })
    const newFns = DEFAULT_FUNCTIONS.filter(f => !existingFnCodes.includes(f.code))
    if (newFns.length > 0) {
      await supabase.from('school_functions').insert(newFns.map(f => ({
        school_id: schoolId, name: f.name, code: f.code, category: f.category,
        service_id: svcMap[f.service] ?? null, is_teaching: f.is_teaching ?? false, is_custom: false,
      })))
    }
    const { data: existingRoles } = await supabase.from('role_definitions').select('code').eq('school_id', schoolId)
    const existingRoleCodes = (existingRoles ?? []).map((r: any) => r.code)
    const { data: fns } = await supabase.from('school_functions').select('id, code').eq('school_id', schoolId)
    const fnMap: Record<string, string> = {}
    ;(fns ?? []).forEach((f: any) => { fnMap[f.code] = f.id })
    const newRoles = ROLE_TEMPLATES.filter(r => !existingRoleCodes.includes(r.code))
    if (newRoles.length > 0) {
      const roleRows = newRoles.map(r => ({
        school_id: schoolId, name: r.name, code: r.code,
        service_id: svcMap[r.service] ?? null,
        access_level: r.access_level, is_custom: false, description: r.description,
      }))
      const { data: inserted } = await supabase.from('role_definitions').insert(roleRows).select('id, code')
      if (inserted) {
        const permRows: any[] = []
        for (const r of newRoles) {
          const roleId = (inserted as any[]).find(i => i.code === r.code)?.id
          if (!roleId) continue
          for (const [module, actions] of Object.entries(r.permissions)) {
            permRows.push({ school_id: schoolId, role_id: roleId, module, actions })
          }
        }
        if (permRows.length > 0) await supabase.from('role_permissions').insert(permRows)
      }
    }
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'members', label: 'Membres', icon: Users },
    { key: 'services', label: 'Services', icon: Building2 },
    { key: 'roles', label: 'Rôles & Permissions', icon: Shield },
    { key: 'organigram', label: 'Organigramme', icon: Network },
    { key: 'surveillance', label: 'Surveillance', icon: ClipboardList },
    { key: 'activity', label: "Journal d'activité", icon: ScrollText },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="page-kicker">Administration</p>
          <h1 className="page-heading mt-0.5">Équipe & rôles</h1>
          <p className="text-slate-500 text-sm mt-1">Gestion du personnel, des services, des fonctions et des permissions · {school.name}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 bg-slate-100 rounded-xl p-1">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${tab === t.key ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-4 py-3">{error}</div>}

      {tab === 'members' && <MembersTab school={school} />}
      {tab === 'services' && <ServicesTab school={school} />}
      {tab === 'roles' && <RolesTab school={school} />}
      {tab === 'organigram' && <OrganigramTab school={school} />}
      {tab === 'surveillance' && <SurveillanceTab school={school} />}
      {tab === 'activity' && <ActivityTab school={school} />}
      {tab === 'permissions' && <RolesTab school={school} />}
    </div>
  )
}

// ============================================================
// MEMBERS TAB
// ============================================================
function MembersTab({ school }: { school: School }) {
  const { user } = useAuth()
  const [members, setMembers] = useState<SchoolMember[]>([])
  const [services, setServices] = useState<SchoolService[]>([])
  const [functions, setFunctions] = useState<SchoolFunction[]>([])
  const [roles, setRoles] = useState<RoleDefinition[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [q, setQ] = useState('')
  const [filterService, setFilterService] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SchoolMember | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    email: '', full_name: '', phone: '', role_id: '', service_id: '', function_id: '',
    status: 'active', start_date: '', subjects: '' as string, classes: '' as string, levels: '' as string,
  })

  const load = async () => {
    const [m, sv, fn, rl, st] = await Promise.all([
      supabase.from('school_members').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('school_services').select('*').eq('school_id', school.id).order('sort_order'),
      supabase.from('school_functions').select('*').eq('school_id', school.id).order('category'),
      supabase.from('role_definitions').select('*').eq('school_id', school.id).order('access_level', { ascending: false }),
      supabase.from('students').select('id, first_name, last_name, class_name').eq('school_id', school.id).order('last_name'),
    ])
    setMembers(m.data as SchoolMember[])
    setServices(sv.data as SchoolService[])
    setFunctions(fn.data as SchoolFunction[])
    setRoles(rl.data as RoleDefinition[])
    setStudents(st.data as Student[])
  }

  useEffect(() => { load() }, [school.id])

  const filtered = members.filter(m => {
    const matchQ = `${m.full_name} ${m.phone ?? ''}`.toLowerCase().includes(q.toLowerCase())
    const matchSvc = !filterService || m.service_id === filterService
    const matchStatus = !filterStatus || m.status === filterStatus
    return matchQ && matchSvc && matchStatus
  })

  const roleName = (id: string | null) => roles.find(r => r.id === id)?.name ?? '—'
  const serviceName = (id: string | null) => services.find(s => s.id === id)?.name ?? '—'
  const functionName = (id: string | null) => functions.find(f => f.id === id)?.name ?? '—'
  const selectedFunction = functions.find(f => f.id === form.function_id)
  const isTeaching = selectedFunction?.is_teaching

  const openNew = () => {
    setEditing(null)
    setForm({ email: '', full_name: '', phone: '', role_id: '', service_id: '', function_id: '', status: 'pending', start_date: new Date().toISOString().slice(0, 10), subjects: '', classes: '', levels: '' })
    setShowForm(true)
  }

  const openEdit = (m: SchoolMember) => {
    setEditing(m)
    setForm({
      email: '', full_name: m.full_name, phone: m.phone ?? '', role_id: m.role_id ?? '',
      service_id: m.service_id ?? '', function_id: m.function_id ?? '', status: m.status,
      start_date: m.start_date ?? '', subjects: m.subjects?.join(', ') ?? '',
      classes: m.classes?.join(', ') ?? '', levels: m.levels?.join(', ') ?? '',
    })
    setShowForm(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')
    const subjectsArr = form.subjects ? form.subjects.split(',').map(s => s.trim()).filter(Boolean) : []
    const classesArr = form.classes ? form.classes.split(',').map(s => s.trim()).filter(Boolean) : []
    const levelsArr = form.levels ? form.levels.split(',').map(s => s.trim()).filter(Boolean) : []

    if (editing) {
      const { error: er } = await supabase.from('school_members').update({
        full_name: form.full_name, phone: form.phone || null, role_id: form.role_id || null,
        service_id: form.service_id || null, function_id: form.function_id || null,
        status: form.status, start_date: form.start_date || null,
        subjects: subjectsArr, classes: classesArr, levels: levelsArr,
        updated_at: new Date().toISOString(),
      }).eq('id', editing.id)
      if (er) { setError(er.message); setSaving(false); return }
      logActivity('edit', 'members', editing.full_name)
    } else {
      if (!form.email) { setError('E-mail requis'); setSaving(false); return }
      const { data: userId } = await supabase.rpc('find_user_by_email', { email: form.email }).maybeSingle()
      if (!userId) {
        setError("Utilisateur introuvable. L'utilisateur doit d'abord créer un compte avec cet e-mail.")
        setSaving(false); return
      }
      const selectedRole = roles.find(r => r.id === form.role_id)
      const { error: insError } = await supabase.from('school_members').insert({
        school_id: school.id, user_id: userId as string,
        role: selectedRole?.code ?? 'teacher',
        full_name: form.full_name, phone: form.phone || null,
        role_id: form.role_id || null, service_id: form.service_id || null,
        function_id: form.function_id || null, status: form.status,
        start_date: form.start_date || null, subjects: subjectsArr, classes: classesArr, levels: levelsArr,
      })
      if (insError) {
        setError(insError.code === '23505' ? 'Cet utilisateur est déjà membre.' : insError.message)
        setSaving(false); return
      }
      logActivity('add', 'members', form.full_name)
    }
    setSaving(false); setShowForm(false); load()
  }

  const logActivity = async (action: string, module: string, desc: string) => {
    await supabase.from('activity_logs').insert({
      school_id: school.id, user_id: user?.id ?? null, user_name: user?.email ?? '—',
      action, module, description: desc,
    })
  }

  const remove = async (m: SchoolMember) => {
    if (!confirm(`Retirer ${m.full_name} de l'établissement ?`)) return
    await supabase.from('school_members').delete().eq('id', m.id)
    logActivity('delete', 'members', m.full_name)
    load()
  }

  const updateStatus = async (m: SchoolMember, status: string) => {
    await supabase.from('school_members').update({ status, updated_at: new Date().toISOString() }).eq('id', m.id)
    logActivity('status_change', 'members', `${m.full_name} → ${STATUS_LABELS[status]}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-10" placeholder="Rechercher un membre…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <select className="input max-w-[200px]" value={filterService} onChange={e => setFilterService(e.target.value)}>
            <option value="">Tous services</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input max-w-[160px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">Tous statuts</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus className="w-4 h-4" /> Inviter un membre</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {Object.entries(STATUS_LABELS).map(([key, label]) => {
          const count = members.filter(m => m.status === key).length
          return (
            <div key={key} className="card p-4">
              <div className="flex items-center justify-between mb-1">
                <span className={`badge ${STATUS_TONES[key]}`}>{label}</span>
                <span className="font-display text-xl font-bold text-slate-900">{count}</span>
              </div>
            </div>
          )
        })}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="badge bg-brand-100 text-brand-700">Total</span>
            <span className="font-display text-xl font-bold text-slate-900">{members.length}</span>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p>Aucun membre {q || filterService || filterStatus ? 'trouvé' : 'invité pour le moment'}.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(m => (
            <div key={m.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  {m.photo_url ? (
                    <img src={m.photo_url} alt={m.full_name} className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">{(m.full_name[0] ?? '?').toUpperCase()}</div>
                  )}
                  <div>
                    <p className="font-display font-semibold text-slate-800 text-sm">{m.full_name}</p>
                    <p className="text-xs text-slate-400">{roleName(m.role_id)}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(m)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                {m.phone && <p className="text-slate-500 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {m.phone}</p>}
                <p className="text-slate-500 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {serviceName(m.service_id)}</p>
                <p className="text-slate-500 flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" /> {functionName(m.function_id)}</p>
                {m.subjects && m.subjects.length > 0 && <p className="text-slate-500">Matières: {m.subjects.join(', ')}</p>}
                {m.classes && m.classes.length > 0 && <p className="text-slate-500">Classes: {m.classes.join(', ')}</p>}
                {m.start_date && <p className="text-slate-400 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Depuis {formatDate(m.start_date)}</p>}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className={`badge ${STATUS_TONES[m.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[m.status] ?? m.status}</span>
                <select className="text-xs rounded-lg border border-slate-200 px-2 py-1 text-slate-600" value={m.status} onChange={e => updateStatus(m, e.target.value)}>
                  {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2">
                <UserCog className="w-5 h-5 text-brand-600" /> {editing ? 'Modifier le membre' : 'Inviter un membre'}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              {!editing && (
                <div>
                  <label className="label">E-mail de l'utilisateur *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" className="input pl-10" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="prof@ecole.cg" />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">L'utilisateur doit d'abord créer un compte avec cet e-mail.</p>
                </div>
              )}
              <div><label className="label">Nom complet *</label><input className="input" required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Marie OBAMI" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+242 06 123 45 67" /></div>
                <div><label className="label">Statut</label><select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Service</label>
                  <select className="input" value={form.service_id} onChange={e => setForm({ ...form, service_id: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Fonction</label>
                  <select className="input" value={form.function_id} onChange={e => setForm({ ...form, function_id: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {functions.filter(f => !form.service_id || f.service_id === form.service_id).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Rôle</label>
                <select className="input" value={form.role_id} onChange={e => setForm({ ...form, role_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name} {r.is_custom ? '(personnalisé)' : ''}</option>)}
                </select>
              </div>
              <div><label className="label">Date de début</label><input type="date" className="input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
              {isTeaching && (
                <div className="space-y-3 p-3 rounded-lg bg-brand-50/50 border border-brand-100">
                  <p className="text-xs font-semibold text-brand-700 flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5" /> Champs enseignant</p>
                  <div><label className="label">Matières (séparées par virgules)</label><input className="input" value={form.subjects} onChange={e => setForm({ ...form, subjects: e.target.value })} placeholder="Mathématiques, Physique" /></div>
                  <div><label className="label">Classes (séparées par virgules)</label><input className="input" value={form.classes} onChange={e => setForm({ ...form, classes: e.target.value })} placeholder="6e A, 5e B, 4e A" /></div>
                </div>
              )}
              {form.function_id && functions.find(f => f.id === form.function_id)?.category === 'surveillance' && (
                <div className="space-y-3 p-3 rounded-lg bg-warning-50/50 border border-warning-100">
                  <p className="text-xs font-semibold text-warning-700 flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Champs surveillance</p>
                  <div><label className="label">Niveaux supervisés</label><input className="input" value={form.levels} onChange={e => setForm({ ...form, levels: e.target.value })} placeholder="Primaire, Collège" /></div>
                  <div><label className="label">Classes supervisées</label><input className="input" value={form.classes} onChange={e => setForm({ ...form, classes: e.target.value })} placeholder="6e A, 6e B, 5e A" /></div>
                </div>
              )}
              {form.function_id && functions.find(f => f.id === form.function_id)?.category === 'parent' && (
                <div className="p-3 rounded-lg bg-accent-50/50 border border-accent-100">
                  <p className="text-xs text-accent-700">Ce membre aura accès uniquement aux informations de ses enfants.</p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? 'Enregistrer' : 'Ajouter'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// SERVICES TAB
// ============================================================
function ServicesTab({ school }: { school: School }) {
  const [services, setServices] = useState<SchoolService[]>([])
  const [members, setMembers] = useState<SchoolMember[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', description: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [s, m] = await Promise.all([
      supabase.from('school_services').select('*').eq('school_id', school.id).order('sort_order'),
      supabase.from('school_members').select('id, service_id').eq('school_id', school.id),
    ])
    setServices(s.data as SchoolService[])
    setMembers(m.data as SchoolMember[])
  }

  useEffect(() => { load() }, [school.id])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await supabase.from('school_services').insert({
      school_id: school.id, name: form.name, code: form.code || form.name.toLowerCase().replace(/\s+/g, '_'),
      description: form.description, sort_order: services.length + 1,
    })
    setSaving(false); setShowForm(false); setForm({ name: '', code: '', description: '' }); load()
  }

  const remove = async (s: SchoolService) => {
    if (!confirm(`Supprimer le service « ${s.name} » ?`)) return
    await supabase.from('school_services').delete().eq('id', s.id)
    load()
  }

  const memberCount = (svcId: string) => members.filter(m => m.service_id === svcId).length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-slate-500 text-sm">{services.length} service(s) · Cliquez sur un service pour voir ses membres</p>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau service</button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map(s => (
          <div key={s.id} className="card p-5">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Building2 className="w-5 h-5" /></div>
                <div>
                  <p className="font-display font-semibold text-slate-800 text-sm">{s.name}</p>
                  <p className="text-xs text-slate-400">{memberCount(s.id)} membre(s)</p>
                </div>
              </div>
              <button onClick={() => remove(s)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
            </div>
            {s.description && <p className="text-xs text-slate-500 mt-2">{s.description}</p>}
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Nouveau service</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              <div><label className="label">Nom du service *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Examens" /></div>
              <div><label className="label">Code (optionnel)</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="auto-généré si vide" /></div>
              <div><label className="label">Description</label><textarea className="input min-h-[60px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Créer'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// ROLES & PERMISSIONS TAB
// ============================================================
function RolesTab({ school }: { school: School }) {
  const [roles, setRoles] = useState<RoleDefinition[]>([])
  const [services, setServices] = useState<SchoolService[]>([])
  const [perms, setPerms] = useState<RolePermission[]>([])
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', description: '', access_level: 30 })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [r, s, p] = await Promise.all([
      supabase.from('role_definitions').select('*').eq('school_id', school.id).order('access_level', { ascending: false }),
      supabase.from('school_services').select('*').eq('school_id', school.id).order('sort_order'),
      supabase.from('role_permissions').select('*').in('school_id', [school.id]),
    ])
    setRoles(r.data as RoleDefinition[])
    setServices(s.data as SchoolService[])
    setPerms(p.data as RolePermission[])
  }

  useEffect(() => { load() }, [school.id])

  const currentPerms = perms.filter(p => p.role_id === selectedRole)
  const currentRole = roles.find(r => r.id === selectedRole)

  const togglePerm = async (module: string, action: string) => {
    const existing = currentPerms.find(p => p.module === module)
    if (existing) {
      const actions = existing.actions.includes(action)
        ? existing.actions.filter(a => a !== action)
        : [...existing.actions, action]
      if (actions.length === 0) {
        await supabase.from('role_permissions').delete().eq('id', existing.id)
      } else {
        await supabase.from('role_permissions').update({ actions, updated_at: new Date().toISOString() }).eq('id', existing.id)
      }
    } else {
      await supabase.from('role_permissions').insert({ school_id: school.id, role_id: selectedRole, module, actions: [action] })
    }
    load()
  }

  const createRole = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await supabase.from('role_definitions').insert({
      school_id: school.id, name: form.name, code: form.code || form.name.toLowerCase().replace(/\s+/g, '_'),
      access_level: form.access_level, is_custom: true, description: form.description,
    })
    setSaving(false); setShowForm(false); setForm({ name: '', code: '', description: '', access_level: 30 }); load()
  }

  const removeRole = async (r: RoleDefinition) => {
    if (r.is_custom === false) { alert('Les rôles prédéfinis ne peuvent pas être supprimés.'); return }
    if (!confirm(`Supprimer le rôle « ${r.name} » ?`)) return
    await supabase.from('role_definitions').delete().eq('id', r.id)
    if (selectedRole === r.id) setSelectedRole(null)
    load()
  }

  const grouped = ALL_MODULES.reduce<Record<string, typeof ALL_MODULES>>((acc, m) => {
    acc[m.group] = acc[m.group] || []
    acc[m.group].push(m)
    return acc
  }, {})

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-slate-500 text-sm">{roles.length} rôle(s) · Sélectionnez un rôle pour configurer ses permissions</p>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Créer un rôle personnalisé</button>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-4 space-y-1 lg:col-span-1 max-h-[600px] overflow-y-auto">
          <p className="section-title text-sm mb-3 px-2">Rôles</p>
          {roles.map(r => (
            <button key={r.id} onClick={() => setSelectedRole(r.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition ${selectedRole === r.id ? 'bg-brand-50 border border-brand-200' : 'hover:bg-slate-50'}`}>
              <div className="flex items-center gap-2 min-w-0">
                {r.access_level >= 90 ? <Crown className="w-4 h-4 text-warning-600 shrink-0" /> : r.access_level >= 50 ? <Shield className="w-4 h-4 text-brand-600 shrink-0" /> : <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />}
                <span className="text-sm font-medium text-slate-700 truncate">{r.name}</span>
              </div>
              <span className="text-xs text-slate-400 shrink-0 ml-2">N{r.access_level}</span>
            </button>
          ))}
        </div>

        <div className="card p-5 lg:col-span-2">
          {!selectedRole ? (
            <div className="text-center py-12 text-slate-400">
              <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Sélectionnez un rôle pour voir et modifier ses permissions</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display font-semibold text-slate-800">{currentRole?.name}</h3>
                  <p className="text-xs text-slate-400">Niveau d'accès: {currentRole?.access_level} · {currentRole?.is_custom ? 'Personnalisé' : 'Prédéfini'}</p>
                </div>
                {currentRole?.is_custom && <button onClick={() => removeRole(currentRole)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>}
              </div>
              {currentRole?.description && <p className="text-sm text-slate-500 mb-4">{currentRole.description}</p>}

              <div className="space-y-4 max-h-[480px] overflow-y-auto">
                {Object.entries(grouped).map(([group, mods]) => (
                  <div key={group}>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2 px-1">{group}</p>
                    <div className="space-y-1">
                      {mods.map(m => {
                        const rp = currentPerms.find(p => p.module === m.key)
                        const hasModule = rp && rp.actions.length > 0
                        return (
                          <div key={m.key} className={`rounded-lg border px-3 py-2 ${hasModule ? 'border-brand-100 bg-brand-50/30' : 'border-slate-100'}`}>
                            <p className="text-sm font-medium text-slate-700 mb-1.5">{m.label}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {ALL_ACTIONS.map(a => {
                                const checked = rp?.actions.includes(a.key) ?? false
                                return (
                                  <button key={a.key} onClick={() => togglePerm(m.key, a.key)}
                                    className={`px-2 py-1 rounded text-[10px] font-medium transition ${checked ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                                    {a.label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Créer un rôle personnalisé</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createRole} className="p-5 space-y-4">
              <div><label className="label">Nom du rôle *</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex. Responsable des examens" /></div>
              <div><label className="label">Niveau d'accès (1-100)</label><input type="number" min={1} max={100} className="input" value={form.access_level} onChange={e => setForm({ ...form, access_level: parseInt(e.target.value) || 30 })} /></div>
              <div><label className="label">Description</label><textarea className="input min-h-[60px]" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <p className="text-xs text-slate-400">Vous pourrez configurer les permissions après la création.</p>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Créer'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// ORGANIGRAM TAB
// ============================================================
function OrganigramTab({ school }: { school: School }) {
  const [services, setServices] = useState<SchoolService[]>([])
  const [members, setMembers] = useState<SchoolMember[]>([])
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const load = async () => {
    const [s, m] = await Promise.all([
      supabase.from('school_services').select('*').eq('school_id', school.id).order('sort_order'),
      supabase.from('school_members').select('*').eq('school_id', school.id).eq('status', 'active'),
    ])
    setServices(s.data as SchoolService[])
    setMembers(m.data as SchoolMember[])
  }

  useEffect(() => { load() }, [school.id])

  const toggle = (id: string) => {
    setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const membersOf = (svcId: string) => members.filter(m => m.service_id === svcId)

  return (
    <div className="space-y-4">
      <p className="text-slate-500 text-sm">Organigramme dynamique de l'établissement · Cliquez sur un service pour voir ses membres</p>
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b-2 border-brand-200">
          <div className="w-12 h-12 rounded-xl bg-brand-700 text-white flex items-center justify-center"><Crown className="w-6 h-6" /></div>
          <div>
            <p className="font-display font-bold text-slate-900">{school.name}</p>
            <p className="text-xs text-slate-400">Direction générale</p>
          </div>
        </div>
        <div className="space-y-2">
          {services.map(s => {
            const isOpen = expanded.has(s.id)
            const mList = membersOf(s.id)
            return (
              <div key={s.id}>
                <button onClick={() => toggle(s.id)} className="w-full text-left flex items-center gap-2 p-3 rounded-lg hover:bg-slate-50 transition">
                  {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><Building2 className="w-4 h-4" /></div>
                  <span className="text-sm font-medium text-slate-700 flex-1">{s.name}</span>
                  <span className="badge bg-slate-100 text-slate-600">{mList.length}</span>
                </button>
                {isOpen && mList.length > 0 && (
                  <div className="ml-8 mt-1 mb-2 space-y-1 border-l-2 border-slate-100 pl-3">
                    {mList.map(m => (
                      <div key={m.id} className="flex items-center gap-2 py-1.5">
                        <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{(m.full_name[0] ?? '?').toUpperCase()}</div>
                        <span className="text-sm text-slate-700">{m.full_name}</span>
                      </div>
                    ))}
                  </div>
                )}
                {isOpen && mList.length === 0 && (
                  <p className="ml-12 text-xs text-slate-400 py-1">Aucun membre</p>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// SURVEILLANCE TAB
// ============================================================
function SurveillanceTab({ school }: { school: School }) {
  const { user } = useAuth()
  const [reports, setReports] = useState<any[]>([])
  const [assignments, setAssignments] = useState<any[]>([])
  const [members, setMembers] = useState<SchoolMember[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [subTab, setSubTab] = useState<'reports' | 'planning'>('reports')
  const [showForm, setShowForm] = useState(false)
  const [showAssign, setShowAssign] = useState(false)
  const [form, setForm] = useState({ report_type: 'daily', report_date: new Date().toISOString().slice(0, 10), report_time: new Date().toTimeString().slice(0, 5), description: '', action_taken: '', observation: '', class_name: '', event_type: '', student_names: '' })
  const [assignForm, setAssignForm] = useState({ member_id: '', zone: '', building: '', classes: '', start_time: '07:00', end_time: '12:00', day_of_week: 'Lundi' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [r, a, m, st] = await Promise.all([
      supabase.from('surveillance_reports').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('surveillance_assignments').select('*').eq('school_id', school.id).order('created_at', { ascending: false }),
      supabase.from('school_members').select('*').eq('school_id', school.id).eq('status', 'active'),
      supabase.from('students').select('id, first_name, last_name, class_name').eq('school_id', school.id).eq('status', 'active'),
    ])
    setReports(r.data ?? [])
    setAssignments(a.data ?? [])
    setMembers(m.data as SchoolMember[])
    setStudents(st.data as Student[])
  }

  useEffect(() => { load() }, [school.id])

  const saveReport = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const num = `RAP-${new Date().getFullYear()}-${String(reports.length + 1).padStart(4, '0')}`
    await supabase.from('surveillance_reports').insert({
      school_id: school.id, report_number: num,
      report_type: form.report_type, report_date: form.report_date, report_time: form.report_time,
      author_id: user?.id ?? null, author_name: user?.email ?? '—',
      description: form.description, action_taken: form.action_taken || null,
      observation: form.observation || null, class_name: form.class_name || null,
      event_type: form.event_type || null, student_names: form.student_names || null,
      status: 'submitted',
    })
    setSaving(false); setShowForm(false)
    setForm({ report_type: 'daily', report_date: new Date().toISOString().slice(0, 10), report_time: new Date().toTimeString().slice(0, 5), description: '', action_taken: '', observation: '', class_name: '', event_type: '', student_names: '' })
    load()
  }

  const saveAssign = async () => {
    setSaving(true)
    const m = members.find(x => x.id === assignForm.member_id)
    await supabase.from('surveillance_assignments').insert({
      school_id: school.id, member_id: assignForm.member_id || null, member_name: m?.full_name ?? '—',
      zone: assignForm.zone || null, building: assignForm.building || null,
      classes: assignForm.classes ? assignForm.classes.split(',').map(s => s.trim()).filter(Boolean) : [],
      start_time: assignForm.start_time, end_time: assignForm.end_time,
      day_of_week: assignForm.day_of_week,
    })
    setSaving(false); setShowAssign(false)
    setAssignForm({ member_id: '', zone: '', building: '', classes: '', start_time: '07:00', end_time: '12:00', day_of_week: 'Lundi' })
    load()
  }

  const validateReport = async (r: any) => {
    await supabase.from('surveillance_reports').update({ status: 'validated', validated_by: user?.id ?? null, validated_at: new Date().toISOString() }).eq('id', r.id)
    load()
  }

  const removeReport = async (r: any) => {
    if (!confirm(`Supprimer le rapport ${r.report_number} ?`)) return
    await supabase.from('surveillance_reports').delete().eq('id', r.id)
    load()
  }

  const removeAssign = async (a: any) => {
    if (!confirm(`Supprimer l'affectation de ${a.member_name} ?`)) return
    await supabase.from('surveillance_assignments').delete().eq('id', a.id)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-slate-100 rounded-lg p-1">
          <button onClick={() => setSubTab('reports')} className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${subTab === 'reports' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Rapports</button>
          <button onClick={() => setSubTab('planning')} className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${subTab === 'planning' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Planning</button>
        </div>
        {subTab === 'reports' ? <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau rapport</button> : <button onClick={() => setShowAssign(true)} className="btn-primary"><Plus className="w-4 h-4" /> Affecter un surveillant</button>}
      </div>

      {subTab === 'reports' ? (
        reports.length === 0 ? (
          <div className="card p-10 text-center text-slate-400"><ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p>Aucun rapport de surveillance.</p></div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">N°</th>
                    <th className="text-left px-4 py-3 font-semibold">Type</th>
                    <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Date</th>
                    <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Auteur</th>
                    <th className="text-left px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map(r => (
                    <tr key={r.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-mono text-xs text-brand-700">{r.report_number}</td>
                      <td className="px-4 py-3 text-slate-700">{r.report_type}</td>
                      <td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{formatDate(r.report_date)}</td>
                      <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{r.author_name}</td>
                      <td className="px-4 py-3"><span className={`badge ${r.status === 'validated' ? 'bg-success-100 text-success-700' : r.status === 'submitted' ? 'bg-info-100 text-info-700' : 'bg-slate-100 text-slate-600'}`}>{r.status === 'validated' ? 'Validé' : r.status === 'submitted' ? 'Soumis' : 'Brouillon'}</span></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {r.status !== 'validated' && <button onClick={() => validateReport(r)} className="text-xs text-success-600 font-medium px-1.5">Valider</button>}
                          <button onClick={() => removeReport(r)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        assignments.length === 0 ? (
          <div className="card p-10 text-center text-slate-400"><ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p>Aucune affectation de surveillance.</p></div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignments.map(a => (
              <div key={a.id} className="card p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-slate-800 text-sm">{a.member_name}</p>
                    {a.zone && <p className="text-xs text-slate-400">Zone: {a.zone}</p>}
                    {a.building && <p className="text-xs text-slate-400">Bâtiment: {a.building}</p>}
                  </div>
                  <button onClick={() => removeAssign(a)} className="p-1 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button>
                </div>
                {a.classes && a.classes.length > 0 && <p className="text-xs text-slate-500">Classes: {a.classes.join(', ')}</p>}
                <p className="text-xs text-slate-500 mt-1">{a.day_of_week} · {a.start_time} – {a.end_time}</p>
              </div>
            ))}
          </div>
        )
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-display font-semibold text-slate-800">Nouveau rapport de surveillance</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveReport} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Type de rapport</label><select className="input" value={form.report_type} onChange={e => setForm({ ...form, report_type: e.target.value })}><option value="daily">Journalier</option><option value="weekly">Hebdomadaire</option><option value="monthly">Mensuel</option><option value="incident">Incident</option><option value="disciplinary">Disciplinaire</option><option value="absence">Absence</option><option value="late">Retard</option><option value="general">Général</option></select></div>
                <div><label className="label">Date</label><input type="date" className="input" value={form.report_date} onChange={e => setForm({ ...form, report_date: e.target.value })} /></div>
              </div>
              <div><label className="label">Classe concernée</label><input className="input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} placeholder="Ex. 3e A" /></div>
              <div><label className="label">Élève(s) concerné(s)</label><input className="input" value={form.student_names} onChange={e => setForm({ ...form, student_names: e.target.value })} placeholder="Noms des élèves" /></div>
              <div><label className="label">Type d'événement</label><input className="input" value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value })} placeholder="Ex. Retard répété" /></div>
              <div><label className="label">Description *</label><textarea className="input min-h-[80px]" required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">Action prise</label><input className="input" value={form.action_taken} onChange={e => setForm({ ...form, action_taken: e.target.value })} placeholder="Ex. Convocation du parent" /></div>
              <div><label className="label">Observation</label><textarea className="input min-h-[40px]" value={form.observation} onChange={e => setForm({ ...form, observation: e.target.value })} /></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div>
            </form>
          </div>
        </div>
      )}

      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Affecter un surveillant</h3>
              <button onClick={() => setShowAssign(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="label">Membre</label><select className="input" value={assignForm.member_id} onChange={e => setAssignForm({ ...assignForm, member_id: e.target.value })}><option value="">— Choisir —</option>{members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Zone</label><input className="input" value={assignForm.zone} onChange={e => setAssignForm({ ...assignForm, zone: e.target.value })} placeholder="Ex. Bâtiment A" /></div>
                <div><label className="label">Bâtiment</label><input className="input" value={assignForm.building} onChange={e => setAssignForm({ ...assignForm, building: e.target.value })} /></div>
              </div>
              <div><label className="label">Classes (séparées par virgules)</label><input className="input" value={assignForm.classes} onChange={e => setAssignForm({ ...assignForm, classes: e.target.value })} placeholder="6e A, 6e B" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="label">Début</label><input type="time" className="input" value={assignForm.start_time} onChange={e => setAssignForm({ ...assignForm, start_time: e.target.value })} /></div>
                <div><label className="label">Fin</label><input type="time" className="input" value={assignForm.end_time} onChange={e => setAssignForm({ ...assignForm, end_time: e.target.value })} /></div>
                <div><label className="label">Jour</label><select className="input" value={assignForm.day_of_week} onChange={e => setAssignForm({ ...assignForm, day_of_week: e.target.value })}>{['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].map(d => <option key={d}>{d}</option>)}</select></div>
              </div>
              <div className="flex justify-end gap-2"><button onClick={() => setShowAssign(false)} className="btn-ghost">Annuler</button><button onClick={saveAssign} disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Affecter'}</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// ACTIVITY LOG TAB
// ============================================================
function ActivityTab({ school }: { school: School }) {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [q, setQ] = useState('')
  const [filterModule, setFilterModule] = useState('')

  const load = async () => {
    const { data } = await supabase.from('activity_logs').select('*').eq('school_id', school.id).order('created_at', { ascending: false }).limit(200)
    setLogs(data as ActivityLog[])
  }

  useEffect(() => { load() }, [school.id])

  const filtered = logs.filter(l => {
    const matchQ = `${l.user_name} ${l.description ?? ''} ${l.action}`.toLowerCase().includes(q.toLowerCase())
    const matchMod = !filterModule || l.module === filterModule
    return matchQ && matchMod
  })

  const modules = [...new Set(logs.map(l => l.module))].sort()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher dans le journal…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="input max-w-[180px]" value={filterModule} onChange={e => setFilterModule(e.target.value)}>
          <option value="">Tous modules</option>
          {modules.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-400"><ScrollText className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p>Aucune activité enregistrée.</p></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Utilisateur</th>
                  <th className="text-left px-4 py-3 font-semibold">Action</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Module</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Description</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(l => (
                  <tr key={l.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(l.created_at)}</td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{l.user_name}</td>
                    <td className="px-4 py-3"><span className="badge bg-brand-50 text-brand-700">{l.action}</span></td>
                    <td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{l.module}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{l.description ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
