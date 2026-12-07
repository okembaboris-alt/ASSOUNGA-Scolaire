/*
# Module de Suivi des Enseignants — Emploi du temps, Pointage, Validation, Paie

## Vue d'ensemble
Cree un module professionnel de suivi des prestations des enseignants :
- Emploi du temps detaille avec cours, salles, types de cours
- Pointage des professeurs (auto-timestamp)
- Validation par le surveillant general
- Suivi des heures effectuees (prevues vs validees)
- Gestion des retards, absences, departs anticipes, heures supplementaires
- Remplacement de professeurs
- Cours annules (distincts des absences)
- Calcul de paie base sur heures validees
- Verrouillage des donnees de paie
- Journal d'audit pour tracabilite

## Nouvelles tables
1. teacher_schedule_entries — Cours programmés
2. teacher_attendance — Pointage et validation par cours
3. teacher_payroll_settings — Configuration de rémunération par enseignant
4. teacher_payroll_periods — Périodes de paie validées et verrouillées
5. teacher_audit_log — Journal d'audit

## Sécurité
- RLS activée sur toutes les nouvelles tables
- Politiques TO authenticated avec ownership via school_id
- 4 politiques par table (SELECT, INSERT, UPDATE, DELETE)
*/

CREATE TABLE IF NOT EXISTS teacher_schedule_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  academic_year text NOT NULL DEFAULT '2026-2027',
  period_label text NOT NULL DEFAULT 'Trimestre 1',
  day_of_week text NOT NULL CHECK (day_of_week IN ('Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche')),
  start_time time NOT NULL,
  end_time time NOT NULL,
  planned_duration_min int NOT NULL DEFAULT 0,
  class_name text NOT NULL,
  subject_name text NOT NULL,
  teacher_id uuid REFERENCES teachers(id) ON DELETE SET NULL,
  room text DEFAULT '',
  lesson_type text NOT NULL DEFAULT 'course' CHECK (lesson_type IN ('course','tp','td','exam','supervised_study')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled','replaced')),
  cancel_reason text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teacher_schedule_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_teacher_schedule" ON teacher_schedule_entries;
CREATE POLICY "select_own_teacher_schedule" ON teacher_schedule_entries FOR SELECT TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_teacher_schedule" ON teacher_schedule_entries;
CREATE POLICY "insert_own_teacher_schedule" ON teacher_schedule_entries FOR INSERT TO authenticated WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_teacher_schedule" ON teacher_schedule_entries;
CREATE POLICY "update_own_teacher_schedule" ON teacher_schedule_entries FOR UPDATE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid())) WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_teacher_schedule" ON teacher_schedule_entries;
CREATE POLICY "delete_own_teacher_schedule" ON teacher_schedule_entries FOR DELETE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS teacher_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  schedule_entry_id uuid NOT NULL REFERENCES teacher_schedule_entries(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES teachers(id) ON DELETE SET NULL,
  attendance_date date NOT NULL,
  check_in_at timestamptz,
  check_in_status text NOT NULL DEFAULT 'pending' CHECK (check_in_status IN ('pending','present','late','absent','cancelled','replaced')),
  late_minutes int NOT NULL DEFAULT 0,
  actual_start_time time,
  actual_end_time time,
  actual_duration_min int,
  overtime_minutes int NOT NULL DEFAULT 0,
  validator_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  validated_at timestamptz,
  observation text DEFAULT '',
  replacement_teacher_id uuid REFERENCES teachers(id) ON DELETE SET NULL,
  replacement_reason text DEFAULT '',
  payroll_status text NOT NULL DEFAULT 'not_ready' CHECK (payroll_status IN ('not_ready','ready','validated','locked')),
  payroll_validated_at timestamptz,
  payroll_validated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teacher_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_teacher_attendance" ON teacher_attendance;
CREATE POLICY "select_own_teacher_attendance" ON teacher_attendance FOR SELECT TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_teacher_attendance" ON teacher_attendance;
CREATE POLICY "insert_own_teacher_attendance" ON teacher_attendance FOR INSERT TO authenticated WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_teacher_attendance" ON teacher_attendance;
CREATE POLICY "update_own_teacher_attendance" ON teacher_attendance FOR UPDATE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid())) WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_teacher_attendance" ON teacher_attendance;
CREATE POLICY "delete_own_teacher_attendance" ON teacher_attendance FOR DELETE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS teacher_payroll_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  pay_type text NOT NULL DEFAULT 'hourly' CHECK (pay_type IN ('hourly','fixed_monthly','fixed_plus_overtime')),
  hourly_rate int NOT NULL DEFAULT 0,
  overtime_rate int NOT NULL DEFAULT 0,
  fixed_monthly_salary int NOT NULL DEFAULT 0,
  monthly_target_hours int NOT NULL DEFAULT 0,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teacher_payroll_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_payroll_settings" ON teacher_payroll_settings;
