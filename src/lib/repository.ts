import { supabase, type Student, type Teacher, type SchoolClass, type Subject, type Enrollment, type Attendance } from './supabase'
import {
  db, newId, getMeta, setMeta,
  type LocalStudent, type LocalTeacher, type LocalSchoolClass, type LocalSubject, type LocalEnrollment, type LocalAttendance,
  type LocalGrade, type LocalGradeHistory, type LocalClassSubject, type LocalPedagoSettings, type OutboxOp,
} from './localdb'

type SyncStatus = 'synced' | 'offline' | 'syncing' | 'error'

const SIM_KEY = 'assounga-simulate-offline'

export function isOfflineSimulated(): boolean {
  try { return localStorage.getItem(SIM_KEY) === '1' } catch { return false }
}

export function setOfflineSimulated(on: boolean): void {
  try {
    if (on) localStorage.setItem(SIM_KEY, '1')
    else localStorage.removeItem(SIM_KEY)
  } catch {}
  notify()
  if (!on && navigator.onLine) void syncNow()
}

function effectivelyOnline(): boolean {
  return navigator.onLine && !isOfflineSimulated()
}

type Listeners = Set<(status: SyncStatus, pending: number) => void>
const listeners: Listeners = new Set()
let currentStatus: SyncStatus = navigator.onLine ? 'synced' : 'offline'
let currentPending = 0

function notify() {
  listeners.forEach(fn => fn(currentStatus, currentPending))
}

export function onSyncStatus(fn: (status: SyncStatus, pending: number) => void): () => void {
  listeners.add(fn)
  fn(currentStatusFor(), currentPending)
  return () => listeners.delete(fn)
}

function setStatus(status: SyncStatus) {
  currentStatus = status
  notify()
}

function currentStatusFor(): SyncStatus {
  if (!effectivelyOnline()) return 'offline'
  return currentStatus === 'offline' ? 'synced' : currentStatus
}

export async function refreshPendingCount(): Promise<void> {
  const [ops, photos] = await Promise.all([
    db.outbox.count(),
    db.photos.where('synced').equals(0).count(),
  ])
  currentPending = ops + photos
  currentStatus = currentStatusFor()
  notify()
}

type EntityTypes = {
  students: LocalStudent
  teachers: LocalTeacher
  classes: LocalSchoolClass
  subjects: LocalSubject
  enrollments: LocalEnrollment
  attendance: LocalAttendance
  grades: LocalGrade
  grade_history: LocalGradeHistory
  class_subjects: LocalClassSubject
  pedago_settings: LocalPedagoSettings
}

type TableName = keyof EntityTypes

const TABLES: TableName[] = ['students', 'teachers', 'classes', 'subjects', 'enrollments', 'attendance', 'grades', 'grade_history', 'class_subjects', 'pedago_settings']

function localToRemote<T extends TableName>(table: T, row: EntityTypes[T]): Student | Teacher | SchoolClass | Subject | Enrollment {
  const { synced_at: _s, dirty: _d, ...rest } = row
  return rest as unknown as Student | Teacher | SchoolClass | Subject | Enrollment
}

function remoteToLocal<T extends TableName>(table: T, row: any): EntityTypes[T] {
  const { synced_at: _s, dirty: _d, ...rest } = row
  return { ...rest, synced_at: new Date().toISOString(), dirty: 0 as const } as EntityTypes[T]
}

async function enqueue(op: OutboxOp, table: TableName, row: { id: string; school_id: string } & Record<string, unknown>) {
  await db.outbox.add({
    table,
    op,
    row_id: row.id,
    school_id: row.school_id,
    payload: op === 'delete' ? null : { ...row },
    created_at: Date.now(),
    attempts: 0,
    last_error: null,
  })
  await refreshPendingCount()
  if (effectivelyOnline()) void syncNow()
}

async function pullTable(table: TableName, schoolId: string): Promise<void> {
  const { data, error } = await supabase.from(table).select('*').eq('school_id', schoolId)
  if (error) throw error
  const remote = (data ?? []) as any[]
  const localRows = await (db[table] as any).where('school_id').equals(schoolId).toArray() as any[]
  const localById = new Map(localRows.map(r => [r.id, r]))
  const remoteIds = new Set(remote.map(r => r.id))

  for (const r of remote) {
    const local = localById.get(r.id)
    if (!local || local.dirty === 0) {
      await (db[table] as any).put(remoteToLocal(table, r))
    }
  }

  for (const local of localRows) {
    if (!remoteIds.has(local.id) && local.dirty === 0) {
      await (db[table] as any).delete(local.id)
    }
  }
}

let syncing = false

