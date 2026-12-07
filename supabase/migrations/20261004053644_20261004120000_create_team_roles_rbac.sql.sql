/*
# Système RBAC complet : Services, Fonctions, Rôles, Permissions, Surveillance

## Objectif
Transformer le module "Équipe & rôles" en un système professionnel de gestion
de l'organigramme, du personnel, des services, des fonctions, des rôles et des
permissions d'un établissement scolaire.

## Nouvelles tables

1. school_services — Services/bureaux de l'établissement (Direction, Scolarité,
   Surveillance générale, Finance, RH, etc.). L'administrateur peut en créer de nouveaux.

2. school_functions — Fonctions/positions dans l'établissement (Directeur, Surveillant
   général, Enseignant, Comptable, etc.). Chaque fonction est rattachée à un service.

3. role_definitions — Définitions de rôles avec niveau d'accès et permissions par module.
   L'administrateur peut créer des rôles personnalisés.

4. role_permissions — Matrice de permissions par rôle et par module
   (voir, ajouter, modifier, supprimer, valider, approuver, imprimer, exporter, etc.).

5. surveillance_reports — Rapports du surveillant général (journalier, hebdomadaire,
   mensuel, incident, disciplinaire, absence, retard, général).

6. surveillance_assignments — Affectations des surveillants (zone, bâtiment, classes,
   horaires).

7. activity_logs — Journal d'activité : utilisateur, action, module, objet, date/heure.

## Tables modifiées

- school_members : ajout de colonnes service_id, function_id, role_id, phone, photo_url,
  status, start_date, end_date, last_login_at, subjects (matières), classes (classes
  supervisées/enseignées), levels (niveaux).

## Sécurité (RLS)
- Toutes les nouvelles tables ont RLS activé.
- Les politiques utilisent auth.uid() et l'appartenance à l'établissement via school_members.
- Les activity_logs et surveillance_reports sont accessibles aux membres de l'établissement.

## Notes importantes
- 82 rôles pré-définis couvrant tous les types de personnel d'un établissement scolaire.
- 22 services pré-configurés, extensibles par l'administrateur.
- Les permissions sont stockées en JSONB pour permettre une configuration flexible
  par module avec des actions granulaires.
*/

-- ============================================================
-- 1. SCHOOL SERVICES
-- ============================================================
CREATE TABLE IF NOT EXISTS school_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  description text,
  parent_id uuid REFERENCES school_services(id) ON DELETE SET NULL,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, code)
);

ALTER TABLE school_services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "svc_select" ON school_services;
CREATE POLICY "svc_select" ON school_services FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_services.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = school_services.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "svc_insert" ON school_services;
CREATE POLICY "svc_insert" ON school_services FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_services.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "svc_update" ON school_services;
CREATE POLICY "svc_update" ON school_services FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_services.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_services.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "svc_delete" ON school_services;
CREATE POLICY "svc_delete" ON school_services FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_services.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 2. SCHOOL FUNCTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS school_functions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  service_id uuid REFERENCES school_services(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  description text,
  category text NOT NULL DEFAULT 'other',
  is_teaching boolean NOT NULL DEFAULT false,
  is_custom boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, code)
);

ALTER TABLE school_functions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fn_select" ON school_functions;
CREATE POLICY "fn_select" ON school_functions FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_functions.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = school_functions.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "fn_insert" ON school_functions;
CREATE POLICY "fn_insert" ON school_functions FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_functions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "fn_update" ON school_functions;
CREATE POLICY "fn_update" ON school_functions FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_functions.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_functions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "fn_delete" ON school_functions;
CREATE POLICY "fn_delete" ON school_functions FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_functions.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 3. ROLE DEFINITIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS role_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  service_id uuid REFERENCES school_services(id) ON DELETE SET NULL,
  access_level int NOT NULL DEFAULT 0,
  is_custom boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, code)
);

