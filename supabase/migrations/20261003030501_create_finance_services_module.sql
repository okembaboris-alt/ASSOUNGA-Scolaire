/*
# Module Finances étendu et Services

1. Nouvelles Tables — Finances
- `fee_types` — Types de frais (inscription, scolarité, mensualité, cantine, transport, autres)
  - id, school_id, name, fee_category, amount, class_name, description, is_recurring, billing_frequency
- `invoices` — Factures émises
  - id, school_id, student_id, invoice_number, invoice_date, due_date, total_amount, paid_amount, status, items (jsonb), academic_year
- `receipts` — Reçus de paiement
  - id, school_id, student_id, invoice_id, receipt_number, receipt_date, amount, payment_method, description, academic_year
- `unpaid_balances` — Suivi des impayés et recouvrement
  - id, school_id, student_id, amount_due, due_date, reminder_count, last_reminder_date, status, remarks

2. Nouvelles Tables — Services
- `books` — Catalogue de la bibliothèque
  - id, school_id, title, author, isbn, category, total_copies, available_copies, condition
- `book_loans` — Emprunts de livres
  - id, school_id, book_id, student_id, loan_date, due_date, return_date, status
- `infirmary_visits` — Passages à l'infirmerie
  - id, school_id, student_id, visit_date, visit_time, reason, observation, treatment, parent_contacted, parent_contact_time
- `supplies` — Fournitures scolaires
  - id, school_id, name, category, stock_quantity, unit, unit_price, description
- `supply_distributions` — Distributions de fournitures aux élèves
  - id, school_id, student_id, supply_id, quantity, distribution_date, remarks
- `school_activities` — Activités scolaires (sorties, voyages, événements)
  - id, school_id, title, activity_type, description, start_date, end_date, location, cost, max_participants
- `activity_participants` — Participants aux activités
  - id, school_id, activity_id, student_id, has_parent_authorization, registered_date, status

3. Sécurité
- RLS activée sur toutes les nouvelles tables
- Policies TO anon, authenticated

4. Notes
- fee_types supporte les montants par classe/niveau
- invoices stocke les lignes en jsonb
- receipts sont liées aux factures optionnellement
- book_loans gère les retards via return_date null et due_date dépassée
- school_activities gère les autorisations parentales
*/

-- ===== FRAIS & TARIFS =====
CREATE TABLE IF NOT EXISTS fee_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  fee_category text NOT NULL DEFAULT 'tuition' CHECK (fee_category IN ('registration', 'tuition', 'monthly', 'canteen', 'transport', 'other')),
  amount numeric(10,2) NOT NULL DEFAULT 0,
  class_name text,
  description text,
  is_recurring boolean NOT NULL DEFAULT false,
  billing_frequency text DEFAULT 'monthly' CHECK (billing_frequency IN ('one_time', 'monthly', 'quarterly', 'annually')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE fee_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_fee_types" ON fee_types;
CREATE POLICY "anon_select_fee_types" ON fee_types FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_fee_types" ON fee_types;
CREATE POLICY "anon_insert_fee_types" ON fee_types FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_fee_types" ON fee_types;
CREATE POLICY "anon_update_fee_types" ON fee_types FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_fee_types" ON fee_types;
CREATE POLICY "anon_delete_fee_types" ON fee_types FOR DELETE TO anon, authenticated USING (true);

-- ===== FACTURES =====
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  invoice_number text NOT NULL DEFAULT '',
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  paid_amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'overdue', 'cancelled')),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  academic_year text NOT NULL DEFAULT '2026-2027',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_invoices" ON invoices;
CREATE POLICY "anon_select_invoices" ON invoices FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_invoices" ON invoices;
CREATE POLICY "anon_insert_invoices" ON invoices FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_invoices" ON invoices;
CREATE POLICY "anon_update_invoices" ON invoices FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_invoices" ON invoices;
CREATE POLICY "anon_delete_invoices" ON invoices FOR DELETE TO anon, authenticated USING (true);

-- ===== REÇUS =====
CREATE TABLE IF NOT EXISTS receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL,
  receipt_number text NOT NULL DEFAULT '',
  receipt_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'mobile_money', 'bank_transfer', 'check', 'other')),
  description text,
  academic_year text NOT NULL DEFAULT '2026-2027',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_receipts" ON receipts;
CREATE POLICY "anon_select_receipts" ON receipts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_receipts" ON receipts;
CREATE POLICY "anon_insert_receipts" ON receipts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_receipts" ON receipts;
CREATE POLICY "anon_update_receipts" ON receipts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_receipts" ON receipts;
CREATE POLICY "anon_delete_receipts" ON receipts FOR DELETE TO anon, authenticated USING (true);

-- ===== IMPAYÉS / RECOUVREMENT =====
CREATE TABLE IF NOT EXISTS unpaid_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount_due numeric(10,2) NOT NULL DEFAULT 0,
  due_date date,
  reminder_count integer NOT NULL DEFAULT 0,
  last_reminder_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reminded', 'resolved', 'escalated')),
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE unpaid_balances ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_unpaid_balances" ON unpaid_balances;
CREATE POLICY "anon_select_unpaid_balances" ON unpaid_balances FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_unpaid_balances" ON unpaid_balances;
CREATE POLICY "anon_insert_unpaid_balances" ON unpaid_balances FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_unpaid_balances" ON unpaid_balances;
CREATE POLICY "anon_update_unpaid_balances" ON unpaid_balances FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_unpaid_balances" ON unpaid_balances;
CREATE POLICY "anon_delete_unpaid_balances" ON unpaid_balances FOR DELETE TO anon, authenticated USING (true);

