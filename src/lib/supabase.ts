import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anon) {
  throw new Error(
    "Configuration incomplète : l'adresse du serveur ou la clé publique est manquante. " +
    'Vérifiez que les variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont définies dans le fichier .env, puis relancez l\'application.'
  )
}
if (typeof url !== 'string' || !/^https:\/\/.+\.supabase\.co\/?$/.test(url.replace(/\/$/, ''))) {
  throw new Error("L'adresse du serveur (VITE_SUPABASE_URL) est invalide. Elle doit ressembler à : https://xxxxx.supabase.co")
}

export const supabase = createClient(url, anon, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export type Profile = {
  id: string
  full_name: string
  role: string
  created_at: string
  updated_at: string
}

export type School = {
  id: string
  owner_id: string
  name: string
  short_name: string
  address: string
  city: string
  country: string
  phone: string
  email: string
  primary_color: string
  secondary_color: string
  currency: string
  subscription_plan: 'lite' | 'premium'
  logo_path: string | null
  created_at: string
  updated_at: string
}

export type Student = {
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
}

export type Payment = {
  id: string
  school_id: string
  student_id: string | null
  reference: string
  payer_name: string
  amount: number
  fee_type: string
  payment_method: 'Espèces' | 'Mobile Money' | 'Banque' | 'Carte'
  status: 'paid' | 'pending' | 'cancelled' | 'refunded'
  paid_at: string
  created_at: string
}

export type Attendance = {
  id: string
  school_id: string
  student_id: string
  attendance_date: string
  status: 'present' | 'absent' | 'late' | 'justified'
  note: string
  created_at: string
}

export type Grade = {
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
}

export type GradeHistory = {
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
}

export type PedagogicalSettings = {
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
}

export type Teacher = {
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
}

export type ScheduleSlot = {
  id: string
  school_id: string
  class_name: string
  subject_name: string
  teacher_id: string | null
  day_of_week: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi' | 'Dimanche'
  start_time: string
  end_time: string
  room: string
  created_at: string
}

export type SchoolMember = {
  id: string
  school_id: string
  user_id: string
  role: string
  full_name: string
  phone: string | null
  photo_url: string | null
  service_id: string | null
  function_id: string | null
  role_id: string | null
  status: string
  start_date: string | null
  end_date: string | null
  last_login_at: string | null
  subjects: string[]
  classes: string[]
  levels: string[]
  created_at: string
  updated_at: string
}

export type SchoolService = {
  id: string
  school_id: string
  name: string
  code: string
  description: string | null
  parent_id: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SchoolFunction = {
  id: string
  school_id: string
  service_id: string | null
  name: string
  code: string
  description: string | null
  category: string
  is_teaching: boolean
  is_custom: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export type RoleDefinition = {
  id: string
  school_id: string
  name: string
  code: string
  service_id: string | null
  access_level: number
  is_custom: boolean
  is_active: boolean
  description: string | null
  created_at: string
  updated_at: string
}

export type RolePermission = {
  id: string
  school_id: string
  role_id: string
  module: string
  actions: string[]
  created_at: string
  updated_at: string
}

export type SurveillanceReport = {
  id: string
  school_id: string
  report_number: string
  report_type: string
  report_date: string
  report_time: string | null
  author_id: string | null
  author_name: string
  student_ids: string[]
  student_names: string
  class_name: string | null
  event_type: string | null
  description: string
  action_taken: string | null
  observation: string | null
  status: string
  validated_by: string | null
  validated_at: string | null
  created_at: string
  updated_at: string
}

export type SurveillanceAssignment = {
  id: string
  school_id: string
  member_id: string | null
  member_name: string
  zone: string | null
  building: string | null
  classes: string[]
  start_time: string | null
  end_time: string | null
  day_of_week: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ActivityLog = {
  id: string
  school_id: string
  user_id: string | null
  user_name: string
  action: string
  module: string
  entity_type: string | null
  entity_id: string | null
  description: string | null
  created_at: string
}

export type Message = {
  id: string
  school_id: string
  sender_id: string
  recipient_id: string | null
  subject: string
  body: string
  read_at: string | null
  created_at: string
}

export type TransportRoute = {
  id: string
  school_id: string
  route_name: string
  vehicle_plate: string
  driver_name: string
  driver_phone: string
  capacity: number
  departure_time: string
  return_time: string
  price: number
  created_at: string
}

export type TransportAssignment = {
  id: string
  school_id: string
  student_id: string
  route_id: string
  paid: boolean
  created_at: string
}

export type CanteenMeal = {
  id: string
  school_id: string
  meal_date: string
  meal_type: 'petit_dejeuner' | 'dejeuner' | 'gouter'
  menu: string
  price: number
  servings_planned: number
  created_at: string
}

export type CanteenAttendance = {
  id: string
  school_id: string
  student_id: string
  meal_id: string
  paid: boolean
  created_at: string
}

export type Expense = {
  id: string
  school_id: string
  category: string
  description: string
  amount: number
  expense_date: string
  payment_method: 'Espèces' | 'Mobile Money' | 'Banque' | 'Carte'
  recipient: string
  created_at: string
}

export type SchoolCard = {
  id: string
  school_id: string
  student_id: string
  card_number: string
  academic_year: string
  issued_at: string
  expires_at: string
  status: 'active' | 'expired' | 'cancelled'
  created_at: string
  updated_at: string
}

export type SchoolClass = {
  id: string
  school_id: string
  name: string
  level: string
  capacity: number
  main_teacher_id: string | null
  created_at: string
  updated_at: string
}

export type Subject = {
  id: string
  school_id: string
  name: string
  code: string
  coefficient: number
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ClassSubject = {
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
}

export type AcademicYear = {
  id: string
  school_id: string
  year_label: string
  start_date: string
  end_date: string
  is_active: boolean
  is_closed: boolean
  created_at: string
  updated_at: string
}

export type Faculty = {
  id: string
  school_id: string
  name: string
  code: string
  dean_name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export type Department = {
  id: string
  school_id: string
  faculty_id: string | null
  name: string
  code: string
  head_name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export type Program = {
  id: string
  school_id: string
  faculty_id: string | null
  department_id: string | null
  code: string
  name: string
  description: string
  cycle_type: 'Licence' | 'Master' | 'Doctorat' | 'Autre'
  duration_years: number
  responsible_name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export type Specialty = {
  id: string
  school_id: string
  program_id: string
  code: string
  name: string
  created_at: string
  updated_at: string
}

export type Cycle = {
  id: string
  school_id: string
  name: string
  code: string
  number_of_years: number
  created_at: string
  updated_at: string
}

export type Level = {
  id: string
  school_id: string
  cycle_id: string | null
  name: string
  code: string
  year_number: number
  created_at: string
  updated_at: string
}

export type Group = {
  id: string
  school_id: string
  level_id: string | null
  name: string
  capacity: number
  created_at: string
  updated_at: string
}

export type StudentHigher = {
  id: string
  school_id: string
  matricule: string
  registration_number: string
  first_name: string
  last_name: string
  gender: 'F' | 'M' | 'X'
  birth_date: string | null
  birth_place: string
  nationality: string
  photo_url: string | null
  phone: string
  email: string
  address: string
  city: string
  country: string
  faculty_id: string | null
  department_id: string | null
  program_id: string | null
  specialty_id: string | null
  level_id: string | null
  group_id: string | null
  status: 'pre_registered' | 'registered' | 're_registered' | 'regular' | 'suspended' | 'dropped' | 'graduated' | 'excluded' | 'transferred'
  created_at: string
  updated_at: string
}

export type StudentEnrollmentHigher = {
  id: string
  school_id: string
  student_id: string
  academic_year_id: string | null
  enrollment_type: 'new' | 're_enrollment' | 'transfer'
  program_id: string | null
  level_id: string | null
  group_id: string | null
  enrollment_fee: number
  enrollment_date: string
  receipt_number: string
  payment_status: 'paid' | 'pending' | 'partial' | 'unpaid'
  status: 'active' | 'suspended' | 'cancelled' | 'completed'
  notes: string
  created_at: string
  updated_at: string
}

export type TeachingUnit = {
  id: string
  school_id: string
  code: string
  name: string
  ue_type: 'fundamental' | 'complementary' | 'transversal' | 'free' | 'professional' | 'internship' | 'thesis'
  semester: number
  program_id: string | null
  level_id: string | null
  credits: number
  coefficient: number
  hours: number
  teacher_id: string | null
  teacher_name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export type Semester = {
  id: string
  school_id: string
  academic_year_id: string | null
  level_id: string | null
  name: string
  semester_number: number
  start_date: string | null
  end_date: string | null
  status: 'active' | 'closed'
  created_at: string
  updated_at: string
}

export type TeacherAssignment = {
  id: string
  school_id: string
  teacher_id: string
  teaching_unit_id: string | null
  program_id: string | null
  level_id: string | null
  semester_id: string | null
  group_id: string | null
  role: 'teacher' | 'assistant' | 'course_leader' | 'program_head' | 'department_head' | 'director' | 'dean' | 'admin'
  created_at: string
  updated_at: string
}

export type AssessmentHigher = {
  id: string
  school_id: string
  teaching_unit_id: string
  name: string
  assessment_type: 'quiz' | 'tp' | 'td' | 'continuous' | 'exam' | 'project' | 'internship' | 'thesis' | 'defense'
  weight: number
  max_score: number
  date: string | null
  created_at: string
  updated_at: string
}

export type GradeHigher = {
  id: string
  school_id: string
  student_id: string
  teaching_unit_id: string
  assessment_id: string | null
  semester_id: string | null
  academic_year_id: string | null
  score: number
  max_score: number
  coefficient: number
  credits_earned: number
  decision: 'validated' | 'not_validated' | 'pending' | 'retake' | 'adjourned' | 'deliberation'
  created_at: string
  updated_at: string
}

export type Retake = {
  id: string
  school_id: string
  student_id: string
  teaching_unit_id: string
  academic_year_id: string | null
  semester_id: string | null
  original_score: number
  retake_score: number | null
  final_score: number | null
  decision: 'validated' | 'not_validated' | 'pending' | 'adjourned'
  created_at: string
  updated_at: string
}

export type Room = {
  id: string
  school_id: string
  number: string
  name: string
  capacity: number
  building: string
  room_type: 'classroom' | 'amphitheater' | 'lab' | 'computer_lab' | 'library' | 'meeting_room'
  equipment: string
  available: boolean
  created_at: string
  updated_at: string
}

export type TimetableHigher = {
  id: string
  school_id: string
  teaching_unit_id: string | null
  teacher_id: string | null
  room_id: string | null
  program_id: string | null
  level_id: string | null
  group_id: string | null
  day_of_week: string
  start_time: string
  end_time: string
  created_at: string
}

export type Internship = {
  id: string
  school_id: string
  student_id: string
  program_id: string | null
  company_name: string
  company_address: string
  supervisor_name: string
  supervisor_phone: string
  start_date: string | null
  end_date: string | null
  topic: string
  advisor_name: string
  grade: number | null
  appreciation: string
  status: 'planned' | 'in_progress' | 'completed' | 'validated' | 'not_validated'
  created_at: string
  updated_at: string
}

export type Thesis = {
  id: string
  school_id: string
  student_id: string
  level_id: string | null
  program_id: string | null
  title: string
  director_name: string
  advisor_name: string
  submission_date: string | null
  defense_date: string | null
  grade: number | null
  mention: string
  status: 'in_preparation' | 'submitted' | 'in_review' | 'authorized_for_defense' | 'defended' | 'validated'
  created_at: string
  updated_at: string
}

export type Diploma = {
  id: string
  school_id: string
  student_id: string
  diploma_name: string
  program_id: string | null
  level_id: string | null
  academic_year_id: string | null
  diploma_number: string
  issuance_date: string | null
  mention: string
  created_at: string
  updated_at: string
}

export type FeeHigher = {
  id: string
  school_id: string
  student_id: string
  academic_year_id: string | null
  fee_type: 'enrollment' | 'tuition' | 're_enrollment' | 'lab' | 'library' | 'internship' | 'exam' | 'other'
  amount: number
  amount_paid: number
  due_date: string | null
  created_at: string
  updated_at: string
}

export type PaymentHigher = {
  id: string
  school_id: string
  student_id: string
  fee_id: string | null
  academic_year_id: string | null
  receipt_number: string
  amount: number
  payment_method: string
  payment_date: string
  recorded_by: string
  created_at: string
}

export type AttendanceHigher = {
  id: string
  school_id: string
  student_id: string
  teaching_unit_id: string | null
  session_date: string
  session_type: 'course' | 'tp' | 'td' | 'exam'
  status: 'present' | 'absent' | 'justified'
  remark: string
  created_at: string
}

export type AcademicSettings = {
  id: string
  school_id: string
  grading_scale: number
  pass_threshold: number
  retake_threshold: number
  matricule_prefix: string
  matricule_format: string
  next_sequence: number
  number_of_semesters: number
  ranking_enabled: boolean
  validation_rule: 'credits' | 'average' | 'both'
  min_credits_to_pass: number
  created_at: string
  updated_at: string
}

export type DocumentTemplate = {
  id: string
  school_id: string
  name: string
  doc_type: string
  category: string
  description: string | null
  content: string
  template_format: string
  orientation: string
  page_format: string
  is_active: boolean
  is_default: boolean
  version: number
  academic_year: string | null
  source_file_url: string | null
  source_file_name: string | null
  source_file_type: string
  parsed_content: string | null
  sheet_name: string | null
  generation_mode: string
  pages_count: number
  created_by: string | null
  created_by_name: string | null
  created_at: string
  updated_at: string
}

export type TemplateField = {
  id: string
  school_id: string
  template_id: string
  field_label: string
  field_key: string
  data_source: string
  source_label: string | null
  position: string | null
  page_number: number
  is_table_column: boolean
  column_letter: string | null
  is_required: boolean
  is_custom: boolean
  custom_type: string | null
  sort_order: number
  created_at: string
}

export type TemplateActivityLog = {
  id: string
  school_id: string
  template_id: string | null
  template_name: string | null
  action: string
  description: string | null
  user_id: string | null
  user_name: string | null
  created_at: string
}

export type DocumentTemplateVersion = {
  id: string
  school_id: string
  template_id: string
  version_number: number
  content: string
  modified_by: string | null
  modified_by_name: string | null
  change_note: string | null
  created_at: string
}

export type DocumentHistoryEntry = {
  id: string
  school_id: string
  template_id: string | null
  template_name: string | null
  template_version: number | null
  doc_type: string
  doc_number: string | null
  student_id: string | null
  student_name: string | null
  class_name: string | null
  generated_by: string | null
  generated_by_name: string | null
  academic_year: string | null
  created_at: string
}

export type SchoolIdentity = {
  id: string
  school_id: string
  motto: string | null
  website: string | null
  director_name: string | null
  director_function: string | null
  director_signature_path: string | null
  stamp_path: string | null
  seal_path: string | null
  preferred_font: string
  page_format: string
  created_at: string
  updated_at: string
}

export type ParentStudentLink = {
  id: string
  school_id: string
  parent_user_id: string
  student_id: string
  guardian_id: string | null
  relationship: string
  is_primary: boolean
  can_pickup: boolean
  receives_info: boolean
  created_at: string
}

export type ParentNotification = {
  id: string
  school_id: string
  parent_user_id: string
  student_id: string | null
  type: string
  title: string
  message: string | null
  is_read: boolean
  created_at: string
}

export type ParentAppointment = {
  id: string
  school_id: string
  parent_user_id: string
  student_id: string | null
  staff_user_id: string | null
  staff_name: string | null
  staff_role: string | null
  requested_date: string | null
  requested_time: string | null
  motive: string
  message: string | null
  status: string
  staff_response: string | null
  created_at: string
  updated_at: string
}

export type AbsenceJustification = {
  id: string
  school_id: string
  parent_user_id: string
  student_id: string
  attendance_id: string | null
  reason: string
  comment: string | null
  attachment_path: string | null
  status: string
  reviewed_by: string | null
  reviewed_at: string | null
  review_note: string | null
  created_at: string
}

export type ParentAnnouncement = {
  id: string
  school_id: string
  title: string
  content: string
  category: string
  target_type: string
  target_class: string | null
  target_level: string | null
  target_student_ids: string | null
  created_by: string | null
  created_by_name: string | null
  is_published: boolean
  published_at: string | null
  expires_at: string | null
  created_at: string
}

export type Guardian = {
  id: string
  school_id: string
  first_name: string
  last_name: string
  phone: string | null
  email: string | null
  relationship: string
  profession: string | null
  address: string | null
  photo_url: string | null
  user_id: string | null
  created_at: string
}

export type AuditLog = {
  id: string
  school_id: string
  user_id: string | null
  user_name: string
  action: string
  entity_type: string
  entity_id: string
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
}

export type Enrollment = {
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
}

export type TeacherScheduleEntry = {
  id: string
  school_id: string
  academic_year: string
  period_label: string
  day_of_week: string
  start_time: string
  end_time: string
  planned_duration_min: number
  class_name: string
  subject_name: string
  teacher_id: string | null
  room: string
  lesson_type: 'course' | 'tp' | 'td' | 'exam' | 'supervised_study'
  status: 'scheduled' | 'cancelled' | 'replaced'
  cancel_reason: string
  notes: string
  created_at: string
  updated_at: string
}

export type TeacherAttendance = {
  id: string
  school_id: string
  schedule_entry_id: string
  teacher_id: string | null
  attendance_date: string
  check_in_at: string | null
  check_in_status: 'pending' | 'present' | 'late' | 'absent' | 'cancelled' | 'replaced'
  late_minutes: number
  actual_start_time: string | null
  actual_end_time: string | null
  actual_duration_min: number | null
  overtime_minutes: number
  validator_id: string | null
  validated_at: string | null
  observation: string
  replacement_teacher_id: string | null
  replacement_reason: string
  payroll_status: 'not_ready' | 'ready' | 'validated' | 'locked'
  payroll_validated_at: string | null
  payroll_validated_by: string | null
  created_at: string
  updated_at: string
}

export type TeacherPayrollSettings = {
  id: string
  school_id: string
  teacher_id: string
  pay_type: 'hourly' | 'fixed_monthly' | 'fixed_plus_overtime'
  hourly_rate: number
  overtime_rate: number
  fixed_monthly_salary: number
  monthly_target_hours: number
  effective_from: string
  effective_to: string | null
  created_at: string
  updated_at: string
}

export type TeacherPayrollPeriod = {
  id: string
  school_id: string
  teacher_id: string
  period_month: number
  period_year: number
  planned_hours_min: number
  validated_hours_min: number
  overtime_hours_min: number
  absent_hours_min: number
  late_minutes_total: number
  normal_pay: number
  overtime_pay: number
  total_pay: number
  status: 'draft' | 'validated' | 'locked'
  validated_at: string | null
  validated_by: string | null
  locked_at: string | null
  locked_by: string | null
  created_at: string
  updated_at: string
}

export type TeacherAuditLog = {
  id: string
  school_id: string
  user_id: string | null
  user_name: string
  action: string
  entity_type: string
  entity_id: string
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  reason: string
  created_at: string
}