CREATE POLICY "select_own_payroll_settings" ON teacher_payroll_settings FOR SELECT TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_payroll_settings" ON teacher_payroll_settings;
CREATE POLICY "insert_own_payroll_settings" ON teacher_payroll_settings FOR INSERT TO authenticated WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_payroll_settings" ON teacher_payroll_settings;
CREATE POLICY "update_own_payroll_settings" ON teacher_payroll_settings FOR UPDATE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid())) WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_payroll_settings" ON teacher_payroll_settings;
CREATE POLICY "delete_own_payroll_settings" ON teacher_payroll_settings FOR DELETE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS teacher_payroll_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  period_month int NOT NULL,
  period_year int NOT NULL,
  planned_hours_min int NOT NULL DEFAULT 0,
  validated_hours_min int NOT NULL DEFAULT 0,
  overtime_hours_min int NOT NULL DEFAULT 0,
  absent_hours_min int NOT NULL DEFAULT 0,
  late_minutes_total int NOT NULL DEFAULT 0,
  normal_pay int NOT NULL DEFAULT 0,
  overtime_pay int NOT NULL DEFAULT 0,
  total_pay int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','validated','locked')),
  validated_at timestamptz,
  validated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  locked_at timestamptz,
  locked_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teacher_payroll_periods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_payroll_periods" ON teacher_payroll_periods;
CREATE POLICY "select_own_payroll_periods" ON teacher_payroll_periods FOR SELECT TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_payroll_periods" ON teacher_payroll_periods;
CREATE POLICY "insert_own_payroll_periods" ON teacher_payroll_periods FOR INSERT TO authenticated WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_payroll_periods" ON teacher_payroll_periods;
CREATE POLICY "update_own_payroll_periods" ON teacher_payroll_periods FOR UPDATE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid())) WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_payroll_periods" ON teacher_payroll_periods;
CREATE POLICY "delete_own_payroll_periods" ON teacher_payroll_periods FOR DELETE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS teacher_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  user_name text DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  reason text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE teacher_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_audit_log" ON teacher_audit_log;
CREATE POLICY "select_own_audit_log" ON teacher_audit_log FOR SELECT TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_audit_log" ON teacher_audit_log;
CREATE POLICY "insert_own_audit_log" ON teacher_audit_log FOR INSERT TO authenticated WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_audit_log" ON teacher_audit_log;
CREATE POLICY "update_own_audit_log" ON teacher_audit_log FOR UPDATE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid())) WITH CHECK (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_audit_log" ON teacher_audit_log;
CREATE POLICY "delete_own_audit_log" ON teacher_audit_log FOR DELETE TO authenticated USING (school_id IN (SELECT id FROM schools WHERE owner_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_teacher_schedule_school ON teacher_schedule_entries(school_id);
CREATE INDEX IF NOT EXISTS idx_teacher_schedule_teacher ON teacher_schedule_entries(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_attendance_school ON teacher_attendance(school_id);
CREATE INDEX IF NOT EXISTS idx_teacher_attendance_date ON teacher_attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_teacher_attendance_entry ON teacher_attendance(schedule_entry_id);
CREATE INDEX IF NOT EXISTS idx_payroll_settings_teacher ON teacher_payroll_settings(teacher_id);
CREATE INDEX IF NOT EXISTS idx_payroll_periods_teacher ON teacher_payroll_periods(teacher_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_school ON teacher_audit_log(school_id);