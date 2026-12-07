/*
# ASSOUNGA SCOLAIRE — Système complet de calcul des moyennes

1. Objectif
- Enrichir le module Notes pour gérer les évaluations par devoirs, compositions, périodes et matières.
- Calculer automatiquement la moyenne des devoirs, la moyenne de la matière (formule configurable), les points pondérés et la moyenne générale.
- Le coefficient est toujours déterminé automatiquement par année scolaire + classe + matière.
- Conserver un historique des modifications de notes validées.

2. Modifications table `grades`
- Ajout colonnes: academic_year (text), assessment_type (text), grade_status (text), is_absent (bool), is_exempt (bool), not_graded (bool), modified_by (text), modification_reason (text)
- assessment_type: 'devoir' | 'composition' | autre type défini par l'admin
- grade_status: 'draft' | 'validated'
- is_absent / is_exempt / not_graded: gèrent les absences, dispenses et non-notés

3. Nouvelle table `grade_history`
- Historise les modifications de notes validées: ancienne valeur, nouvelle valeur, utilisateur, date, motif.
- Liée à la note et à l'établissement.

4. Nouvelle table `pedagogical_settings`
- Configuration de la formule de calcul: 'simple' (devoirs+comp)/2 ou 'weighted' (pondéré par pourcentages).
- Pourcentages configurables pour la formule pondérée (devoir_pct, composition_pct).
- Barème par défaut (20, 10, 40, 100).
- Types d'évaluations autorisés (JSONB array).
- Comportement en cas d'absence (zero, skip, configurable).
- Peut être spécifique à un niveau ou une classe (level_name et class_name optionnels).
- Liée à l'établissement et à l'année scolaire.

5. Sécurité
- RLS activé sur toutes les nouvelles tables.
- Policies TO authenticated avec vérification de propriété via schools.owner_id.
*/

-- Add new columns to grades
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS academic_year text NOT NULL DEFAULT '2026-2027';
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS assessment_type text NOT NULL DEFAULT 'devoir';
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS grade_status text NOT NULL DEFAULT 'draft' CHECK (grade_status IN ('draft', 'validated'));
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS is_absent boolean NOT NULL DEFAULT false;
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS is_exempt boolean NOT NULL DEFAULT false;
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS not_graded boolean NOT NULL DEFAULT false;
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS modified_by text;
ALTER TABLE public.grades ADD COLUMN IF NOT EXISTS modification_reason text;

-- Update the unique constraint to include academic_year
ALTER TABLE public.grades DROP CONSTRAINT IF EXISTS grades_student_id_subject_name_assessment_name_period_name_key;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'grades_student_subject_assessment_period_year_key') THEN
    ALTER TABLE public.grades ADD CONSTRAINT grades_student_subject_assessment_period_year_key
      UNIQUE (student_id, subject_name, assessment_name, period_name, academic_year);
  END IF;
END $$;

-- grade_history table
CREATE TABLE IF NOT EXISTS public.grade_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  grade_id uuid NOT NULL REFERENCES public.grades(id) ON DELETE CASCADE,
  old_score numeric(6,2),
  new_score numeric(6,2),
  old_max_score numeric(6,2),
  new_max_score numeric(6,2),
  modified_by text NOT NULL DEFAULT '',
  modification_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS grade_history_grade_idx ON public.grade_history(grade_id);
CREATE INDEX IF NOT EXISTS grade_history_school_idx ON public.grade_history(school_id);

ALTER TABLE public.grade_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own grade_history" ON public.grade_history;
CREATE POLICY "Users can view own grade_history" ON public.grade_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grade_history.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own grade_history" ON public.grade_history;
CREATE POLICY "Users can create own grade_history" ON public.grade_history FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = grade_history.school_id AND schools.owner_id = auth.uid()));

-- pedagogical_settings table
CREATE TABLE IF NOT EXISTS public.pedagogical_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year text NOT NULL DEFAULT '2026-2027',
  level_name text,
  class_name text,
  formula_type text NOT NULL DEFAULT 'simple' CHECK (formula_type IN ('simple', 'weighted')),
  devoir_pct numeric(5,2) NOT NULL DEFAULT 40,
  composition_pct numeric(5,2) NOT NULL DEFAULT 60,
  default_max_score numeric(6,2) NOT NULL DEFAULT 20,
  allowed_max_scores text[] NOT NULL DEFAULT ARRAY['10','20','40','100'],
  evaluation_types text[] NOT NULL DEFAULT ARRAY['Devoir 1','Devoir 2','Devoir 3','Devoir 4','Composition'],
  absence_behavior text NOT NULL DEFAULT 'skip' CHECK (absence_behavior IN ('zero', 'skip')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, level_name, class_name)
);

ALTER TABLE public.pedagogical_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own pedagogical_settings" ON public.pedagogical_settings;
CREATE POLICY "Users can view own pedagogical_settings" ON public.pedagogical_settings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = pedagogical_settings.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own pedagogical_settings" ON public.pedagogical_settings;
CREATE POLICY "Users can create own pedagogical_settings" ON public.pedagogical_settings FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = pedagogical_settings.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own pedagogical_settings" ON public.pedagogical_settings;
CREATE POLICY "Users can update own pedagogical_settings" ON public.pedagogical_settings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = pedagogical_settings.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = pedagogical_settings.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own pedagogical_settings" ON public.pedagogical_settings;
CREATE POLICY "Users can delete own pedagogical_settings" ON public.pedagogical_settings FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = pedagogical_settings.school_id AND schools.owner_id = auth.uid()));

-- Insert default pedagogical settings for existing schools
INSERT INTO pedagogical_settings (school_id, academic_year)
SELECT id, '2026-2027' FROM schools
ON CONFLICT (school_id, academic_year, level_name, class_name) DO NOTHING;

-- Add index on grades for academic_year
CREATE INDEX IF NOT EXISTS grades_academic_year_idx ON public.grades(school_id, academic_year);
