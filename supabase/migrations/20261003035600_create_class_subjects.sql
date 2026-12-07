/*
# class_subjects — Association Classe/Matière avec coefficient par année scolaire

1. Objectif
- Le coefficient n'est plus global sur la matière, il dépend de la classe ET de l'année scolaire.
- Une même matière (ex. Mathématiques) peut avoir coef 4 en 6ème et coef 5 en Terminale.
- Les affectations sont liées à l'année scolaire pour préserver l'historique des bulletins.

2. Nouvelle table `class_subjects`
- id, school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status, created_at, updated_at
- Contrainte d'unicité sur (school_id, academic_year, class_id, subject_id)

3. Modifications `subjects`
- Ajout colonnes: description, is_active
- Le coefficient global reste pour compatibilité ascendante mais n'est plus utilisé dans les calculs

4. RLS + policies TO authenticated (owner check via schools)

5. Notes
- academic_year est en texte (ex. "2026-2027") car la table academic_years du module supérieur n'est pas utilisée dans le module primaire/secondaire
- teacher_id référence teachers(id) ON DELETE SET NULL
*/

CREATE TABLE IF NOT EXISTS public.class_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year text NOT NULL DEFAULT '2026-2027',
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  coefficient numeric(5,2) NOT NULL DEFAULT 1 CHECK (coefficient > 0),
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  volume_horaire integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, class_id, subject_id)
);

CREATE INDEX IF NOT EXISTS class_subjects_school_idx ON public.class_subjects(school_id);
CREATE INDEX IF NOT EXISTS class_subjects_class_idx ON public.class_subjects(class_id);
CREATE INDEX IF NOT EXISTS class_subjects_subject_idx ON public.class_subjects(subject_id);

ALTER TABLE public.class_subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own class_subjects" ON public.class_subjects;
CREATE POLICY "Users can view own class_subjects" ON public.class_subjects FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = class_subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own class_subjects" ON public.class_subjects;
CREATE POLICY "Users can create own class_subjects" ON public.class_subjects FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = class_subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own class_subjects" ON public.class_subjects;
CREATE POLICY "Users can update own class_subjects" ON public.class_subjects FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = class_subjects.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = class_subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own class_subjects" ON public.class_subjects;
CREATE POLICY "Users can delete own class_subjects" ON public.class_subjects FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = class_subjects.school_id AND schools.owner_id = auth.uid()));

-- Add description and is_active to subjects
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Insert demo data: assign subjects to classes with coefficients
INSERT INTO class_subjects (school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status)
SELECT '586c642a-9222-401b-994b-b6e84549f60d', '2026-2027', c.id, s.id, 4, NULL, 6, 'active'
FROM classes c, subjects s
WHERE c.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND s.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND c.name = '6ème A' AND s.name = 'Mathématiques'
ON CONFLICT DO NOTHING;

INSERT INTO class_subjects (school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status)
SELECT '586c642a-9222-401b-994b-b6e84549f60d', '2026-2027', c.id, s.id, 4, NULL, 6, 'active'
FROM classes c, subjects s
WHERE c.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND s.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND c.name = '6ème A' AND s.name = 'Français'
ON CONFLICT DO NOTHING;

INSERT INTO class_subjects (school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status)
SELECT '586c642a-9222-401b-994b-b6e84549f60d', '2026-2027', c.id, s.id, 2, NULL, 4, 'active'
FROM classes c, subjects s
WHERE c.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND s.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND c.name = '6ème A' AND s.name = 'Anglais'
ON CONFLICT DO NOTHING;

INSERT INTO class_subjects (school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status)
SELECT '586c642a-9222-401b-994b-b6e84549f60d', '2026-2027', c.id, s.id, 2, NULL, 3, 'active'
FROM classes c, subjects s
WHERE c.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND s.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND c.name = '6ème A' AND s.name = 'Histoire-Géographie'
ON CONFLICT DO NOTHING;

-- 3ème A: Mathématiques coef 5, Français coef 4, Anglais coef 2, Histoire-Géo coef 2
INSERT INTO class_subjects (school_id, academic_year, class_id, subject_id, coefficient, teacher_id, volume_horaire, status)
SELECT '586c642a-9222-401b-994b-b6e84549f60d', '2026-2027', c.id, s.id,
  CASE s.name
    WHEN 'Mathématiques' THEN 5
    WHEN 'Français' THEN 4
    WHEN 'Anglais' THEN 2
    WHEN 'Histoire-Géographie' THEN 2
    ELSE 1
  END, NULL,
  CASE s.name
    WHEN 'Mathématiques' THEN 6
    WHEN 'Français' THEN 6
    WHEN 'Anglais' THEN 4
    WHEN 'Histoire-Géographie' THEN 3
    ELSE 3
  END, 'active'
FROM classes c, subjects s
WHERE c.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND s.school_id = '586c642a-9222-401b-994b-b6e84549f60d'
  AND c.name = '3ème A'
  AND s.name IN ('Mathématiques', 'Français', 'Anglais', 'Histoire-Géographie')
ON CONFLICT DO NOTHING;
