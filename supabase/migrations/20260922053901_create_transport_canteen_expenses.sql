/*
# Create transport, canteen, and expenses tables

1. New Tables
- `transport_routes` — Bus/vehicle routes for student transport service
  - id (uuid, primary key)
  - school_id (uuid, FK to schools)
  - route_name (text) — e.g. "Ligne 1 — Centre-ville"
  - vehicle_plate (text) — vehicle license plate
  - driver_name (text) — driver's full name
  - driver_phone (text) — driver's phone number
  - capacity (integer) — max seats
  - departure_time (text) — morning departure time
  - return_time (text) — afternoon return time
  - price (integer, default 0) — monthly price in FCFA
  - created_at (timestamptz)

- `transport_assignments` — Links students to transport routes
  - id (uuid, primary key)
  - school_id (uuid, FK to schools)
  - student_id (uuid, FK to students)
  - route_id (uuid, FK to transport_routes)
  - paid (boolean, default false) — whether transport fee is paid
  - created_at (timestamptz)

- `canteen_meals` — Daily meal menus for the canteen
  - id (uuid, primary key)
  - school_id (uuid, FK to schools)
  - meal_date (date) — date of the meal
  - meal_type (text: 'petit_dejeuner' | 'dejeuner' | 'gouter') — meal category
  - menu (text) — description of the meal
  - price (integer, default 0) — price per meal in FCFA
  - servings_planned (integer, default 0) — number of servings planned
  - created_at (timestamptz)

- `canteen_attendance` — Records of students eating at canteen
  - id (uuid, primary key)
  - school_id (uuid, FK to schools)
  - student_id (uuid, FK to students)
  - meal_id (uuid, FK to canteen_meals)
  - paid (boolean, default false) — whether meal was paid
  - created_at (timestamptz)

- `expenses` — School operating expenses
  - id (uuid, primary key)
  - school_id (uuid, FK to schools)
  - category (text) — e.g. "Salaires", "Maintenance", "Fournitures", "Électricité", "Transport", "Cantine"
  - description (text) — expense description
  - amount (integer, check >= 0) — amount in FCFA
  - expense_date (date) — date of expense
  - payment_method (text: 'Espèces' | 'Mobile Money' | 'Banque' | 'Carte')
  - recipient (text) — who/what was paid
  - created_at (timestamptz)

2. Security
- Enable RLS on all new tables.
- Owner-scoped CRUD: each authenticated school owner can manage their own data.
- 4 policies per table (SELECT, INSERT, UPDATE, DELETE).
*/

-- Transport routes
CREATE TABLE IF NOT EXISTS transport_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  route_name text NOT NULL DEFAULT '',
  vehicle_plate text DEFAULT '',
  driver_name text DEFAULT '',
  driver_phone text DEFAULT '',
  capacity integer DEFAULT 0,
  departure_time text DEFAULT '',
  return_time text DEFAULT '',
  price integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transport_routes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_transport_routes" ON transport_routes;
CREATE POLICY "select_own_transport_routes" ON transport_routes FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_routes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_transport_routes" ON transport_routes;
CREATE POLICY "insert_own_transport_routes" ON transport_routes FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_routes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_transport_routes" ON transport_routes;
CREATE POLICY "update_own_transport_routes" ON transport_routes FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_routes.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_routes.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_transport_routes" ON transport_routes;
CREATE POLICY "delete_own_transport_routes" ON transport_routes FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_routes.school_id AND schools.owner_id = auth.uid()));

-- Transport assignments
CREATE TABLE IF NOT EXISTS transport_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  route_id uuid NOT NULL REFERENCES transport_routes(id) ON DELETE CASCADE,
  paid boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transport_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_transport_assignments" ON transport_assignments;
CREATE POLICY "select_own_transport_assignments" ON transport_assignments FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_assignments.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_transport_assignments" ON transport_assignments;
CREATE POLICY "insert_own_transport_assignments" ON transport_assignments FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_assignments.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_transport_assignments" ON transport_assignments;
CREATE POLICY "update_own_transport_assignments" ON transport_assignments FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_assignments.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_assignments.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_transport_assignments" ON transport_assignments;
CREATE POLICY "delete_own_transport_assignments" ON transport_assignments FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = transport_assignments.school_id AND schools.owner_id = auth.uid()));

-- Canteen meals
CREATE TABLE IF NOT EXISTS canteen_meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  meal_date date NOT NULL,
  meal_type text NOT NULL DEFAULT 'dejeuner' CHECK (meal_type IN ('petit_dejeuner', 'dejeuner', 'gouter')),
  menu text DEFAULT '',
  price integer DEFAULT 0,
  servings_planned integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE canteen_meals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_canteen_meals" ON canteen_meals;
CREATE POLICY "select_own_canteen_meals" ON canteen_meals FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_meals.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_canteen_meals" ON canteen_meals;
CREATE POLICY "insert_own_canteen_meals" ON canteen_meals FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_meals.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_canteen_meals" ON canteen_meals;
CREATE POLICY "update_own_canteen_meals" ON canteen_meals FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_meals.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_meals.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_canteen_meals" ON canteen_meals;
CREATE POLICY "delete_own_canteen_meals" ON canteen_meals FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_meals.school_id AND schools.owner_id = auth.uid()));

-- Canteen attendance
CREATE TABLE IF NOT EXISTS canteen_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  meal_id uuid NOT NULL REFERENCES canteen_meals(id) ON DELETE CASCADE,
  paid boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE canteen_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_canteen_attendance" ON canteen_attendance;
CREATE POLICY "select_own_canteen_attendance" ON canteen_attendance FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_attendance.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_canteen_attendance" ON canteen_attendance;
CREATE POLICY "insert_own_canteen_attendance" ON canteen_attendance FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_attendance.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_canteen_attendance" ON canteen_attendance;
CREATE POLICY "update_own_canteen_attendance" ON canteen_attendance FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_attendance.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_attendance.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_canteen_attendance" ON canteen_attendance;
CREATE POLICY "delete_own_canteen_attendance" ON canteen_attendance FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = canteen_attendance.school_id AND schools.owner_id = auth.uid()));

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'Autre',
  description text DEFAULT '',
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text DEFAULT 'Espèces' CHECK (payment_method IN ('Espèces', 'Mobile Money', 'Banque', 'Carte')),
  recipient text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_expenses" ON expenses;
CREATE POLICY "select_own_expenses" ON expenses FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = expenses.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "insert_own_expenses" ON expenses;
CREATE POLICY "insert_own_expenses" ON expenses FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = expenses.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_expenses" ON expenses;
CREATE POLICY "update_own_expenses" ON expenses FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = expenses.school_id AND schools.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = expenses.school_id AND schools.owner_id = auth.uid()));

DROP POLICY IF EXISTS "delete_own_expenses" ON expenses;
CREATE POLICY "delete_own_expenses" ON expenses FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = expenses.school_id AND schools.owner_id = auth.uid()));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transport_routes_school ON transport_routes(school_id);
CREATE INDEX IF NOT EXISTS idx_transport_assignments_school ON transport_assignments(school_id);
CREATE INDEX IF NOT EXISTS idx_transport_assignments_student ON transport_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_canteen_meals_school ON canteen_meals(school_id);
CREATE INDEX IF NOT EXISTS idx_canteen_meals_date ON canteen_meals(meal_date);
CREATE INDEX IF NOT EXISTS idx_canteen_attendance_school ON canteen_attendance(school_id);
CREATE INDEX IF NOT EXISTS idx_canteen_attendance_meal ON canteen_attendance(meal_id);
CREATE INDEX IF NOT EXISTS idx_expenses_school ON expenses(school_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
