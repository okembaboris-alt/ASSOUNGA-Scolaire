/*
# ASSOUNGA SCOLAIRE — socle multi-établissements

1. Objectif
- Créer les tables minimales pour démarrer le tableau de bord scolaire.
- Chaque établissement appartient à l’utilisateur qui le crée.
- Les données scolaires sont isolées par établissement grâce aux politiques RLS.

2. Nouvelles tables et colonnes
- `profiles`: identité et rôle de l’utilisateur connecté.
- `schools`: identité, coordonnées et couleurs d’un établissement.
- `students`: fiche de base des élèves rattachés à un établissement.
- `payments`: suivi des paiements d’un établissement.
- `attendance`: suivi quotidien des présences d’un élève.

3. Sécurité
- RLS activé sur toutes les tables.
- Les utilisateurs authentifiés ne voient que leurs propres établissements et les données qui leur appartiennent.
- Les utilisateurs anonymes n’ont aucun accès aux données privées.

4. Notes
- Les fichiers, bulletins PDF, QR codes et modules avancés pourront être ajoutés dans des migrations séparées.
- Les valeurs financières sont stockées en FCFA via des nombres entiers.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'school_admin' CHECK (role IN ('super_admin', 'school_admin', 'director', 'secretary', 'teacher', 'accountant', 'parent', 'student')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  short_name text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Brazzaville',
  country text NOT NULL DEFAULT 'Congo-Brazzaville',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#12366b',
  secondary_color text NOT NULL DEFAULT '#c8922e',
  currency text NOT NULL DEFAULT 'XAF',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  registration_number text NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  gender text NOT NULL DEFAULT 'F' CHECK (gender IN ('F', 'M', 'X')),
  birth_date date,
  class_name text NOT NULL DEFAULT '',
  level_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'transferred', 'excluded', 'graduated', 'archived')),
  guardian_name text NOT NULL DEFAULT '',
  guardian_phone text NOT NULL DEFAULT '',
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, registration_number)
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  reference text NOT NULL,
  payer_name text NOT NULL,
  amount integer NOT NULL CHECK (amount >= 0),
  fee_type text NOT NULL DEFAULT 'Scolarité',
  payment_method text NOT NULL DEFAULT 'Espèces' CHECK (payment_method IN ('Espèces', 'Mobile Money', 'Banque', 'Carte')),
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'cancelled', 'refunded')),
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, reference)
);

CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'justified')),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS students_school_id_idx ON public.students(school_id);
CREATE INDEX IF NOT EXISTS payments_school_id_idx ON public.payments(school_id);
CREATE INDEX IF NOT EXISTS attendance_school_date_idx ON public.attendance(school_id, attendance_date);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own schools" ON public.schools;
CREATE POLICY "Users can view own schools" ON public.schools FOR SELECT TO authenticated USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can create own schools" ON public.schools;
CREATE POLICY "Users can create own schools" ON public.schools FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can update own schools" ON public.schools;
CREATE POLICY "Users can update own schools" ON public.schools FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can delete own schools" ON public.schools;
CREATE POLICY "Users can delete own schools" ON public.schools FOR DELETE TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can view own students" ON public.students;
CREATE POLICY "Users can view own students" ON public.students FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can create own students" ON public.students;
CREATE POLICY "Users can create own students" ON public.students FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own students" ON public.students;
CREATE POLICY "Users can update own students" ON public.students FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own students" ON public.students;
CREATE POLICY "Users can delete own students" ON public.students FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = students.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can view own payments" ON public.payments;
CREATE POLICY "Users can view own payments" ON public.payments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can create own payments" ON public.payments;
CREATE POLICY "Users can create own payments" ON public.payments FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own payments" ON public.payments;
CREATE POLICY "Users can update own payments" ON public.payments FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own payments" ON public.payments;
CREATE POLICY "Users can delete own payments" ON public.payments FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = payments.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "Users can view own attendance" ON public.attendance;
CREATE POLICY "Users can view own attendance" ON public.attendance FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can create own attendance" ON public.attendance;
CREATE POLICY "Users can create own attendance" ON public.attendance FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own attendance" ON public.attendance;
CREATE POLICY "Users can update own attendance" ON public.attendance FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance.school_id AND schools.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own attendance" ON public.attendance;
CREATE POLICY "Users can delete own attendance" ON public.attendance FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = attendance.school_id AND schools.owner_id = auth.uid()));