export async function syncNow(): Promise<void> {
  if (syncing) return
  if (!effectivelyOnline()) return
  syncing = true
  setStatus('syncing')
  try {
    const pendingOps = await db.outbox.orderBy('created_at').toArray()
    for (const entry of pendingOps) {
      try {
        if (entry.op === 'delete') {
          const { error } = await supabase.from(entry.table).delete().eq('id', entry.row_id)
          if (error) throw error
        } else if (entry.op === 'insert') {
          const payload = entry.payload ?? {}
          const { error } = await supabase.from(entry.table).insert(payload)
          if (error) {
            if (error.code === '23505') {
              const { error: updErr } = await supabase.from(entry.table).update(payload).eq('id', entry.row_id)
              if (updErr) throw updErr
            } else {
              throw error
            }
          }
        } else {
          const payload = entry.payload ?? {}
          const { error } = await supabase.from(entry.table).update(payload).eq('id', entry.row_id)
          if (error) throw error
        }
        await db.outbox.delete(entry.id!)
      } catch (err: any) {
        entry.attempts += 1
        entry.last_error = String(err?.message ?? err)
        await db.outbox.put(entry)
        if (entry.attempts >= 5) {
          setStatus('error')
          syncing = false
          await refreshPendingCount()
          return
        }
      }
    }

    const lastSchool = await getMeta('last_school_id')
    if (lastSchool) {
      for (const t of TABLES) await pullTable(t, lastSchool)
    }
    await setMeta('last_sync_at', new Date().toISOString())
    currentPending = await db.outbox.count() + (await db.photos.where('synced').equals(0).count())
    setStatus(currentPending > 0 ? 'error' : 'synced')
    if (currentPending === 0) void pushPendingPhotos()
  } finally {
    syncing = false
  }
}

export async function cacheAllForSchool(schoolId: string): Promise<void> {
  await setMeta('last_school_id', schoolId)
  if (!effectivelyOnline()) return
  for (const t of TABLES) await pullTable(t, schoolId)
}

async function getSchoolId(userOwnerId: string): Promise<{ id: string } | null> {
  const cached = await getMeta('last_school_id')
  if (cached) return { id: cached }
  const { data, error } = await supabase.from('schools').select('id').eq('owner_id', userOwnerId).maybeSingle()
  if (error) throw error
  if (!data) return null
  await setMeta('last_school_id', data.id)
  return data as { id: string }
}

export function makeGradeRepo() {
  return {
    async list(schoolId: string): Promise<LocalGrade[]> {
      return db.grades.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => b.created_at.localeCompare(a.created_at))
      )
    },
    async insert(row: Omit<LocalGrade, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalGrade> {
      const now = new Date().toISOString()
      const full: LocalGrade = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.grades.put(full)
      await enqueue('insert', 'grades', full)
      return full
    },
    async update(id: string, changes: Partial<LocalGrade>): Promise<void> {
      const existing = await db.grades.get(id)
      if (!existing) throw new Error('Note introuvable sur cet appareil.')
      const updated: LocalGrade = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.grades.put(updated)
      await enqueue('update', 'grades', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.grades.get(id)
      if (!existing) return
      await db.grades.delete(id)
      await db.grade_history.where('grade_id').equals(id).delete()
      await enqueue('delete', 'grades', existing)
    },
    async removeWithHistory(id: string, schoolId: string): Promise<void> {
      const existing = await db.grades.get(id)
      if (!existing) return
      const historyRows = await db.grade_history.where('grade_id').equals(id).toArray()
      await db.transaction('rw', db.grades, db.grade_history, db.outbox, async () => {
        await db.grades.delete(id)
        for (const h of historyRows) {
          await db.grade_history.delete(h.id)
          await db.outbox.add({ table: 'grade_history', op: 'delete', row_id: h.id, school_id: h.school_id, payload: null, created_at: Date.now(), attempts: 0, last_error: null })
        }
        await db.outbox.add({ table: 'grades', op: 'delete', row_id: id, school_id: schoolId, payload: null, created_at: Date.now(), attempts: 0, last_error: null })
      })
      await refreshPendingCount()
      if (effectivelyOnline()) void syncNow()
    },
    async upsertWithHistory(payload: Omit<LocalGrade, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { id?: string; school_id: string }, existing: LocalGrade | undefined, historyRecord: Omit<LocalGradeHistory, 'id' | 'grade_id' | 'created_at' | 'synced_at' | 'dirty'> | null): Promise<void> {
      const now = new Date().toISOString()
      await db.transaction('rw', db.grades, db.grade_history, db.outbox, async () => {
        let gradeId = existing?.id ?? await newId()
        const full: LocalGrade = {
          ...(existing ?? {}), ...payload, id: gradeId,
          created_at: existing?.created_at ?? now, updated_at: now, synced_at: null, dirty: 1,
        } as LocalGrade
        await db.grades.put(full)
        if (historyRecord) {
          const h: LocalGradeHistory = {
            ...historyRecord, id: await newId(), grade_id: gradeId,
            created_at: now, synced_at: null, dirty: 1,
          }
          await db.grade_history.put(h)
          await db.outbox.add({ table: 'grade_history', op: 'insert', row_id: h.id, school_id: h.school_id, payload: { ...h }, created_at: Date.now(), attempts: 0, last_error: null })
        }
        await db.outbox.add({
          table: 'grades', op: existing ? 'update' : 'insert', row_id: gradeId, school_id: full.school_id,
          payload: { ...full }, created_at: Date.now(), attempts: 0, last_error: null,
        })
      })
      await refreshPendingCount()
      if (effectivelyOnline()) void syncNow()
    },
  }
}

