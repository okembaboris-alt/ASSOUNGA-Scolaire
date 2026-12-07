import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { DoorOpen, Plus, X } from 'lucide-react'

type Room = {
  id: string; number: string; name: string; capacity: number; building: string;
  room_type: string; equipment: string; available: boolean
}

const ROOM_TYPES: Record<string, string> = {
  classroom: 'Salle de cours', amphitheater: 'Amphithéâtre', lab: 'Laboratoire',
  computer_lab: 'Salle informatique', library: 'Bibliothèque', meeting_room: 'Salle de réunion',
}

export default function HigherRooms() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const { data } = await supabase.from('rooms').select('*').eq('school_id', school.id).order('name')
    setRooms(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const save = async () => {
    setSaving(true); setError('')
    if (!schoolId) { setSaving(false); return }
    const { error: e } = await supabase.from('rooms').insert({
      school_id: schoolId,
      number: form.number ?? '',
      name: form.name,
      capacity: parseInt(form.capacity) || 50,
      building: form.building ?? '',
      room_type: form.room_type ?? 'classroom',
      equipment: form.equipment ?? '',
      available: form.available !== 'false',
    })
    if (e) setError(e.message); else { setShowForm(false); load() }
    setSaving(false)
  }

  const toggleAvailable = async (r: Room) => {
    await supabase.from('rooms').update({ available: !r.available }).eq('id', r.id)
    load()
  }

  const remove = async (id: string) => {
    if (!confirm('Supprimer cette salle ?')) return
    await supabase.from('rooms').delete().eq('id', id)
    load()
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="page-kicker">Enseignement supérieur</span>
          <h1 className="page-heading mt-1">Salles</h1>
          <p className="text-sm text-slate-500 mt-1">{rooms.length} salle(s)</p>
        </div>
        <button onClick={() => { setError(''); setForm({ number: '', name: '', capacity: '50', building: '', room_type: 'classroom', equipment: '', available: 'true' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Nouvelle salle</button>
      </div>

      {error && <div className="card p-3 border-danger-200 bg-danger-50 text-sm text-danger-700">{error}</div>}

      {rooms.length === 0 ? (
        <div className="empty-state card p-8"><DoorOpen className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune salle créée</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map(r => (
            <div key={r.id} className="card p-5">
              <div className="flex justify-between items-start mb-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><DoorOpen className="w-5 h-5" /></div>
                <span className={`badge ${r.available ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{r.available ? 'Disponible' : 'Indisponible'}</span>
              </div>
              <p className="font-display font-bold text-slate-900">{r.name}</p>
              {r.number && <p className="text-xs text-slate-400 font-mono mt-0.5">N° {r.number}</p>}
              <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                <p>Capacité: {r.capacity} places</p>
                <p>Type: {ROOM_TYPES[r.room_type] ?? r.room_type}</p>
                {r.building && <p>Bâtiment: {r.building}</p>}
                {r.equipment && <p>Équipement: {r.equipment}</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => toggleAvailable(r)} className="btn-ghost text-xs px-3 py-1.5">{r.available ? 'Marquer indispo.' : 'Marquer dispo.'}</button>
                <button onClick={() => remove(r.id)} className="btn-danger text-xs px-2 py-1 ml-auto">Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="section-title">Nouvelle salle</h3><button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Nom</label><input className="input" placeholder="Amphi A" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div><label className="label">Numéro</label><input className="input" placeholder="101" value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Capacité</label><input type="number" className="input" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} /></div>
                <div><label className="label">Bâtiment</label><input className="input" value={form.building} onChange={e => setForm({ ...form, building: e.target.value })} /></div>
              </div>
              <div><label className="label">Type</label><select className="input" value={form.room_type} onChange={e => setForm({ ...form, room_type: e.target.value })}>{Object.entries(ROOM_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label className="label">Équipement</label><input className="input" placeholder="Projecteur, tableau interactif…" value={form.equipment} onChange={e => setForm({ ...form, equipment: e.target.value })} /></div>
              <button onClick={save} disabled={saving || !form.name} className="btn-primary w-full">{saving ? 'Enregistrement…' : 'Créer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
