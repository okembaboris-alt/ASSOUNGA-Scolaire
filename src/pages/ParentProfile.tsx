import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useParentData } from '../lib/parentData'
import { supabase } from '../lib/supabase'
import { Lock, LogOut, Phone, Mail, MapPin, Briefcase, Save, Camera } from 'lucide-react'

export default function ParentProfile() {
  const { user, profile, signOut } = useAuth()
  const { links, children: kids } = useParentData()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: profile?.full_name ?? '', phone: '', address: '', profession: '' })
  const [pwdForm, setPwdForm] = useState({ current: '', new: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const save = async () => {
    if (!user) return
    setSaving(true)
    try {
      await supabase.from('profiles').update({ full_name: form.full_name }).eq('id', user.id)
      // Try to update guardian info
      const { data: guardian } = await supabase.from('guardians').select('*').eq('user_id', user.id).maybeSingle()
      if (guardian) {
        await supabase.from('guardians').update({
          phone: form.phone || null,
          address: form.address || null,
          profession: form.profession || null,
        }).eq('id', guardian.id)
      }
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwdMsg(null)
    if (!user || !pwdForm.new || pwdForm.new.length < 6) {
      setPwdMsg({ type: 'error', text: 'Le mot de passe doit contenir au moins 6 caractères' })
      return
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: pwdForm.new })
      if (error) throw error
      setPwdMsg({ type: 'success', text: 'Mot de passe modifié avec succès' })
      setPwdForm({ current: '', new: '' })
    } catch (err: any) {
      setPwdMsg({ type: 'error', text: err.message ?? 'Erreur' })
    }
  }

  const relationshipLabels: Record<string, string> = {
    parent: 'Parent', mother: 'Mère', father: 'Père', tutor: 'Tuteur', godparent: 'Parrain/Marraine', sibling: 'Frère/Sœur', other: 'Autre',
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-bold text-slate-900">Mon profil</h1>

      {/* Profile card */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-2xl font-bold">
              {profile?.full_name?.charAt(0)?.toUpperCase() ?? 'P'}
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center hover:text-brand-600">
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-center sm:text-left flex-1">
            <h2 className="font-bold text-slate-900 text-lg">{profile?.full_name || 'Parent'}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <span className="badge bg-brand-50 text-brand-700 mt-2">Parent / Responsable légal</span>
          </div>
          <button onClick={() => setEditing(e => !e)} className="btn-secondary text-sm">
            {editing ? 'Annuler' : 'Modifier'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {editing ? (
            <>
              <div>
                <label className="label">Nom complet</label>
                <input className="input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Téléphone</label>
                <input className="input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+242 ..." />
              </div>
              <div>
                <label className="label">Adresse</label>
                <input className="input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div>
                <label className="label">Profession</label>
                <input className="input" value={form.profession} onChange={e => setForm(f => ({ ...f, profession: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2">
                  <Save className="w-4 h-4" /> {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </>
          ) : (
            <>
              <InfoRow icon={Phone} label="Téléphone" value={form.phone || '—'} />
              <InfoRow icon={Mail} label="Email" value={user?.email ?? '—'} />
              <InfoRow icon={MapPin} label="Adresse" value={form.address || '—'} />
              <InfoRow icon={Briefcase} label="Profession" value={form.profession || '—'} />
            </>
          )}
        </div>
      </div>

      {/* Children & relationships */}
      <div className="card p-5">
        <h2 className="section-title text-sm mb-4">Mes enfants</h2>
        <div className="space-y-2">
          {kids.map(k => {
            const link = links.find(l => l.student_id === k.id)
            return (
              <div key={k.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold shrink-0">
                  {k.first_name[0]}{k.last_name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{k.first_name} {k.last_name}</p>
                  <p className="text-xs text-slate-400">{k.class_name}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="badge bg-slate-100 text-slate-600 text-[10px]">{relationshipLabels[link?.relationship ?? 'parent'] ?? 'Parent'}</span>
                  {link?.is_primary && <span className="badge bg-brand-50 text-brand-700 text-[10px]">Principal</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Change password */}
      <div className="card p-5">
        <h2 className="section-title text-sm mb-4">Changer mon mot de passe</h2>
        <form onSubmit={changePassword} className="space-y-3 max-w-sm">
          <div>
            <label className="label">Nouveau mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type={showPwd ? 'text' : 'password'} className="input pl-10" value={pwdForm.new} onChange={e => setPwdForm(f => ({ ...f, new: e.target.value }))} placeholder="••••••••" minLength={6} />
            </div>
          </div>
          {pwdMsg && <div className={`text-sm rounded-lg px-3 py-2 ${pwdMsg.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{pwdMsg.text}</div>}
          <button type="submit" className="btn-secondary text-sm">Modifier</button>
        </form>
      </div>

      {/* Logout */}
      <button onClick={() => signOut()} className="w-full card p-4 flex items-center justify-center gap-2 text-red-600 hover:bg-red-50 transition">
        <LogOut className="w-4 h-4" /> Déconnexion
      </button>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
      <div className="w-9 h-9 rounded-lg bg-white text-slate-400 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">{label}</p>
        <p className="text-sm font-medium text-slate-800 truncate">{value}</p>
      </div>
    </div>
  )
}
