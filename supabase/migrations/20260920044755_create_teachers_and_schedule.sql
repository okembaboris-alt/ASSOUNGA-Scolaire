/*
# ASSOUNGA SCOLAIRE — enseignants et emploi du temps

1. Objectif
- Ajouter le module enseignants : fiches, matières enseignées, contact.
- Ajouter l'emploi du temps hebdomadaire : créneaux liés à une classe, une matière et un enseignant.

2. Nouvelles tables

## `teachers`
- `id`: identifiant unique.
- `school_id`: établissement propriétaire.
- `first_name` / `last_name`: identité de l'enseignant.
- `email` / `phone`: coordonnées.
- `subjects`: matières enseignées (texte libre, séparé par virgules).
- `status`: actif ou inactif.

## `schedule_slots`
- `id`: identifiant unique.
- `school_id`: établissement propriétaire.
- `class_name`: classe concernée (ex. 6ème A).
- `subject_name`: matière enseignée.
- `teacher_id`: enseignant responsable (peut être null si non assigné).
- `day_of_week`: jour de la semaine (Lundi à Dimanche).
- `start_time` / `end_time`: plage horaire (type time).
- `room`: salle de classe (facultatif).
- `created_at`: traçabilité.

3. Sécurité
- RLS activé sur les deux tables.
- CRUD réservé aux utilisateurs authentifiés propriétaires de l'établissement.
- Aucun accès anonyme.

4. Intégrité
- L'heure de fin doit être postérieure à l'heure de début (CHECK).
- Un enseignant ne peut pas être assigné à deux créneaux qui se chevauchent (contrainte applicative côté interface).
*/

CREATE TABLE IF NOT EXISTS public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  subjects text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS teachers_school_idx ON public.teachers(school_id);

ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own teachers" ON public.teachers;
CREATE POLICY "Users can view own teachers" ON public.teachers FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teachers.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own teachers" ON public.teachers;
CREATE POLICY "Users can create own teachers" ON public.teachers FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teachers.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own teachers" ON public.teachers;
CREATE POLICY "Users can update own teachers" ON public.teachers FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teachers.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teachers.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own teachers" ON public.teachers;
CREATE POLICY "Users can delete own teachers" ON public.teachers FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = teachers.school_id AND schools.owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.schedule_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_name text NOT NULL,
  subject_name text NOT NULL,
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  day_of_week text NOT NULL CHECK (day_of_week IN ('Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche')),
  start_time time NOT NULL,
  end_time time NOT NULL,
  room text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS schedule_school_class_idx ON public.schedule_slots(school_id, class_name);
CREATE INDEX IF NOT EXISTS schedule_school_day_idx ON public.schedule_slots(school_id, day_of_week, start_time);

ALTER TABLE public.schedule_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own schedule" ON public.schedule_slots;
CREATE POLICY "Users can view own schedule" ON public.schedule_slots FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = schedule_slots.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own schedule" ON public.schedule_slots;
CREATE POLICY "Users can create own schedule" ON public.schedule_slots FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = schedule_slots.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update own schedule" ON public.schedule_slots;
CREATE POLICY "Users can update own schedule" ON public.schedule_slots FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = schedule_slots.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = schedule_slots.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete own schedule" ON public.schedule_slots;
CREATE POLICY "Users can delete own schedule" ON public.schedule_slots FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = schedule_slots.school_id AND schools.owner_id = auth.uid()));