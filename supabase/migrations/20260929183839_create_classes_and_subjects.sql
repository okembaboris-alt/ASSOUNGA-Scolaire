/*
# ASSOUNGA — Classes et Matières

1. Objectif
- Permettre à chaque établissement de gérer ses classes et ses matières de manière structurée.
- Remplacer le texte libre actuel par des listes gérables (ajout / suppression / modification).

2. Nouvelles tables

## `classes`
- `id` : identifiant unique.
- `school_id` : établissement propriétaire.
- `name` : nom de la classe (ex. 6ème A, CM2 B, Terminale D).
- `level` : niveau d'enseignement (ex. Maternelle, Primaire, Secondaire, Supérieur).
- `capacity` : effectif maximum (optionnel, défaut 0 = illimité).
- `main_teacher_id` : enseignant principal (optionnel).
- `created_at` / `updated_at` : traçabilité.

## `subjects`
- `id` : identifiant unique.
- `school_id` : établissement propriétaire.
- `name` : nom de la matière (ex. Mathématiques, Français, Histoire-Géo).
- `code` : code court (ex. MATH, FR, HG).
- `coefficient` : coefficient par défaut (défaut 1).
- `created_at` / `updated_at` : traçabilité.

3. Sécurité
- RLS activé sur les deux tables.
- CRUD réservé aux utilisateurs authentifiés propriétaires de l'établissement.
- Aucun accès anonyme.

4. Intégrité
- Contrainte d'unicité sur (school_id, name) pour les deux tables.
- Index sur school_id pour les recherches fréquentes.
*/

CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  level text NOT NULL DEFAULT '',
  capacity integer NOT NULL DEFAULT 0,
  main_teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);

CREATE INDEX IF NOT EXISTS classes_school_idx ON public.classes(school_id);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  coefficient numeric NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);

CREATE INDEX IF NOT EXISTS subjects_school_idx ON public.subjects(school_id);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own classes" ON public.classes;
CREATE POLICY "Users can view own classes" ON public.classes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = classes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own classes" ON public.classes;
CREATE POLICY "Users can create own classes" ON public.classes FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = classes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own classes" ON public.classes;
CREATE POLICY "Users can update own classes" ON public.classes FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = classes.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = classes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own classes" ON public.classes;
CREATE POLICY "Users can delete own classes" ON public.classes FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = classes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects;
CREATE POLICY "Users can view own subjects" ON public.subjects FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own subjects" ON public.subjects;
CREATE POLICY "Users can create own subjects" ON public.subjects FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects;
CREATE POLICY "Users can update own subjects" ON public.subjects FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = subjects.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = subjects.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects;
CREATE POLICY "Users can delete own subjects" ON public.subjects FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = subjects.school_id AND schools.owner_id = auth.uid()));