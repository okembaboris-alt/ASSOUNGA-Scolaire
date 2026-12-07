/*
# Module pédagogique : Cahier de textes, Devoirs, Compétences, Suivi, Discipline, Conseil de classe

1. Nouvelles Tables
- `lesson_logs` — Cahier de textes : séances enseignées par classe/matière/date
  - id, school_id, class_name, subject_name, teacher_id, lesson_date, content, homework, status
- `assignments` — Devoirs & Évaluations : devoirs notés avec type, date, barème, notes
  - id, school_id, class_name, subject_name, title, assignment_type, assigned_date, due_date, max_score, description
- `assignment_grades` — Notes des élèves sur les devoirs
  - id, school_id, assignment_id, student_id, score, submitted_at, comment
- `competencies` — Compétences évaluées par matière
  - id, school_id, subject_name, code, name, description
- `competency_evaluations` — Évaluation des compétences par élève
  - id, school_id, student_id, competency_id, class_name, level, evaluation_date, comment
- `student_tracking` — Suivi individuel : observations, rendez-vous, accompagnement
  - id, school_id, student_id, tracking_type, description, action_taken, date, follow_up_date, responsible
- `discipline` — Discipline : incidents, sanctions, avertissements
  - id, school_id, student_id, incident_date, incident_type, description, severity, sanction, reported_by, status
- `class_councils` — Conseil de classe : délibérations par classe et trimestre
  - id, school_id, class_name, term, council_date, president, decisions, remarks
- `class_council_decisions` — Décisions individuelles du conseil de classe par élève
  - id, school_id, council_id, student_id, decision, appreciation, remarks

2. Sécurité
- RLS activée sur toutes les nouvelles tables
- Policies TO anon, authenticated (application avec auth propriétaire, mais les données pédagogiques sont gérées par l'établissement)

3. Notes
- Toutes les tables ont school_id pour le multi-établissement
- Les clés étrangères référencent students et teachers existants
*/