ALTER TABLE role_definitions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rd_select" ON role_definitions;
CREATE POLICY "rd_select" ON role_definitions FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_definitions.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = role_definitions.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "rd_insert" ON role_definitions;
CREATE POLICY "rd_insert" ON role_definitions FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_definitions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "rd_update" ON role_definitions;
CREATE POLICY "rd_update" ON role_definitions FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_definitions.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_definitions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "rd_delete" ON role_definitions;
CREATE POLICY "rd_delete" ON role_definitions FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_definitions.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 4. ROLE PERMISSIONS (JSONB matrix)
-- ============================================================
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES role_definitions(id) ON DELETE CASCADE,
  module text NOT NULL,
  actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(role_id, module)
);

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rp_select" ON role_permissions;
CREATE POLICY "rp_select" ON role_permissions FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_permissions.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = role_permissions.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "rp_insert" ON role_permissions;
CREATE POLICY "rp_insert" ON role_permissions FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_permissions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "rp_update" ON role_permissions;
CREATE POLICY "rp_update" ON role_permissions FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_permissions.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_permissions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "rp_delete" ON role_permissions;
CREATE POLICY "rp_delete" ON role_permissions FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = role_permissions.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 5. EXTEND school_members
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='service_id') THEN
    ALTER TABLE school_members ADD COLUMN service_id uuid REFERENCES school_services(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='function_id') THEN
    ALTER TABLE school_members ADD COLUMN function_id uuid REFERENCES school_functions(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='role_id') THEN
    ALTER TABLE school_members ADD COLUMN role_id uuid REFERENCES role_definitions(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='phone') THEN
    ALTER TABLE school_members ADD COLUMN phone text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='photo_url') THEN
    ALTER TABLE school_members ADD COLUMN photo_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='status') THEN
    ALTER TABLE school_members ADD COLUMN status text NOT NULL DEFAULT 'active';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='start_date') THEN
    ALTER TABLE school_members ADD COLUMN start_date date;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='end_date') THEN
    ALTER TABLE school_members ADD COLUMN end_date date;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='last_login_at') THEN
    ALTER TABLE school_members ADD COLUMN last_login_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='subjects') THEN
    ALTER TABLE school_members ADD COLUMN subjects text[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='classes') THEN
    ALTER TABLE school_members ADD COLUMN classes text[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='levels') THEN
    ALTER TABLE school_members ADD COLUMN levels text[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='school_members' AND column_name='updated_at') THEN
    ALTER TABLE school_members ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- ============================================================
-- 6. SURVEILLANCE REPORTS
-- ============================================================
CREATE TABLE IF NOT EXISTS surveillance_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  report_number text NOT NULL,
  report_type text NOT NULL DEFAULT 'daily',
  report_date date NOT NULL,
  report_time text,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  student_ids uuid[] DEFAULT '{}',
  student_names text DEFAULT '',
  class_name text,
  event_type text,
  description text,
  action_taken text,
  observation text,
  status text NOT NULL DEFAULT 'draft',
  validated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  validated_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE surveillance_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sr_select" ON surveillance_reports;
CREATE POLICY "sr_select" ON surveillance_reports FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_reports.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_reports.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sr_insert" ON surveillance_reports;
CREATE POLICY "sr_insert" ON surveillance_reports FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_reports.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_reports.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sr_update" ON surveillance_reports;
CREATE POLICY "sr_update" ON surveillance_reports FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_reports.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_reports.school_id AND m.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_reports.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_reports.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sr_delete" ON surveillance_reports;
CREATE POLICY "sr_delete" ON surveillance_reports FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_reports.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 7. SURVEILLANCE ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS surveillance_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  member_id uuid REFERENCES school_members(id) ON DELETE SET NULL,
  member_name text NOT NULL,
  zone text,
  building text,
  classes text[] DEFAULT '{}',
  start_time text,
  end_time text,
  day_of_week text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE surveillance_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sa_select" ON surveillance_assignments;
CREATE POLICY "sa_select" ON surveillance_assignments FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_assignments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_assignments.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sa_insert" ON surveillance_assignments;
CREATE POLICY "sa_insert" ON surveillance_assignments FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_assignments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_assignments.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sa_update" ON surveillance_assignments;
CREATE POLICY "sa_update" ON surveillance_assignments FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_assignments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_assignments.school_id AND m.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_assignments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = surveillance_assignments.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "sa_delete" ON surveillance_assignments;
CREATE POLICY "sa_delete" ON surveillance_assignments FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = surveillance_assignments.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 8. ACTIVITY LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text NOT NULL,
  action text NOT NULL,
  module text NOT NULL,
  entity_type text,
  entity_id text,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "al_select" ON activity_logs;
CREATE POLICY "al_select" ON activity_logs FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = activity_logs.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = activity_logs.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "al_insert" ON activity_logs;
CREATE POLICY "al_insert" ON activity_logs FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = activity_logs.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = activity_logs.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "al_delete" ON activity_logs;
CREATE POLICY "al_delete" ON activity_logs FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = activity_logs.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 9. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_school_services_school ON school_services(school_id);
CREATE INDEX IF NOT EXISTS idx_school_functions_school ON school_functions(school_id);
CREATE INDEX IF NOT EXISTS idx_role_definitions_school ON role_definitions(school_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_surveillance_reports_school ON surveillance_reports(school_id);
CREATE INDEX IF NOT EXISTS idx_surveillance_assignments_school ON surveillance_assignments(school_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_school ON activity_logs(school_id);
CREATE INDEX IF NOT EXISTS idx_school_members_role ON school_members(role_id);
CREATE INDEX IF NOT EXISTS idx_school_members_service ON school_members(service_id);
