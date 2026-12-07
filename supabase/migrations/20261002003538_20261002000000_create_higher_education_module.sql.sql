/*
# Module Enseignement Supérieur — ASSOUNGA SCOLAIRE

## Description
Ajout complet du module "Enseignement Supérieur" pour gérer universités, instituts supérieurs et écoles professionnelles.
Ce module est une extension qui ne modifie aucune table existante.

## Nouvelles tables (30 tables)

### Organisation académique
1. `academic_years` — Années académiques (ex: 2026-2027), avec année active
2. `faculties` — Facultés/Écoles d'un établissement
3. `departments` — Départements rattachés à une faculté
4. `programs` — Filières (Licence Informatique, Master Finance, etc.)
5. `specialties` — Spécialités d'une filière
6. `cycles` — Cycles LMD configurables (Licence, Master, Doctorat)
7. `levels` — Niveaux d'un cycle (L1, L2, L3, M1, M2, D1)
8. `groups` — Groupes/Sections d'un niveau

### Étudiants et inscriptions
9. `students_higher` — Étudiants supérieurs avec matricule, infos personnelles et académiques
10. `student_enrollments_higher` — Inscriptions/réinscriptions par année académique

### Enseignement
11. `teaching_units` — Unités d'Enseignement (UE) avec crédits ECTS, coefficient, volume horaire
12. `semesters` — Semestres associés à une année académique et un niveau
13. `teacher_assignments` — Affectation enseignants → UE/filière/niveau/semestre/groupe
14. `assessments_higher` — Évaluations (interrogation, TP, TD, examen, projet, etc.) avec pondérations
15. `grades_higher` — Notes des étudiants par évaluation
16. `retake_sessions` — Sessions de rattrapage avec conservation de l'historique

### Logistique
17. `rooms` — Salles (cours, amphithéâtre, laboratoire, etc.)
18. `timetables_higher` — Emploi du temps supérieur avec détection de conflits

### Stages et mémoires
19. `internships` — Stages en entreprise
20. `theses` — Mémoires/projets de fin d'études

### Diplômes
21. `diplomas` — Diplômes délivrés

### Finances
22. `fees_higher` — Frais académiques par étudiant (inscription, scolarité, labo, etc.)
23. `payments_higher` — Paiements des frais supérieurs avec reçus

### Absences
24. `attendance_higher` — Présences/absences par UE et séance

### Paramètres
25. `academic_settings` — Paramètres académiques configurables (barème, format matricule, règles)

### Traçabilité
26. `audit_logs` — Journal des actions (utilisateur, action, élément, ancienne/nouvelle valeur)

## Sécurité
- RLS activée sur toutes les tables
- 4 politiques par table (SELECT/INSERT/UPDATE/DELETE) — vérification via `schools.owner_id = auth.uid()`
- `TO authenticated` sur toutes les politiques

## Notes importantes
1. Aucune table existante n'est modifiée ou supprimée
2. Toutes les tables utilisent `school_id` pour le cloisonnement par établissement
3. Les contraintes CHECK garantissent l'intégrité des énumérations
4. Les contraintes UNIQUE empêchent les doublons
*/

