/*
# Module Parents/Tuteurs et Transferts

1. Nouvelles Tables
- `guardians` — Parents/Tuteurs des élèves (un parent peut avoir plusieurs enfants)
  - id, school_id, first_name, last_name, phone, email, relationship, profession, address, photo_url
- `student_guardians` — Lien entre élèves et parents (un élève peut avoir plusieurs parents)
  - id, school_id, student_id, guardian_id, is_primary
- `transfers` — Transferts d'élèves (entrée/sortie vers un autre établissement)
  - id, school_id, student_id, transfer_type (incoming/outgoing), transfer_date, origin_school, destination_school, reason, status, academic_year
  - reference_number, document_received, remarks

2. Sécurité
- RLS activée sur toutes les nouvelles tables
- Policies TO anon, authenticated

3. Notes
- guardians permet de centraliser les contacts parentaux
- student_guardians permet la relation many-to-many avec priorité (is_primary)
- transfers gère les entrées et sorties d'élèves
*/

-- ===== PARENTS / TUTEURS =====
CREATE TABLE IF NOT EXISTS guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text,
  relationship text NOT NULL DEFAULT 'parent' CHECK (relationship IN ('parent', 'tutor', 'godparent', 'sibling', 'other')),
  profession text,
  address text,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE guardians ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_guardians" ON guardians;
CREATE POLICY "anon_select_guardians" ON guardians FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_guardians" ON guardians;
CREATE POLICY "anon_insert_guardians" ON guardians FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_guardians" ON guardians;
CREATE POLICY "anon_update_guardians" ON guardians FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_guardians" ON guardians;
CREATE POLICY "anon_delete_guardians" ON guardians FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS student_guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  guardian_id uuid NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE student_guardians ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_student_guardians" ON student_guardians;
CREATE POLICY "anon_select_student_guardians" ON student_guardians FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_student_guardians" ON student_guardians;
CREATE POLICY "anon_insert_student_guardians" ON student_guardians FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_student_guardians" ON student_guardians;
CREATE POLICY "anon_update_student_guardians" ON student_guardians FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_student_guardians" ON student_guardians;
CREATE POLICY "anon_delete_student_guardians" ON student_guardians FOR DELETE TO anon, authenticated USING (true);

-- ===== TRANSFERTS =====
CREATE TABLE IF NOT EXISTS transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  transfer_type text NOT NULL DEFAULT 'outgoing' CHECK (transfer_type IN ('incoming', 'outgoing')),
  transfer_date date NOT NULL DEFAULT CURRENT_DATE,
  origin_school text,
  destination_school text,
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  academic_year text NOT NULL DEFAULT '2026-2027',
  reference_number text,
  document_received boolean NOT NULL DEFAULT false,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_transfers" ON transfers;
CREATE POLICY "anon_select_transfers" ON transfers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_transfers" ON transfers;
CREATE POLICY "anon_insert_transfers" ON transfers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_transfers" ON transfers;
CREATE POLICY "anon_update_transfers" ON transfers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_transfers" ON transfers;
CREATE POLICY "anon_delete_transfers" ON transfers FOR DELETE TO anon, authenticated USING (true);