-- ===== CAHIER DE TEXTES =====
CREATE TABLE IF NOT EXISTS lesson_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_name text NOT NULL,
  subject_name text NOT NULL,
  teacher_id uuid REFERENCES teachers(id) ON DELETE SET NULL,
  lesson_date date NOT NULL DEFAULT CURRENT_DATE,
  content text NOT NULL DEFAULT '',
  homework text,
  status text NOT NULL DEFAULT 'done' CHECK (status IN ('planned', 'done', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE lesson_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_lesson_logs" ON lesson_logs;
CREATE POLICY "anon_select_lesson_logs" ON lesson_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_lesson_logs" ON lesson_logs;
CREATE POLICY "anon_insert_lesson_logs" ON lesson_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_lesson_logs" ON lesson_logs;
CREATE POLICY "anon_update_lesson_logs" ON lesson_logs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_lesson_logs" ON lesson_logs;
CREATE POLICY "anon_delete_lesson_logs" ON lesson_logs FOR DELETE TO anon, authenticated USING (true);

-- ===== DEVOIRS & ÉVALUATIONS =====
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_name text NOT NULL,
  subject_name text NOT NULL,
  title text NOT NULL,
  assignment_type text NOT NULL DEFAULT 'devoir' CHECK (assignment_type IN ('devoir', 'controle', 'examen', 'tp', 'projet', 'oral')),
  assigned_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  max_score integer NOT NULL DEFAULT 20,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_assignments" ON assignments;
CREATE POLICY "anon_select_assignments" ON assignments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_assignments" ON assignments;
CREATE POLICY "anon_insert_assignments" ON assignments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_assignments" ON assignments;
CREATE POLICY "anon_update_assignments" ON assignments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_assignments" ON assignments;
CREATE POLICY "anon_delete_assignments" ON assignments FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS assignment_grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score numeric(5,2) NOT NULL DEFAULT 0,
  submitted_at timestamptz,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE assignment_grades ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_assignment_grades" ON assignment_grades;
CREATE POLICY "anon_select_assignment_grades" ON assignment_grades FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_assignment_grades" ON assignment_grades;
CREATE POLICY "anon_insert_assignment_grades" ON assignment_grades FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_assignment_grades" ON assignment_grades;
CREATE POLICY "anon_update_assignment_grades" ON assignment_grades FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_assignment_grades" ON assignment_grades;
CREATE POLICY "anon_delete_assignment_grades" ON assignment_grades FOR DELETE TO anon, authenticated USING (true);

-- ===== COMPÉTENCES =====
CREATE TABLE IF NOT EXISTS competencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE competencies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_competencies" ON competencies;
CREATE POLICY "anon_select_competencies" ON competencies FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_competencies" ON competencies;
CREATE POLICY "anon_insert_competencies" ON competencies FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_competencies" ON competencies;
CREATE POLICY "anon_update_competencies" ON competencies FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_competencies" ON competencies;
CREATE POLICY "anon_delete_competencies" ON competencies FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS competency_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  competency_id uuid NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
  class_name text,
  level text NOT NULL DEFAULT 'acquired' CHECK (level IN ('not_acquired', 'in_progress', 'acquired', 'mastered')),
  evaluation_date date NOT NULL DEFAULT CURRENT_DATE,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE competency_evaluations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_competency_evaluations" ON competency_evaluations;
CREATE POLICY "anon_select_competency_evaluations" ON competency_evaluations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_competency_evaluations" ON competency_evaluations;
CREATE POLICY "anon_insert_competency_evaluations" ON competency_evaluations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_competency_evaluations" ON competency_evaluations;
CREATE POLICY "anon_update_competency_evaluations" ON competency_evaluations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_competency_evaluations" ON competency_evaluations;
CREATE POLICY "anon_delete_competency_evaluations" ON competency_evaluations FOR DELETE TO anon, authenticated USING (true);

-- ===== SUIVI INDIVIDUEL =====
CREATE TABLE IF NOT EXISTS student_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  tracking_type text NOT NULL DEFAULT 'observation' CHECK (tracking_type IN ('observation', 'meeting', 'support', 'orientation', 'warning', 'commendation')),
  description text NOT NULL DEFAULT '',
  action_taken text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  follow_up_date date,
  responsible text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE student_tracking ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_student_tracking" ON student_tracking;
CREATE POLICY "anon_select_student_tracking" ON student_tracking FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_student_tracking" ON student_tracking;
CREATE POLICY "anon_insert_student_tracking" ON student_tracking FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_student_tracking" ON student_tracking;
CREATE POLICY "anon_update_student_tracking" ON student_tracking FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_student_tracking" ON student_tracking;
CREATE POLICY "anon_delete_student_tracking" ON student_tracking FOR DELETE TO anon, authenticated USING (true);

-- ===== DISCIPLINE =====
CREATE TABLE IF NOT EXISTS discipline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  incident_date date NOT NULL DEFAULT CURRENT_DATE,
  incident_type text NOT NULL DEFAULT 'other' CHECK (incident_type IN ('late', 'absence', 'disruption', 'fight', 'cheating', 'dress_code', 'disrespect', 'other')),
  description text NOT NULL DEFAULT '',
  severity text NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  sanction text,
  reported_by text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'escalated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE discipline ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_discipline" ON discipline;
CREATE POLICY "anon_select_discipline" ON discipline FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_discipline" ON discipline;
CREATE POLICY "anon_insert_discipline" ON discipline FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_discipline" ON discipline;
CREATE POLICY "anon_update_discipline" ON discipline FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_discipline" ON discipline;
CREATE POLICY "anon_delete_discipline" ON discipline FOR DELETE TO anon, authenticated USING (true);

-- ===== CONSEIL DE CLASSE =====
CREATE TABLE IF NOT EXISTS class_councils (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_name text NOT NULL,
  term text NOT NULL DEFAULT 'T1' CHECK (term IN ('T1', 'T2', 'T3')),
  council_date date NOT NULL DEFAULT CURRENT_DATE,
  president text,
  decisions text,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE class_councils ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_class_councils" ON class_councils;
CREATE POLICY "anon_select_class_councils" ON class_councils FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_class_councils" ON class_councils;
CREATE POLICY "anon_insert_class_councils" ON class_councils FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_class_councils" ON class_councils;
CREATE POLICY "anon_update_class_councils" ON class_councils FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_class_councils" ON class_councils;
CREATE POLICY "anon_delete_class_councils" ON class_councils FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS class_council_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  council_id uuid NOT NULL REFERENCES class_councils(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  decision text NOT NULL DEFAULT 'pass' CHECK (decision IN ('pass', 'fail', 'warning', 'praise', 'orientation', 'retake')),
  appreciation text,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE class_council_decisions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_class_council_decisions" ON class_council_decisions;
CREATE POLICY "anon_select_class_council_decisions" ON class_council_decisions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_class_council_decisions" ON class_council_decisions;
CREATE POLICY "anon_insert_class_council_decisions" ON class_council_decisions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_class_council_decisions" ON class_council_decisions;
CREATE POLICY "anon_update_class_council_decisions" ON class_council_decisions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_class_council_decisions" ON class_council_decisions;
CREATE POLICY "anon_delete_class_council_decisions" ON class_council_decisions FOR DELETE TO anon, authenticated USING (true);
