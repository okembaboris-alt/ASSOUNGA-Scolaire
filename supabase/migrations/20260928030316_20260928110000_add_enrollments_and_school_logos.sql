/*
# Add enrollment records and establishment logos

1. New columns
- `schools.logo_path`: private storage path for the establishment logo. The path is reused when rendering official school documents.

2. New tables
- `enrollments`: structured admission requests based on the supplied SUNGA enrollment form.
- Student identity, school history, parent/tutor contacts, emergency contact, requested class, financial information, supplied documents, and review status are stored per establishment.

3. Security
- Row-level security is enabled on `enrollments`.
- Authenticated users can only access enrollment records belonging to a school they own.
- The private `school-logos` storage bucket is restricted to the owner of the school folder.
- Storage policies cover SELECT, INSERT, UPDATE, and DELETE separately.

4. Important notes
- Existing student, payment, school, and document data is preserved.
- Logo files are kept private and are read through short-lived signed URLs.
- Enrollment records can be converted into students by the school workflow after review.
*/

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS logo_path text;

CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  enrollment_number text NOT NULL,
  academic_year text NOT NULL DEFAULT '2026-2027',
  enrollment_type text NOT NULL DEFAULT 'Nouvelle' CHECK (enrollment_type IN ('Nouvelle', 'Réinscription')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'converted')),
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  registration_number text NOT NULL DEFAULT '',
  gender text NOT NULL DEFAULT 'F' CHECK (gender IN ('F', 'M', 'X')),
  birth_date date,
  birth_place text NOT NULL DEFAULT '',
  nationality text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  requested_class text NOT NULL DEFAULT '',
  previous_class text NOT NULL DEFAULT '',
  previous_school text NOT NULL DEFAULT '',
  previous_year text NOT NULL DEFAULT '',
  regime text NOT NULL DEFAULT 'Externat' CHECK (regime IN ('Internat', 'Externat')),
  father_name text NOT NULL DEFAULT '',
  father_profession text NOT NULL DEFAULT '',
  father_phone text NOT NULL DEFAULT '',
  father_address text NOT NULL DEFAULT '',
  mother_name text NOT NULL DEFAULT '',
  mother_profession text NOT NULL DEFAULT '',
  mother_phone text NOT NULL DEFAULT '',
  mother_address text NOT NULL DEFAULT '',
  emergency_name text NOT NULL DEFAULT '',
  emergency_relation text NOT NULL DEFAULT '',
  emergency_phone text NOT NULL DEFAULT '',
  emergency_address text NOT NULL DEFAULT '',
  registration_fee integer NOT NULL DEFAULT 0 CHECK (registration_fee >= 0),
  tuition_fee integer NOT NULL DEFAULT 0 CHECK (tuition_fee >= 0),
  amount_paid integer NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  payment_method text NOT NULL DEFAULT 'Espèces' CHECK (payment_method IN ('Espèces', 'Mobile Money', 'Banque', 'Carte')),
  payment_reference text NOT NULL DEFAULT '',
  documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, enrollment_number)
);

CREATE INDEX IF NOT EXISTS enrollments_school_id_idx ON public.enrollments(school_id);
CREATE INDEX IF NOT EXISTS enrollments_status_idx ON public.enrollments(school_id, status);

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own enrollments" ON public.enrollments;
CREATE POLICY "Users can view own enrollments" ON public.enrollments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = enrollments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can create own enrollments" ON public.enrollments;
CREATE POLICY "Users can create own enrollments" ON public.enrollments FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = enrollments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own enrollments" ON public.enrollments;
CREATE POLICY "Users can update own enrollments" ON public.enrollments FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = enrollments.school_id AND schools.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = enrollments.school_id AND schools.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete own enrollments" ON public.enrollments;
CREATE POLICY "Users can delete own enrollments" ON public.enrollments FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.schools WHERE schools.id = enrollments.school_id AND schools.owner_id = auth.uid()));

INSERT INTO storage.buckets (id, name, public)
VALUES ('school-logos', 'school-logos', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Owners can view school logos" ON storage.objects;
CREATE POLICY "Owners can view school logos" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'school-logos' AND EXISTS (
  SELECT 1 FROM public.schools WHERE schools.id::text = (storage.foldername(name))[1] AND schools.owner_id = auth.uid()
));
DROP POLICY IF EXISTS "Owners can upload school logos" ON storage.objects;
CREATE POLICY "Owners can upload school logos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'school-logos' AND EXISTS (
  SELECT 1 FROM public.schools WHERE schools.id::text = (storage.foldername(name))[1] AND schools.owner_id = auth.uid()
));
DROP POLICY IF EXISTS "Owners can update school logos" ON storage.objects;
CREATE POLICY "Owners can update school logos" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'school-logos' AND EXISTS (
  SELECT 1 FROM public.schools WHERE schools.id::text = (storage.foldername(name))[1] AND schools.owner_id = auth.uid()
))
WITH CHECK (bucket_id = 'school-logos' AND EXISTS (
  SELECT 1 FROM public.schools WHERE schools.id::text = (storage.foldername(name))[1] AND schools.owner_id = auth.uid()
));
DROP POLICY IF EXISTS "Owners can delete school logos" ON storage.objects;
CREATE POLICY "Owners can delete school logos" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'school-logos' AND EXISTS (
  SELECT 1 FROM public.schools WHERE schools.id::text = (storage.foldername(name))[1] AND schools.owner_id = auth.uid()
));