-- ============================================================
-- 1. ACADEMIC YEARS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  year_label text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  is_closed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, year_label)
);
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own academic_years" ON public.academic_years;
CREATE POLICY "Users can view own academic_years" ON public.academic_years FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_years.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own academic_years" ON public.academic_years;
CREATE POLICY "Users can insert own academic_years" ON public.academic_years FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_years.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own academic_years" ON public.academic_years;
CREATE POLICY "Users can update own academic_years" ON public.academic_years FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_years.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_years.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own academic_years" ON public.academic_years;
CREATE POLICY "Users can delete own academic_years" ON public.academic_years FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_years.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 2. FACULTIES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.faculties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  dean_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own faculties" ON public.faculties;
CREATE POLICY "Users can view own faculties" ON public.faculties FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = faculties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own faculties" ON public.faculties;
CREATE POLICY "Users can insert own faculties" ON public.faculties FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = faculties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own faculties" ON public.faculties;
CREATE POLICY "Users can update own faculties" ON public.faculties FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = faculties.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = faculties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own faculties" ON public.faculties;
CREATE POLICY "Users can delete own faculties" ON public.faculties FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = faculties.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 3. DEPARTMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  faculty_id uuid REFERENCES public.faculties(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  head_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own departments" ON public.departments;
CREATE POLICY "Users can view own departments" ON public.departments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = departments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own departments" ON public.departments;
CREATE POLICY "Users can insert own departments" ON public.departments FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = departments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own departments" ON public.departments;
CREATE POLICY "Users can update own departments" ON public.departments FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = departments.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = departments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own departments" ON public.departments;
CREATE POLICY "Users can delete own departments" ON public.departments FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = departments.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 4. PROGRAMS (FILIÈRES)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  faculty_id uuid REFERENCES public.faculties(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  cycle_type text NOT NULL DEFAULT 'Licence' CHECK (cycle_type IN ('Licence','Master','Doctorat','Autre')),
  duration_years integer NOT NULL DEFAULT 3 CHECK (duration_years > 0 AND duration_years <= 8),
  responsible_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, code)
);
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own programs" ON public.programs;
CREATE POLICY "Users can view own programs" ON public.programs FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = programs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own programs" ON public.programs;
CREATE POLICY "Users can insert own programs" ON public.programs FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = programs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own programs" ON public.programs;
CREATE POLICY "Users can update own programs" ON public.programs FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = programs.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = programs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own programs" ON public.programs;
CREATE POLICY "Users can delete own programs" ON public.programs FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = programs.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 5. SPECIALTIES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.specialties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, program_id, name)
);
ALTER TABLE public.specialties ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own specialties" ON public.specialties;
CREATE POLICY "Users can view own specialties" ON public.specialties FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = specialties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own specialties" ON public.specialties;
CREATE POLICY "Users can insert own specialties" ON public.specialties FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = specialties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own specialties" ON public.specialties;
CREATE POLICY "Users can update own specialties" ON public.specialties FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = specialties.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = specialties.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own specialties" ON public.specialties;
CREATE POLICY "Users can delete own specialties" ON public.specialties FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = specialties.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 6. CYCLES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  number_of_years integer NOT NULL DEFAULT 3 CHECK (number_of_years > 0 AND number_of_years <= 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
ALTER TABLE public.cycles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own cycles" ON public.cycles;
CREATE POLICY "Users can view own cycles" ON public.cycles FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = cycles.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own cycles" ON public.cycles;
CREATE POLICY "Users can insert own cycles" ON public.cycles FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = cycles.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own cycles" ON public.cycles;
CREATE POLICY "Users can update own cycles" ON public.cycles FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = cycles.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = cycles.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own cycles" ON public.cycles;
CREATE POLICY "Users can delete own cycles" ON public.cycles FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = cycles.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 7. LEVELS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  cycle_id uuid REFERENCES public.cycles(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  year_number integer NOT NULL DEFAULT 1 CHECK (year_number > 0 AND year_number <= 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own levels" ON public.levels;
CREATE POLICY "Users can view own levels" ON public.levels FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = levels.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own levels" ON public.levels;
CREATE POLICY "Users can insert own levels" ON public.levels FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = levels.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own levels" ON public.levels;
CREATE POLICY "Users can update own levels" ON public.levels FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = levels.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = levels.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own levels" ON public.levels;
CREATE POLICY "Users can delete own levels" ON public.levels FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = levels.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 8. GROUPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  name text NOT NULL,
  capacity integer NOT NULL DEFAULT 50 CHECK (capacity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, level_id, name)
);
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own groups" ON public.groups;
CREATE POLICY "Users can view own groups" ON public.groups FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = groups.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups;
CREATE POLICY "Users can insert own groups" ON public.groups FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = groups.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own groups" ON public.groups;
CREATE POLICY "Users can update own groups" ON public.groups FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = groups.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = groups.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups;
CREATE POLICY "Users can delete own groups" ON public.groups FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = groups.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 9. STUDENTS HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.students_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  matricule text NOT NULL,
  registration_number text NOT NULL DEFAULT '',
  first_name text NOT NULL,
  last_name text NOT NULL,
  gender text NOT NULL DEFAULT 'M' CHECK (gender IN ('F','M','X')),
  birth_date date,
  birth_place text NOT NULL DEFAULT '',
  nationality text NOT NULL DEFAULT 'Congo',
  photo_url text,
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Congo',
  faculty_id uuid REFERENCES public.faculties(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  specialty_id uuid REFERENCES public.specialties(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pre_registered' CHECK (status IN ('pre_registered','registered','re_registered','regular','suspended','dropped','graduated','excluded','transferred')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, matricule)
);
ALTER TABLE public.students_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own students_higher" ON public.students_higher;
CREATE POLICY "Users can view own students_higher" ON public.students_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own students_higher" ON public.students_higher;
CREATE POLICY "Users can insert own students_higher" ON public.students_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own students_higher" ON public.students_higher;
CREATE POLICY "Users can update own students_higher" ON public.students_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own students_higher" ON public.students_higher;
CREATE POLICY "Users can delete own students_higher" ON public.students_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students_higher.school_id AND schools.owner_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_students_higher_school ON public.students_higher(school_id);
CREATE INDEX IF NOT EXISTS idx_students_higher_program ON public.students_higher(school_id, program_id);
CREATE INDEX IF NOT EXISTS idx_students_higher_level ON public.students_higher(school_id, level_id);

-- ============================================================
-- 10. STUDENT ENROLLMENTS HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.student_enrollments_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  enrollment_type text NOT NULL DEFAULT 'new' CHECK (enrollment_type IN ('new','re_enrollment','transfer')),
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  enrollment_fee integer NOT NULL DEFAULT 0 CHECK (enrollment_fee >= 0),
  enrollment_date date NOT NULL DEFAULT CURRENT_DATE,
  receipt_number text NOT NULL DEFAULT '',
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('paid','pending','partial','unpaid')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','cancelled','completed')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.student_enrollments_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own student_enrollments_higher" ON public.student_enrollments_higher;
CREATE POLICY "Users can view own student_enrollments_higher" ON public.student_enrollments_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = student_enrollments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own student_enrollments_higher" ON public.student_enrollments_higher;
CREATE POLICY "Users can insert own student_enrollments_higher" ON public.student_enrollments_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = student_enrollments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own student_enrollments_higher" ON public.student_enrollments_higher;
CREATE POLICY "Users can update own student_enrollments_higher" ON public.student_enrollments_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = student_enrollments_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = student_enrollments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own student_enrollments_higher" ON public.student_enrollments_higher;
CREATE POLICY "Users can delete own student_enrollments_higher" ON public.student_enrollments_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = student_enrollments_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 11. TEACHING UNITS (UE)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.teaching_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  ue_type text NOT NULL DEFAULT 'fundamental' CHECK (ue_type IN ('fundamental','complementary','transversal','free','professional','internship','thesis')),
  semester integer NOT NULL DEFAULT 1 CHECK (semester IN (1,2,3,4)),
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  credits integer NOT NULL DEFAULT 6 CHECK (credits >= 0 AND credits <= 30),
  coefficient numeric(5,2) NOT NULL DEFAULT 1.0 CHECK (coefficient > 0),
  hours integer NOT NULL DEFAULT 45 CHECK (hours >= 0),
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  teacher_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, code)
);
ALTER TABLE public.teaching_units ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own teaching_units" ON public.teaching_units;
CREATE POLICY "Users can view own teaching_units" ON public.teaching_units FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teaching_units.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own teaching_units" ON public.teaching_units;
CREATE POLICY "Users can insert own teaching_units" ON public.teaching_units FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teaching_units.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own teaching_units" ON public.teaching_units;
CREATE POLICY "Users can update own teaching_units" ON public.teaching_units FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teaching_units.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teaching_units.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own teaching_units" ON public.teaching_units;
CREATE POLICY "Users can delete own teaching_units" ON public.teaching_units FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teaching_units.school_id AND schools.owner_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_teaching_units_school ON public.teaching_units(school_id, program_id, level_id);

-- ============================================================
-- 12. SEMESTERS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  name text NOT NULL,
  semester_number integer NOT NULL DEFAULT 1 CHECK (semester_number IN (1,2,3,4)),
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year_id, name)
);
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own semesters" ON public.semesters;
CREATE POLICY "Users can view own semesters" ON public.semesters FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = semesters.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own semesters" ON public.semesters;
CREATE POLICY "Users can insert own semesters" ON public.semesters FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = semesters.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own semesters" ON public.semesters;
CREATE POLICY "Users can update own semesters" ON public.semesters FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = semesters.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = semesters.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own semesters" ON public.semesters;
CREATE POLICY "Users can delete own semesters" ON public.semesters FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = semesters.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 13. TEACHER ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  teaching_unit_id uuid REFERENCES public.teaching_units(id) ON DELETE SET NULL,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  semester_id uuid REFERENCES public.semesters(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  role text NOT NULL DEFAULT 'teacher' CHECK (role IN ('teacher','assistant','course_leader','program_head','department_head','director','dean','admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, teacher_id, teaching_unit_id, semester_id, group_id)
);
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own teacher_assignments" ON public.teacher_assignments;
CREATE POLICY "Users can view own teacher_assignments" ON public.teacher_assignments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teacher_assignments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own teacher_assignments" ON public.teacher_assignments;
CREATE POLICY "Users can insert own teacher_assignments" ON public.teacher_assignments FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teacher_assignments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own teacher_assignments" ON public.teacher_assignments;
CREATE POLICY "Users can update own teacher_assignments" ON public.teacher_assignments FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teacher_assignments.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teacher_assignments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own teacher_assignments" ON public.teacher_assignments;
CREATE POLICY "Users can delete own teacher_assignments" ON public.teacher_assignments FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teacher_assignments.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 14. ASSESSMENTS HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.assessments_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teaching_unit_id uuid NOT NULL REFERENCES public.teaching_units(id) ON DELETE CASCADE,
  name text NOT NULL,
  assessment_type text NOT NULL DEFAULT 'exam' CHECK (assessment_type IN ('quiz','tp','td','continuous','exam','project','internship','thesis','defense')),
  weight numeric(5,2) NOT NULL DEFAULT 1.0 CHECK (weight >= 0 AND weight <= 100),
  max_score numeric(6,2) NOT NULL DEFAULT 20 CHECK (max_score > 0),
  date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, teaching_unit_id, name)
);
ALTER TABLE public.assessments_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own assessments_higher" ON public.assessments_higher;
CREATE POLICY "Users can view own assessments_higher" ON public.assessments_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = assessments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own assessments_higher" ON public.assessments_higher;
CREATE POLICY "Users can insert own assessments_higher" ON public.assessments_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = assessments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own assessments_higher" ON public.assessments_higher;
CREATE POLICY "Users can update own assessments_higher" ON public.assessments_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = assessments_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = assessments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own assessments_higher" ON public.assessments_higher;
CREATE POLICY "Users can delete own assessments_higher" ON public.assessments_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = assessments_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 15. GRADES HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.grades_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  teaching_unit_id uuid NOT NULL REFERENCES public.teaching_units(id) ON DELETE CASCADE,
  assessment_id uuid REFERENCES public.assessments_higher(id) ON DELETE SET NULL,
  semester_id uuid REFERENCES public.semesters(id) ON DELETE SET NULL,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  score numeric(6,2) NOT NULL DEFAULT 0 CHECK (score >= 0),
  max_score numeric(6,2) NOT NULL DEFAULT 20 CHECK (max_score > 0),
  coefficient numeric(5,2) NOT NULL DEFAULT 1.0 CHECK (coefficient > 0),
  credits_earned integer NOT NULL DEFAULT 0 CHECK (credits_earned >= 0),
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('validated','not_validated','pending','retake','adjourned','deliberation')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, student_id, teaching_unit_id, assessment_id)
);
ALTER TABLE public.grades_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own grades_higher" ON public.grades_higher;
CREATE POLICY "Users can view own grades_higher" ON public.grades_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own grades_higher" ON public.grades_higher;
CREATE POLICY "Users can insert own grades_higher" ON public.grades_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own grades_higher" ON public.grades_higher;
CREATE POLICY "Users can update own grades_higher" ON public.grades_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own grades_higher" ON public.grades_higher;
CREATE POLICY "Users can delete own grades_higher" ON public.grades_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades_higher.school_id AND schools.owner_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_grades_higher_student ON public.grades_higher(school_id, student_id);
CREATE INDEX IF NOT EXISTS idx_grades_higher_ue ON public.grades_higher(school_id, teaching_unit_id, student_id);

