import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CalendarCheck, Plus, X } from 'lucide-react'

type StudentHigher = { id: string; matricule: string; first_name: string; last_name: string }
type TeachingUnit = { id: string; code: string; name: string }
type AttendanceHigher = { id: string; student_id: string; teaching_unit_id: string | null; session_date: string; status: string; remark: string }

export default function HigherAttendance() {
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentHigher[]>([])
  const [units, setUnits] = useState<TeachingUnit[]>([])
  const [records, setRecords] = useState<AttendanceHigher[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUnit, setSelectedUnit] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [statusMap, setStatusMap] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [schoolId, setSchoolId] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: school } = await supabase.from('schools').select('id').eq('owner_id', user.id).maybeSingle()
    if (!school) { setLoading(false); return }
    setSchoolId(school.id)
    const [sRes, uRes] = await Promise.all([
      supabase.from('students_higher').select('id, matricule, first_name, last_name').eq('school_id', school.id).order('last_name'),
      supabase.from('teaching_units').select('id, code, name').eq('school_id', school.id).order('name'),
    ])
    setStudents(sRes.data ?? [])
    setUnits(uRes.data ?? [])
    if (uRes.data && uRes.data.length > 0) setSelectedUnit(uRes.data[0].id)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const loadRecords = async () => {
    if (!schoolId || !selectedUnit || !selectedDate) return
    const { data } = await supabase.from('attendance_higher').select('*').eq('school_id', schoolId).eq('teaching_unit_id', selectedUnit).eq('session_date', selectedDate)
    setRecords(data ?? [])
    const map: Record<string, string> = {}
    ;(data ?? []).forEach(r => { map[r.student_id] = r.status })
    setStatusMap(map)
  }

  useEffect(() => { if (selectedUnit && selectedDate) loadRecords() }, [selectedUnit, selectedDate, schoolId])

  const saveAll = async () => {
    setSaving(true)
    if (!schoolId || !selectedUnit) { setSaving(false); return }
    for (const student of students) {
      const status = statusMap[student.id] ?? 'present'
      const existing = records.find(r => r.student_id === student.id)
      if (existing) {
        await supabase.from('attendance_higher').update({ status }).eq('id', existing.id)
      } else {
        await supabase.from('attendance_higher').insert({
          school_id: schoolId, student_id: student.id, teaching_unit_id: selectedUnit,
          session_date: selectedDate, status, session_type: 'course',
        })
      }
    }
    await loadRecords()
    setSaving(false)
  }

  if (loading) return <div className="space-y-4"><div className="skeleton h-32" /><div className="skeleton h-64" /></div>

  const presentCount = Object.values(statusMap).filter(s => s === 'present').length
  const absentCount = Object.values(statusMap).filter(s => s === 'absent').length

  return (
    <div className="space-y-6">
      <div>
        <span className="page-kicker">Enseignement supérieur</span>
        <h1 className="page-heading mt-1">Absences</h1>
        <p className="text-sm text-slate-500 mt-1">Faire l'appel par UE et par séance</p>
      </div>

      {units.length === 0 ? (
        <div className="empty-state card p-8"><CalendarCheck className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucune UE créée</p></div>
      ) : students.length === 0 ? (
        <div className="empty-state card p-8"><CalendarCheck className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun étudiant inscrit</p></div>
      ) : (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <select className="input max-w-xs" value={selectedUnit} onChange={e => setSelectedUnit(e.target.value)}>
              {units.map(u => <option key={u.id} value={u.id}>{u.code} — {u.name}</option>)}
            </select>
            <input type="date" className="input max-w-xs" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
            <button onClick={saveAll} disabled={saving} className="btn-primary">{saving ? 'Enregistrement…' : 'Enregistrer l\'appel'}</button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="stat-card"><p className="text-2xl font-display font-bold text-slate-900">{students.length}</p><p className="text-xs text-slate-500">Total</p></div>
            <div className="stat-card"><p className="text-2xl font-display font-bold text-success-600">{presentCount}</p><p className="text-xs text-slate-500">Présents</p></div>
            <div className="stat-card"><p className="text-2xl font-display font-bold text-danger-600">{absentCount}</p><p className="text-xs text-slate-500">Absents</p></div>
          </div>

          <div className="table-shell overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr>
                <th className="text-left px-4 py-3">Matricule</th>
                <th className="text-left px-4 py-3">Étudiant</th>
                <th className="text-left px-4 py-3">Statut</th>
              </tr></thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.matricule}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{s.first_name} {s.last_name}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {['present', 'absent', 'justified'].map(st => (
                          <button key={st} onClick={() => setStatusMap({ ...statusMap, [s.id]: st })}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${(statusMap[s.id] ?? 'present') === st ? st === 'present' ? 'bg-success-100 text-success-700' : st === 'absent' ? 'bg-danger-100 text-danger-700' : 'bg-warning-100 text-warning-700' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}>
                            {st === 'present' ? 'Présent' : st === 'absent' ? 'Absent' : 'Justifié'}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
