/*
# ASSOUNGA SCOLAIRE — notes et bulletins

1. Objectif
- Ajouter le socle pédagogique prioritaire de la version 1.
- Permettre à un établissement de saisir les notes d'un élève par matière et période.
- Conserver les évaluations dans Supabase afin de calculer les moyennes à partir de données persistantes.

2. Nouvelle table `grades`
- `id`: identifiant unique de la note.
- `school_id`: établissement propriétaire.
- `student_id`: élève concerné.
- `subject_name`: matière affichée sur le bulletin.
- `assessment_name`: devoir, composition, examen, participation ou autre évaluation.
- `period_name`: trimestre ou semestre concerné.
- `score`: note obtenue.
- `max_score`: barème maximal.
- `coefficient`: poids de la note dans la moyenne.
- `teacher_name`: enseignant ou personne ayant saisi la note.
- `validated`: indique si la note est validée.
- `created_at` et `updated_at`: traçabilité temporelle.

3. Sécurité
- RLS activé sur `grades`.
- Les quatre opérations CRUD sont réservées aux utilisateurs authentifiés propriétaires de l'établissement.
- Une note est liée à l'établissement et à l'élève pour empêcher les accès croisés.

4. Intégrité
- Les notes sont bornées entre 0 et leur barème maximal.
- Le coefficient doit être strictement positif.
- Une même évaluation ne peut pas être créée deux fois pour le même élève.
*/

CREATE TABLE IF NOT EXISTS public.grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  assessment_name text NOT NULL DEFAULT 'Évaluation',
  period_name text NOT NULL DEFAULT 'Trimestre 1',
  score numeric(6,2) NOT NULL CHECK (score >= 0),
  max_score numeric(6,2) NOT NULL DEFAULT 20 CHECK (max_score > 0 AND score <= max_score),
  coefficient numeric(5,2) NOT NULL DEFAULT 1 CHECK (coefficient > 0),
  teacher_name text NOT NULL DEFAULT '',
  validated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, subject_name, assessment_name, period_name)
);

CREATE INDEX IF NOT EXISTS grades_school_student_idx ON public.grades(school_id, student_id);
CREATE INDEX IF NOT EXISTS grades_period_idx ON public.grades(school_id, period_name);

ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own grades" ON public.grades;
CREATE POLICY "Users can view own grades" ON public.grades FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own grades" ON public.grades;
CREATE POLICY "Users can create own grades" ON public.grades FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own grades" ON public.grades;
CREATE POLICY "Users can update own grades" ON public.grades FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own grades" ON public.grades;
CREATE POLICY "Users can delete own grades" ON public.grades FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grades.school_id AND schools.owner_id = auth.uid()));