export function makeGradeHistoryRepo() {
  return {
    async listForGrade(gradeId: string): Promise<LocalGradeHistory[]> {
      return db.grade_history.where('grade_id').equals(gradeId).toArray().then(rows =>
        rows.sort((a, b) => b.created_at.localeCompare(a.created_at))
      )
    },
  }
}

export function makeClassSubjectRepo() {
  return {
    async list(schoolId: string): Promise<LocalClassSubject[]> {
      return db.class_subjects.where('school_id').equals(schoolId).toArray()
    },
  }
}

export function makePedagoSettingsRepo() {
  return {
    async get(schoolId: string): Promise<LocalPedagoSettings | null> {
      const rows = await db.pedago_settings.where('school_id').equals(schoolId).toArray()
      return rows.find(p => p.class_name === null && p.level_name === null) ?? null
    },
    async save(settings: LocalPedagoSettings): Promise<void> {
      const updated: LocalPedagoSettings = { ...settings, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.pedago_settings.put(updated)
      await enqueue('update', 'pedago_settings', updated)
    },
  }
}

export function makeStudentRepo() {
  return {
    async list(schoolId: string): Promise<LocalStudent[]> {
      return db.students.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => b.created_at.localeCompare(a.created_at))
      )
    },
    async insert(row: Omit<LocalStudent, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalStudent> {
      const now = new Date().toISOString()
      const full: LocalStudent = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.students.put(full)
      await enqueue('insert', 'students', full)
      return full
    },
    async update(id: string, changes: Partial<LocalStudent>): Promise<void> {
      const existing = await db.students.get(id)
      if (!existing) throw new Error('Élève introuvable sur cet appareil.')
      const updated: LocalStudent = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.students.put(updated)
      await enqueue('update', 'students', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.students.get(id)
      if (!existing) return
      await db.students.delete(id)
      await enqueue('delete', 'students', existing)
    },
  }
}

export function makeTeacherRepo() {
  return {
    async list(schoolId: string): Promise<LocalTeacher[]> {
      return db.teachers.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => a.last_name.localeCompare(b.last_name))
      )
    },
    async insert(row: Omit<LocalTeacher, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalTeacher> {
      const now = new Date().toISOString()
      const full: LocalTeacher = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.teachers.put(full)
      await enqueue('insert', 'teachers', full)
      return full
    },
    async update(id: string, changes: Partial<LocalTeacher>): Promise<void> {
      const existing = await db.teachers.get(id)
      if (!existing) throw new Error('Enseignant introuvable sur cet appareil.')
      const updated: LocalTeacher = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.teachers.put(updated)
      await enqueue('update', 'teachers', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.teachers.get(id)
      if (!existing) return
      await db.teachers.delete(id)
      await enqueue('delete', 'teachers', existing)
    },
  }
}

export function makeClassRepo() {
  return {
    async list(schoolId: string): Promise<LocalSchoolClass[]> {
      return db.classes.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => a.name.localeCompare(b.name))
      )
    },
    async insert(row: Omit<LocalSchoolClass, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalSchoolClass> {
      const now = new Date().toISOString()
      const full: LocalSchoolClass = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.classes.put(full)
      await enqueue('insert', 'classes', full)
      return full
    },
    async update(id: string, changes: Partial<LocalSchoolClass>): Promise<void> {
      const existing = await db.classes.get(id)
      if (!existing) throw new Error('Classe introuvable sur cet appareil.')
      const updated: LocalSchoolClass = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.classes.put(updated)
      await enqueue('update', 'classes', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.classes.get(id)
      if (!existing) return
      await db.classes.delete(id)
      await enqueue('delete', 'classes', existing)
    },
  }
}

export function makeSubjectRepo() {
  return {
    async list(schoolId: string): Promise<LocalSubject[]> {
      return db.subjects.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => a.name.localeCompare(b.name))
      )
    },
    async insert(row: Omit<LocalSubject, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalSubject> {
      const now = new Date().toISOString()
      const full: LocalSubject = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.subjects.put(full)
      await enqueue('insert', 'subjects', full)
      return full
    },
    async update(id: string, changes: Partial<LocalSubject>): Promise<void> {
      const existing = await db.subjects.get(id)
      if (!existing) throw new Error('Matière introuvable sur cet appareil.')
      const updated: LocalSubject = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.subjects.put(updated)
      await enqueue('update', 'subjects', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.subjects.get(id)
      if (!existing) return
      await db.subjects.delete(id)
      await enqueue('delete', 'subjects', existing)
    },
  }
}

export function makeEnrollmentRepo() {
  return {
    async list(schoolId: string): Promise<LocalEnrollment[]> {
      return db.enrollments.where('school_id').equals(schoolId).toArray().then(rows =>
        rows.sort((a, b) => b.created_at.localeCompare(a.created_at))
      )
    },
    async insert(row: Omit<LocalEnrollment, 'id' | 'created_at' | 'updated_at' | 'synced_at' | 'dirty'> & { school_id: string }): Promise<LocalEnrollment> {
      const now = new Date().toISOString()
      const full: LocalEnrollment = { ...row, id: await newId(), created_at: now, updated_at: now, synced_at: null, dirty: 1 }
      await db.enrollments.put(full)
      await enqueue('insert', 'enrollments', full)
      return full
    },
    async update(id: string, changes: Partial<LocalEnrollment>): Promise<void> {
      const existing = await db.enrollments.get(id)
      if (!existing) throw new Error('Inscription introuvable sur cet appareil.')
      const updated: LocalEnrollment = { ...existing, ...changes, updated_at: new Date().toISOString(), dirty: 1, synced_at: null }
      await db.enrollments.put(updated)
      await enqueue('update', 'enrollments', updated)
    },
    async remove(id: string): Promise<void> {
      const existing = await db.enrollments.get(id)
      if (!existing) return
      await db.enrollments.delete(id)
      await enqueue('delete', 'enrollments', existing)
    },
  }
}

export function makeAttendanceRepo() {
  return {
    async listForDate(schoolId: string, date: string): Promise<LocalAttendance[]> {
      return db.attendance.where('school_id').equals(schoolId).filter(a => a.attendance_date === date).toArray()
    },
    async replaceForDate(schoolId: string, date: string, studentIds: string[], statuses: Record<string, LocalAttendance['status']>): Promise<void> {
      const now = new Date().toISOString()
      await db.transaction('rw', db.attendance, db.outbox, async () => {
        const existing = await db.attendance.where('school_id').equals(schoolId).filter(a => a.attendance_date === date && studentIds.includes(a.student_id)).toArray()
        for (const row of existing) {
          await db.attendance.delete(row.id)
          await db.outbox.add({ table: 'attendance', op: 'delete', row_id: row.id, school_id: row.school_id, payload: null, created_at: Date.now(), attempts: 0, last_error: null })
        }
        for (const sid of studentIds) {
          const status = statuses[sid]
          if (!status) continue
          const row: LocalAttendance = {
            id: await newId(), school_id: schoolId, student_id: sid, attendance_date: date,
            status, note: '', created_at: now, updated_at: now, synced_at: null, dirty: 1,
          }
          await db.attendance.put(row)
          await db.outbox.add({ table: 'attendance', op: 'insert', row_id: row.id, school_id: schoolId, payload: { ...row }, created_at: Date.now(), attempts: 0, last_error: null })
        }
      })
      await refreshPendingCount()
      if (effectivelyOnline()) void syncNow()
    },
  }
}

export type { SyncStatus }
export { localToRemote }

export async function saveStudentPhotoLocally(schoolId: string, studentId: string, dataUrl: string): Promise<void> {
  await db.photos.put({ student_id: studentId, school_id: schoolId, data_url: dataUrl, synced: 0 })
  await refreshPendingCount()
  if (effectivelyOnline()) void syncNow()
}

export async function getStudentPhotoLocal(studentId: string): Promise<string | null> {
  const row = await db.photos.get(studentId)
  return row?.data_url ?? null
}

export async function pushPendingPhotos(): Promise<void> {
  if (!effectivelyOnline()) return
  const pending = await db.photos.where('synced').equals(0).toArray()
  for (const row of pending) {
    try {
      const blob = await (await fetch(row.data_url)).blob()
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `${row.school_id}/${row.student_id}.${ext}`
      const { error } = await supabase.storage.from('student-photos').upload(path, blob, { upsert: true })
      if (error) throw error
      const { data: pub } = supabase.storage.from('student-photos').getPublicUrl(path)
      await supabase.from('students').update({ photo_url: pub.publicUrl }).eq('id', row.student_id)
      await db.students.update(row.student_id, { photo_url: pub.publicUrl })
      await db.photos.put({ ...row, synced: 1 })
    } catch {
      return
    }
  }
}
