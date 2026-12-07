/*
# Create school cards

1. New Tables
- `school_cards` — printable student identity cards linked to an enrolled student.
- `id` (uuid, primary key) — unique card record.
- `school_id` (uuid, required) — owning school.
- `student_id` (uuid, required) — enrolled student represented by the card.
- `card_number` (text, required) — unique school card number.
- `academic_year` (text, required) — school year printed on the card.
- `issued_at` (date) — issue date.
- `expires_at` (date) — expiration date.
- `status` (text) — active, expired, or cancelled.
- `created_at` and `updated_at` — audit timestamps.

2. Relationships and Integrity
- Each card belongs to one school and one student.
- A student can have one card per academic year.
- Deleting a student removes their card records without affecting other school data.

3. Security
- Row-level security is enabled.
- Authenticated school owners receive separate SELECT, INSERT, UPDATE, and DELETE policies.
- Every policy validates ownership through the related school.
*/

CREATE TABLE IF NOT EXISTS school_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  card_number text NOT NULL,
  academic_year text NOT NULL DEFAULT '2026-2027',
  issued_at date NOT NULL DEFAULT CURRENT_DATE,
  expires_at date NOT NULL DEFAULT '2027-08-31',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, student_id, academic_year),
  UNIQUE (school_id, card_number)
);

ALTER TABLE school_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_school_cards" ON school_cards;
CREATE POLICY "select_own_school_cards" ON school_cards FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = school_cards.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_school_cards" ON school_cards;
CREATE POLICY "insert_own_school_cards" ON school_cards FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = school_cards.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_school_cards" ON school_cards;
CREATE POLICY "update_own_school_cards" ON school_cards FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = school_cards.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = school_cards.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_school_cards" ON school_cards;
CREATE POLICY "delete_own_school_cards" ON school_cards FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = school_cards.school_id AND schools.owner_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_school_cards_school ON school_cards(school_id);
CREATE INDEX IF NOT EXISTS idx_school_cards_student ON school_cards(student_id);