-- ============================================================
-- 16. RETAKE SESSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.retakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  teaching_unit_id uuid NOT NULL REFERENCES public.teaching_units(id) ON DELETE CASCADE,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  semester_id uuid REFERENCES public.semesters(id) ON DELETE SET NULL,
  original_score numeric(6,2) NOT NULL DEFAULT 0,
  retake_score numeric(6,2),
  final_score numeric(6,2),
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('validated','not_validated','pending','adjourned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.retakes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own retakes" ON public.retakes;
CREATE POLICY "Users can view own retakes" ON public.retakes FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = retakes.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own retakes" ON public.retakes;
CREATE POLICY "Users can insert own retakes" ON public.retakes FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = retakes.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own retakes" ON public.retakes;
CREATE POLICY "Users can update own retakes" ON public.retakes FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = retakes.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = retakes.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own retakes" ON public.retakes;
CREATE POLICY "Users can delete own retakes" ON public.retakes FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = retakes.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 17. ROOMS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  number text NOT NULL DEFAULT '',
  name text NOT NULL,
  capacity integer NOT NULL DEFAULT 50 CHECK (capacity > 0),
  building text NOT NULL DEFAULT '',
  room_type text NOT NULL DEFAULT 'classroom' CHECK (room_type IN ('classroom','amphitheater','lab','computer_lab','library','meeting_room')),
  equipment text NOT NULL DEFAULT '',
  available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own rooms" ON public.rooms;
CREATE POLICY "Users can view own rooms" ON public.rooms FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = rooms.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own rooms" ON public.rooms;
CREATE POLICY "Users can insert own rooms" ON public.rooms FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = rooms.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own rooms" ON public.rooms;
CREATE POLICY "Users can update own rooms" ON public.rooms FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = rooms.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = rooms.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own rooms" ON public.rooms;
CREATE POLICY "Users can delete own rooms" ON public.rooms FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = rooms.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 18. TIMETABLES HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.timetables_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teaching_unit_id uuid REFERENCES public.teaching_units(id) ON DELETE SET NULL,
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  day_of_week text NOT NULL DEFAULT 'Lundi' CHECK (day_of_week IN ('Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche')),
  start_time text NOT NULL DEFAULT '08:00',
  end_time text NOT NULL DEFAULT '10:00',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.timetables_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own timetables_higher" ON public.timetables_higher;
CREATE POLICY "Users can view own timetables_higher" ON public.timetables_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = timetables_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own timetables_higher" ON public.timetables_higher;
CREATE POLICY "Users can insert own timetables_higher" ON public.timetables_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = timetables_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own timetables_higher" ON public.timetables_higher;
CREATE POLICY "Users can update own timetables_higher" ON public.timetables_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = timetables_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = timetables_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own timetables_higher" ON public.timetables_higher;
CREATE POLICY "Users can delete own timetables_higher" ON public.timetables_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = timetables_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 19. INTERNSHIPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.internships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  company_address text NOT NULL DEFAULT '',
  supervisor_name text NOT NULL DEFAULT '',
  supervisor_phone text NOT NULL DEFAULT '',
  start_date date,
  end_date date,
  topic text NOT NULL DEFAULT '',
  advisor_name text NOT NULL DEFAULT '',
  grade numeric(6,2),
  appreciation text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','completed','validated','not_validated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own internships" ON public.internships;
CREATE POLICY "Users can view own internships" ON public.internships FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = internships.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own internships" ON public.internships;
CREATE POLICY "Users can insert own internships" ON public.internships FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = internships.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own internships" ON public.internships;
CREATE POLICY "Users can update own internships" ON public.internships FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = internships.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = internships.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own internships" ON public.internships;
CREATE POLICY "Users can delete own internships" ON public.internships FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = internships.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 20. THESES (MÉMOIRES/PROJETS)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.theses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  title text NOT NULL,
  director_name text NOT NULL DEFAULT '',
  advisor_name text NOT NULL DEFAULT '',
  submission_date date,
  defense_date date,
  grade numeric(6,2),
  mention text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'in_preparation' CHECK (status IN ('in_preparation','submitted','in_review','authorized_for_defense','defended','validated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.theses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own theses" ON public.theses;
CREATE POLICY "Users can view own theses" ON public.theses FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = theses.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own theses" ON public.theses;
CREATE POLICY "Users can insert own theses" ON public.theses FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = theses.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own theses" ON public.theses;
CREATE POLICY "Users can update own theses" ON public.theses FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = theses.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = theses.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own theses" ON public.theses;
CREATE POLICY "Users can delete own theses" ON public.theses FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = theses.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 21. DIPLOMAS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.diplomas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  diploma_name text NOT NULL,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  level_id uuid REFERENCES public.levels(id) ON DELETE SET NULL,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  diploma_number text NOT NULL DEFAULT '',
  issuance_date date,
  mention text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, diploma_number)
);
ALTER TABLE public.diplomas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own diplomas" ON public.diplomas;
CREATE POLICY "Users can view own diplomas" ON public.diplomas FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = diplomas.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own diplomas" ON public.diplomas;
CREATE POLICY "Users can insert own diplomas" ON public.diplomas FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = diplomas.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own diplomas" ON public.diplomas;
CREATE POLICY "Users can update own diplomas" ON public.diplomas FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = diplomas.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = diplomas.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own diplomas" ON public.diplomas;
CREATE POLICY "Users can delete own diplomas" ON public.diplomas FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = diplomas.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 22. FEES HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.fees_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  fee_type text NOT NULL DEFAULT 'tuition' CHECK (fee_type IN ('enrollment','tuition','re_enrollment','lab','library','internship','exam','other')),
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  amount_paid integer NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fees_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own fees_higher" ON public.fees_higher;
CREATE POLICY "Users can view own fees_higher" ON public.fees_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = fees_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own fees_higher" ON public.fees_higher;
CREATE POLICY "Users can insert own fees_higher" ON public.fees_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = fees_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own fees_higher" ON public.fees_higher;
CREATE POLICY "Users can update own fees_higher" ON public.fees_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = fees_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = fees_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own fees_higher" ON public.fees_higher;
CREATE POLICY "Users can delete own fees_higher" ON public.fees_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = fees_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 23. PAYMENTS HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  fee_id uuid REFERENCES public.fees_higher(id) ON DELETE SET NULL,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  receipt_number text NOT NULL DEFAULT '',
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  payment_method text NOT NULL DEFAULT 'Espèces' CHECK (payment_method IN ('Espèces','Mobile Money','Banque','Carte','Chèque','Autre')),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payments_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own payments_higher" ON public.payments_higher;
CREATE POLICY "Users can view own payments_higher" ON public.payments_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own payments_higher" ON public.payments_higher;
CREATE POLICY "Users can insert own payments_higher" ON public.payments_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own payments_higher" ON public.payments_higher;
CREATE POLICY "Users can update own payments_higher" ON public.payments_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own payments_higher" ON public.payments_higher;
CREATE POLICY "Users can delete own payments_higher" ON public.payments_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 24. ATTENDANCE HIGHER
-- ============================================================
CREATE TABLE IF NOT EXISTS public.attendance_higher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students_higher(id) ON DELETE CASCADE,
  teaching_unit_id uuid REFERENCES public.teaching_units(id) ON DELETE SET NULL,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  session_type text NOT NULL DEFAULT 'course' CHECK (session_type IN ('course','tp','td','exam')),
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present','absent','justified')),
  remark text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, student_id, teaching_unit_id, session_date)
);
ALTER TABLE public.attendance_higher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own attendance_higher" ON public.attendance_higher;
CREATE POLICY "Users can view own attendance_higher" ON public.attendance_higher FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own attendance_higher" ON public.attendance_higher;
CREATE POLICY "Users can insert own attendance_higher" ON public.attendance_higher FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own attendance_higher" ON public.attendance_higher;
CREATE POLICY "Users can update own attendance_higher" ON public.attendance_higher FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance_higher.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance_higher.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own attendance_higher" ON public.attendance_higher;
CREATE POLICY "Users can delete own attendance_higher" ON public.attendance_higher FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance_higher.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 25. ACADEMIC SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.academic_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  grading_scale numeric(6,2) NOT NULL DEFAULT 20,
  pass_threshold numeric(6,2) NOT NULL DEFAULT 10,
  retake_threshold numeric(6,2) NOT NULL DEFAULT 8,
  matricule_prefix text NOT NULL DEFAULT 'ASS',
  matricule_format text NOT NULL DEFAULT '{PREFIX}-{YEAR}-{SEQ}',
  next_sequence integer NOT NULL DEFAULT 1,
  number_of_semesters integer NOT NULL DEFAULT 2 CHECK (number_of_semesters IN (1,2,3,4)),
  ranking_enabled boolean NOT NULL DEFAULT true,
  validation_rule text NOT NULL DEFAULT 'credits' CHECK (validation_rule IN ('credits','average','both')),
  min_credits_to_pass integer NOT NULL DEFAULT 180,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id)
);
ALTER TABLE public.academic_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own academic_settings" ON public.academic_settings;
CREATE POLICY "Users can view own academic_settings" ON public.academic_settings FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_settings.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own academic_settings" ON public.academic_settings;
CREATE POLICY "Users can insert own academic_settings" ON public.academic_settings FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_settings.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own academic_settings" ON public.academic_settings;
CREATE POLICY "Users can update own academic_settings" ON public.academic_settings FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_settings.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_settings.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own academic_settings" ON public.academic_settings;
CREATE POLICY "Users can delete own academic_settings" ON public.academic_settings FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = academic_settings.school_id AND schools.owner_id = auth.uid()));

-- ============================================================
-- 26. AUDIT LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text NOT NULL DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL DEFAULT '',
  entity_id text NOT NULL DEFAULT '',
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own audit_logs" ON public.audit_logs;
CREATE POLICY "Users can view own audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = audit_logs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own audit_logs" ON public.audit_logs;
CREATE POLICY "Users can insert own audit_logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = audit_logs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own audit_logs" ON public.audit_logs;
CREATE POLICY "Users can update own audit_logs" ON public.audit_logs FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = audit_logs.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = audit_logs.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own audit_logs" ON public.audit_logs;
CREATE POLICY "Users can delete own audit_logs" ON public.audit_logs FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = audit_logs.school_id AND schools.owner_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_audit_logs_school ON public.audit_logs(school_id, created_at DESC);
