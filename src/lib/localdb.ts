import Dexie, { type Table } from 'dexie'

export type LocalStudent = {
  id: string
  school_id: string
  registration_number: string
  first_name: string
  last_name: string
  gender: 'F' | 'M' | 'X'
  birth_date: string | null
  class_name: string
  level_name: string
  status: 'active' | 'transferred' | 'excluded' | 'graduated' | 'archived'
  guardian_name: string
  guardian_phone: string
  photo_url: string | null
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalTeacher = {
  id: string
  school_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  subjects: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalSchoolClass = {
  id: string
  school_id: string
  name: string
  level: string
  capacity: number
  main_teacher_id: string | null
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalSubject = {
  id: string
  school_id: string
  name: string
  code: string
  coefficient: number
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalEnrollment = {
  id: string
  school_id: string
  enrollment_number: string
  academic_year: string
  enrollment_type: 'Nouvelle' | 'Réinscription'
  status: 'pending' | 'approved' | 'rejected' | 'converted'
  first_name: string
  last_name: string
  registration_number: string
  gender: 'F' | 'M' | 'X'
  birth_date: string | null
  birth_place: string
  nationality: string
  address: string
  phone: string
  requested_class: string
  previous_class: string
  previous_school: string
  previous_year: string
  regime: 'Internat' | 'Externat'
  father_name: string
  father_profession: string
  father_phone: string
  father_address: string
  mother_name: string
  mother_profession: string
  mother_phone: string
  mother_address: string
  emergency_name: string
  emergency_relation: string
  emergency_phone: string
  emergency_address: string
  registration_fee: number
  tuition_fee: number
  amount_paid: number
  payment_method: 'Espèces' | 'Mobile Money' | 'Banque' | 'Carte'
  payment_reference: string
  documents: string[]
  notes: string
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalGrade = {
  id: string
  school_id: string
  student_id: string
  subject_name: string
  assessment_name: string
  assessment_type: string
  period_name: string
  academic_year: string
  score: number
  max_score: number
  coefficient: number
  teacher_name: string
  validated: boolean
  grade_status: 'draft' | 'validated'
  is_absent: boolean
  is_exempt: boolean
  not_graded: boolean
  modified_by: string | null
  modification_reason: string | null
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalGradeHistory = {
  id: string
  school_id: string
  grade_id: string
  old_score: number | null
  new_score: number | null
  old_max_score: number | null
  new_max_score: number | null
  modified_by: string
  modification_reason: string | null
  created_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalClassSubject = {
  id: string
  school_id: string
  academic_year: string
  class_id: string
  subject_id: string
  coefficient: number
  teacher_id: string | null
  volume_horaire: number
  status: string
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalPedagoSettings = {
  id: string
  school_id: string
  academic_year: string
  level_name: string | null
  class_name: string | null
  formula_type: 'simple' | 'weighted'
  devoir_pct: number
  composition_pct: number
  default_max_score: number
  allowed_max_scores: string[]
  evaluation_types: string[]
  absence_behavior: 'zero' | 'skip'
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

export type LocalStudentPhoto = {
  student_id: string
  school_id: string
  data_url: string
  synced: 0 | 1
}

export type OutboxOp = 'insert' | 'update' | 'delete'

export type OutboxEntry = {
  id?: number
  table: string
  op: OutboxOp
  row_id: string
  school_id: string
  payload: Record<string, unknown> | null
  created_at: number
  attempts: number
  last_error: string | null
}

export type SyncStateMeta = {
  key: string
  value: string
}

export type LocalAttendance = {
  id: string
  school_id: string
  student_id: string
  attendance_date: string
  status: 'present' | 'absent' | 'late' | 'justified'
  note: string
  created_at: string
  updated_at: string
  synced_at: string | null
  dirty: 0 | 1
}

class AssoungaLocalDB extends Dexie {
  students!: Table<LocalStudent, string>
  teachers!: Table<LocalTeacher, string>
  classes!: Table<LocalSchoolClass, string>
  subjects!: Table<LocalSubject, string>
  enrollments!: Table<LocalEnrollment, string>
  attendance!: Table<LocalAttendance, string>
  grades!: Table<LocalGrade, string>
  grade_history!: Table<LocalGradeHistory, string>
  class_subjects!: Table<LocalClassSubject, string>
  pedago_settings!: Table<LocalPedagoSettings, string>
  photos!: Table<LocalStudentPhoto, string>
  outbox!: Table<OutboxEntry, number>
  meta!: Table<SyncStateMeta, string>

  constructor() {
    super('assounga-local')
    this.version(1).stores({
      students: 'id, school_id, class_name, status, dirty',
      teachers: 'id, school_id, status, dirty',
      classes: 'id, school_id, level, dirty',
      subjects: 'id, school_id, dirty',
      enrollments: 'id, school_id, status, dirty',
      outbox: '++id, table, row_id, created_at',
      meta: 'key',
    })
    this.version(2).stores({
      attendance: 'id, school_id, student_id, attendance_date, dirty',
    })
    this.version(3).stores({
      grades: 'id, school_id, student_id, period_name, dirty',
      grade_history: 'id, school_id, grade_id, dirty',
      class_subjects: 'id, school_id, class_id, subject_id, dirty',
      pedago_settings: 'id, school_id, dirty',
      photos: 'student_id, school_id, synced',
    })
  }
}

export const db = new AssoungaLocalDB()

export async function newId(): Promise<string> {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'loc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
}

export async function getMeta(key: string): Promise<string | null> {
  const row = await db.meta.get(key)
  return row?.value ?? null
}

export async function setMeta(key: string, value: string): Promise<void> {
  await db.meta.put({ key, value })
}

export async function clearSchoolLocalData(schoolId: string): Promise<void> {
  await db.transaction('rw', [db.students, db.teachers, db.classes, db.subjects, db.enrollments, db.attendance, db.grades, db.grade_history, db.class_subjects, db.pedago_settings, db.photos], async () => {
    await db.students.where('school_id').equals(schoolId).delete()
    await db.teachers.where('school_id').equals(schoolId).delete()
    await db.classes.where('school_id').equals(schoolId).delete()
    await db.subjects.where('school_id').equals(schoolId).delete()
    await db.enrollments.where('school_id').equals(schoolId).delete()
    await db.attendance.where('school_id').equals(schoolId).delete()
    await db.grades.where('school_id').equals(schoolId).delete()
    await db.grade_history.where('school_id').equals(schoolId).delete()
    await db.class_subjects.where('school_id').equals(schoolId).delete()
    await db.pedago_settings.where('school_id').equals(schoolId).delete()
    await db.photos.where('school_id').equals(schoolId).delete()
  })
}