-- ===== BIBLIOTHÈQUE =====
CREATE TABLE IF NOT EXISTS books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  author text,
  isbn text,
  category text,
  total_copies integer NOT NULL DEFAULT 1,
  available_copies integer NOT NULL DEFAULT 1,
  condition text NOT NULL DEFAULT 'good' CHECK (condition IN ('new', 'good', 'worn', 'damaged')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_books" ON books;
CREATE POLICY "anon_select_books" ON books FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_books" ON books;
CREATE POLICY "anon_insert_books" ON books FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_books" ON books;
CREATE POLICY "anon_update_books" ON books FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_books" ON books;
CREATE POLICY "anon_delete_books" ON books FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS book_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  loan_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date NOT NULL DEFAULT (CURRENT_DATE + 14),
  return_date date,
  status text NOT NULL DEFAULT 'loaned' CHECK (status IN ('loaned', 'returned', 'overdue', 'lost')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE book_loans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_book_loans" ON book_loans;
CREATE POLICY "anon_select_book_loans" ON book_loans FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_book_loans" ON book_loans;
CREATE POLICY "anon_insert_book_loans" ON book_loans FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_book_loans" ON book_loans;
CREATE POLICY "anon_update_book_loans" ON book_loans FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_book_loans" ON book_loans;
CREATE POLICY "anon_delete_book_loans" ON book_loans FOR DELETE TO anon, authenticated USING (true);

-- ===== INFIRMERIE =====
CREATE TABLE IF NOT EXISTS infirmary_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_time text,
  reason text NOT NULL DEFAULT '',
  observation text,
  treatment text,
  parent_contacted boolean NOT NULL DEFAULT false,
  parent_contact_time text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE infirmary_visits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_infirmary_visits" ON infirmary_visits;
CREATE POLICY "anon_select_infirmary_visits" ON infirmary_visits FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_infirmary_visits" ON infirmary_visits;
CREATE POLICY "anon_insert_infirmary_visits" ON infirmary_visits FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_infirmary_visits" ON infirmary_visits;
CREATE POLICY "anon_update_infirmary_visits" ON infirmary_visits FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_infirmary_visits" ON infirmary_visits;
CREATE POLICY "anon_delete_infirmary_visits" ON infirmary_visits FOR DELETE TO anon, authenticated USING (true);

-- ===== FOURNITURES =====
CREATE TABLE IF NOT EXISTS supplies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  category text,
  stock_quantity integer NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'pièce',
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE supplies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_supplies" ON supplies;
CREATE POLICY "anon_select_supplies" ON supplies FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_supplies" ON supplies;
CREATE POLICY "anon_insert_supplies" ON supplies FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_supplies" ON supplies;
CREATE POLICY "anon_update_supplies" ON supplies FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_supplies" ON supplies;
CREATE POLICY "anon_delete_supplies" ON supplies FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS supply_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  supply_id uuid NOT NULL REFERENCES supplies(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1,
  distribution_date date NOT NULL DEFAULT CURRENT_DATE,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE supply_distributions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_supply_distributions" ON supply_distributions;
CREATE POLICY "anon_select_supply_distributions" ON supply_distributions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_supply_distributions" ON supply_distributions;
CREATE POLICY "anon_insert_supply_distributions" ON supply_distributions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_supply_distributions" ON supply_distributions;
CREATE POLICY "anon_update_supply_distributions" ON supply_distributions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_supply_distributions" ON supply_distributions;
CREATE POLICY "anon_delete_supply_distributions" ON supply_distributions FOR DELETE TO anon, authenticated USING (true);

-- ===== ACTIVITÉS SCOLAIRES =====
CREATE TABLE IF NOT EXISTS school_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  activity_type text NOT NULL DEFAULT 'outing' CHECK (activity_type IN ('outing', 'trip', 'excursion', 'event', 'workshop', 'competition')),
  description text,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  location text,
  cost numeric(10,2) NOT NULL DEFAULT 0,
  max_participants integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE school_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_school_activities" ON school_activities;
CREATE POLICY "anon_select_school_activities" ON school_activities FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_school_activities" ON school_activities;
CREATE POLICY "anon_insert_school_activities" ON school_activities FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_school_activities" ON school_activities;
CREATE POLICY "anon_update_school_activities" ON school_activities FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_school_activities" ON school_activities;
CREATE POLICY "anon_delete_school_activities" ON school_activities FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS activity_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES school_activities(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  has_parent_authorization boolean NOT NULL DEFAULT false,
  registered_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'confirmed', 'declined', 'attended', 'absent')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE activity_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_activity_participants" ON activity_participants;
CREATE POLICY "anon_select_activity_participants" ON activity_participants FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_activity_participants" ON activity_participants;
CREATE POLICY "anon_insert_activity_participants" ON activity_participants FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_activity_participants" ON activity_participants;
CREATE POLICY "anon_update_activity_participants" ON activity_participants FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_activity_participants" ON activity_participants;
CREATE POLICY "anon_delete_activity_participants" ON activity_participants FOR DELETE TO anon, authenticated USING (true);
