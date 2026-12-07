import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, Bus, Loader2, Trash2, FileSpreadsheet, UserPlus, Check, Clock, Pencil } from 'lucide-react'
import { supabase, School, Student, TransportRoute, TransportAssignment } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF } from '../lib/format'
import { exportToExcel } from '../lib/exports'

export default function Transport() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [routes, setRoutes] = useState<TransportRoute[]>([])
  const [assignments, setAssignments] = useState<(TransportAssignment & { student?: Student; route?: TransportRoute })[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showRouteForm, setShowRouteForm] = useState(false)
  const [showAssignForm, setShowAssignForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingRoute, setEditingRoute] = useState<TransportRoute | null>(null)
  const [routeForm, setRouteForm] = useState({ route_name: '', vehicle_plate: '', driver_name: '', driver_phone: '', capacity: '', departure_time: '', return_time: '', price: '' })
  const [assignForm, setAssignForm] = useState({ student_id: '', route_id: '', paid: false })

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const [st, rt, asg] = await Promise.all([
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('transport_routes').select('*').eq('school_id', s.id).order('created_at', { ascending: false }),
      supabase.from('transport_assignments').select('*, student:students(*), route:transport_routes(*)').eq('school_id', s.id).order('created_at', { ascending: false }),
    ])
    setStudents(st.data as Student[])
    setRoutes(rt.data as TransportRoute[])
    setAssignments(asg.data as any)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filteredRoutes = routes.filter(r => `${r.route_name} ${r.driver_name} ${r.vehicle_plate}`.toLowerCase().includes(q.toLowerCase()))
  const totalCapacity = routes.reduce((s, r) => s + (r.capacity || 0), 0)
  const totalAssigned = assignments.length
  const totalRevenue = assignments.filter(a => a.paid).reduce((s, a) => s + (a.route?.price || 0), 0)

  const saveRoute = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const payload = {
      school_id: school.id,
      route_name: routeForm.route_name,
      vehicle_plate: routeForm.vehicle_plate,
      driver_name: routeForm.driver_name,
      driver_phone: routeForm.driver_phone,
      capacity: parseInt(routeForm.capacity, 10) || 0,
      departure_time: routeForm.departure_time,
      return_time: routeForm.return_time,
      price: parseInt(routeForm.price, 10) || 0,
    }
    if (editingRoute) {
      const { error: updErr } = await supabase.from('transport_routes').update(payload).eq('id', editingRoute.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
    } else {
      const { error: insErr } = await supabase.from('transport_routes').insert(payload)
      if (insErr) { setError(insErr.message); setSaving(false); return }
    }
    setError(''); setSaving(false); setShowRouteForm(false); setEditingRoute(null)
    setRouteForm({ route_name: '', vehicle_plate: '', driver_name: '', driver_phone: '', capacity: '', departure_time: '', return_time: '', price: '' })
    load()
  }

  const openEditRoute = (r: TransportRoute) => {
    setEditingRoute(r)
    setRouteForm({ route_name: r.route_name, vehicle_plate: r.vehicle_plate, driver_name: r.driver_name, driver_phone: r.driver_phone, capacity: String(r.capacity), departure_time: r.departure_time, return_time: r.return_time, price: String(r.price) })
    setError(''); setShowRouteForm(true)
  }

  const saveAssign = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const { error: insErr } = await supabase.from('transport_assignments').insert({
      school_id: school.id,
      student_id: assignForm.student_id,
      route_id: assignForm.route_id,
      paid: assignForm.paid,
    })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    setError(''); setSaving(false); setShowAssignForm(false)
    setAssignForm({ student_id: '', route_id: '', paid: false })
    load()
  }

  const togglePaid = async (a: TransportAssignment) => {
    const { error: updErr } = await supabase.from('transport_assignments').update({ paid: !a.paid }).eq('id', a.id)
    if (updErr) { setError(updErr.message); return }
    load()
  }

  const removeRoute = async (r: TransportRoute) => {
    if (!confirm(`Supprimer la ligne "${r.route_name}" ?`)) return
    const { error: delErr } = await supabase.from('transport_routes').delete().eq('id', r.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  const removeAssign = async (a: TransportAssignment) => {
    if (!confirm(`Retirer cet élève du transport ?`)) return
    const { error: delErr } = await supabase.from('transport_assignments').delete().eq('id', a.id)
    if (delErr) { setError(delErr.message); return }
    load()
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Transport</h1>
          <p className="text-slate-500 text-sm">{routes.length} ligne(s) · {totalAssigned} élève(s) transporté(s) · Recettes : <span className="font-semibold text-success-600">{formatXAF(totalRevenue)}</span></p>
        </div>
        <div className="flex gap-2">
          {routes.length > 0 && <button onClick={() => setShowAssignForm(true)} className="btn-ghost"><UserPlus className="w-4 h-4" /> Assigner un élève</button>}
          <button onClick={() => { setEditingRoute(null); setRouteForm({ route_name: '', vehicle_plate: '', driver_name: '', driver_phone: '', capacity: '', departure_time: '', return_time: '', price: '' }); setShowRouteForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle ligne</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-brand-50 text-brand-600"><Bus className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Lignes</p>
          <p className="font-display text-xl font-bold text-slate-900">{routes.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-accent-50 text-accent-600"><Bus className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Capacité totale</p>
          <p className="font-display text-xl font-bold text-slate-900">{totalCapacity}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-success-50 text-success-600"><Check className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Élèves assignés</p>
          <p className="font-display text-xl font-bold text-slate-900">{totalAssigned}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-info-100 text-info-700"><Bus className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Recettes transport</p>
          <p className="font-display text-xl font-bold text-slate-900">{formatXAF(totalRevenue)}</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher une ligne, un chauffeur…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Ligne</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Véhicule</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Chauffeur</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Horaires</th>
                <th className="text-right px-4 py-3 font-semibold">Capacité</th>
                <th className="text-right px-4 py-3 font-semibold">Prix/mois</th>
                <th className="text-right px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {filteredRoutes.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-10">Aucune ligne de transport.</td></tr>
              ) : filteredRoutes.map(r => (
                <tr key={r.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-slate-800 font-medium">{r.route_name}</td>
                  <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{r.vehicle_plate || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{r.driver_name || '—'}{r.driver_phone ? ` · ${r.driver_phone}` : ''}</td>
                  <td className="px-4 py-3 text-slate-500 hidden lg:table-cell"><Clock className="w-3 h-3 inline mr-1" />{r.departure_time || '—'} → {r.return_time || '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{r.capacity}</td>
                  <td className="px-4 py-3 text-right font-semibold text-brand-700">{r.price ? formatXAF(r.price) : '—'}</td>
                  <td className="px-4 py-3 text-right"><div className="inline-flex gap-1"><button onClick={() => openEditRoute(r)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"><Pencil className="w-4 h-4" /></button><button onClick={() => removeRoute(r)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {assignments.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <h3 className="font-display font-semibold text-slate-800">Élèves transportés</h3>
            {assignments.length > 0 && <button onClick={() => exportToExcel('transport', 'Transport', assignments.map(a => ({ Élève: `${a.student?.first_name ?? ''} ${a.student?.last_name ?? ''}`, Classe: a.student?.class_name ?? '', Ligne: a.route?.route_name ?? '', 'Prix/mois': a.route?.price ?? 0, Payé: a.paid ? 'Oui' : 'Non' })))} className="btn-ghost text-sm"><FileSpreadsheet className="w-4 h-4" /> Excel</button>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Élève</th>
                  <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Classe</th>
                  <th className="text-left px-4 py-3 font-semibold">Ligne</th>
                  <th className="text-right px-4 py-3 font-semibold">Prix</th>
                  <th className="text-center px-4 py-3 font-semibold">Payé</th>
                  <th className="text-right px-4 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-800 font-medium">{a.student?.first_name} {a.student?.last_name}</td>
                    <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{a.student?.class_name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{a.route?.route_name ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-700">{a.route?.price ? formatXAF(a.route.price) : '—'}</td>
                    <td className="px-4 py-3 text-center"><button onClick={() => togglePaid(a)} className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.paid ? 'bg-success-100 text-success-700' : 'bg-warning-100 text-warning-700'}`}>{a.paid ? 'Payé' : 'En attente'}</button></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => removeAssign(a)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showRouteForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">{editingRoute ? 'Modifier la ligne' : 'Nouvelle ligne de transport'}</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2 sm:col-span-2">{error}</div>}
              <button onClick={() => setShowRouteForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveRoute} className="p-5 grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2"><label className="label">Nom de la ligne *</label><input className="input" required value={routeForm.route_name} onChange={e => setRouteForm({ ...routeForm, route_name: e.target.value })} placeholder="Ligne 1 — Centre-ville" /></div>
              <div><label className="label">Plaque du véhicule</label><input className="input" value={routeForm.vehicle_plate} onChange={e => setRouteForm({ ...routeForm, vehicle_plate: e.target.value })} placeholder="CE-1234-AB" /></div>
              <div><label className="label">Capacité (places)</label><input type="number" className="input" value={routeForm.capacity} onChange={e => setRouteForm({ ...routeForm, capacity: e.target.value })} placeholder="30" /></div>
              <div><label className="label">Chauffeur</label><input className="input" value={routeForm.driver_name} onChange={e => setRouteForm({ ...routeForm, driver_name: e.target.value })} placeholder="Nom du chauffeur" /></div>
              <div><label className="label">Téléphone</label><input className="input" value={routeForm.driver_phone} onChange={e => setRouteForm({ ...routeForm, driver_phone: e.target.value })} placeholder="+225 ..." /></div>
              <div><label className="label">Heure de départ</label><input type="time" className="input" value={routeForm.departure_time} onChange={e => setRouteForm({ ...routeForm, departure_time: e.target.value })} /></div>
              <div><label className="label">Heure de retour</label><input type="time" className="input" value={routeForm.return_time} onChange={e => setRouteForm({ ...routeForm, return_time: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label">Prix mensuel (FCFA)</label><input type="number" className="input" value={routeForm.price} onChange={e => setRouteForm({ ...routeForm, price: e.target.value })} placeholder="15000" /></div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRouteForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bus className="w-4 h-4" />} {editingRoute ? 'Enregistrer' : 'Créer la ligne'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Assigner un élève</h3>
              <button onClick={() => setShowAssignForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveAssign} className="p-5 space-y-4">
              <div><label className="label">Élève *</label>
                <select className="input" required value={assignForm.student_id} onChange={e => setAssignForm({ ...assignForm, student_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div><label className="label">Ligne de transport *</label>
                <select className="input" required value={assignForm.route_id} onChange={e => setAssignForm({ ...assignForm, route_id: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {routes.map(r => <option key={r.id} value={r.id}>{r.route_name} ({r.capacity} places)</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="paid" checked={assignForm.paid} onChange={e => setAssignForm({ ...assignForm, paid: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-brand-600" />
                <label htmlFor="paid" className="text-sm text-slate-600">Transport payé</label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAssignForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Assigner</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
