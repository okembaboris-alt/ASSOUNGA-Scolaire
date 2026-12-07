/*
# Module Modèles de Documents — multi-établissements

## Objectif
Permettre à chaque établissement de créer, importer, personnaliser et utiliser
ses propres modèles de documents officiels (bulletins, fiches d'inscription,
certificats, reçus, factures, etc.) avec champs dynamiques.

## Nouvelles tables

1. document_templates — Modèles de documents par établissement.
   Chaque modèle a un type, une catégorie, un contenu (HTML/texte avec champs {{}}),
   des métadonnées (version, statut, modèle par défaut), orientation, format.

2. document_template_versions — Historique des versions de chaque modèle.
   Permet de restaurer une version antérieure.

3. document_history — Historique des documents générés.
   Enregistre chaque génération avec le modèle utilisé, l'élève, le numéro.

4. document_system_templates — Modèles système ASSOUNGA proposés à tous les
   établissements comme modèles de départ. Non modifiables par les écoles.

5. school_identity — Identité visuelle de l'établissement: logo, cachet,
   signature du directeur, devise, couleurs, police.

## Sécurité (RLS)
- Toutes les tables sont isolées par établissement via school_id + auth.uid().
- Les document_system_templates sont visibles par tous les utilisateurs authentifiés.
- Seul le propriétaire de l'établissement peut créer/modifier/supprimer des modèles.
- Les membres de l'établissement peuvent consulter et utiliser les modèles.
*/

-- ============================================================
-- 1. SCHOOL IDENTITY (cachet, signature, etc.)
-- ============================================================
CREATE TABLE IF NOT EXISTS school_identity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL UNIQUE REFERENCES schools(id) ON DELETE CASCADE,
  motto text,
  website text,
  director_name text,
  director_function text,
  director_signature_path text,
  stamp_path text,
  seal_path text,
  preferred_font text DEFAULT 'Helvetica',
  page_format text DEFAULT 'A4',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE school_identity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "si_select" ON school_identity;
CREATE POLICY "si_select" ON school_identity FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_identity.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = school_identity.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "si_insert" ON school_identity;
CREATE POLICY "si_insert" ON school_identity FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_identity.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "si_update" ON school_identity;
CREATE POLICY "si_update" ON school_identity FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_identity.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_identity.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "si_delete" ON school_identity;
CREATE POLICY "si_delete" ON school_identity FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = school_identity.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 2. DOCUMENT TEMPLATES
-- ============================================================
CREATE TABLE IF NOT EXISTS document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  doc_type text NOT NULL DEFAULT 'other',
  category text NOT NULL DEFAULT 'autres',
  description text,
  content text NOT NULL DEFAULT '',
  template_format text NOT NULL DEFAULT 'html',
  orientation text NOT NULL DEFAULT 'portrait',
  page_format text NOT NULL DEFAULT 'A4',
  is_active boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  version int NOT NULL DEFAULT 1,
  academic_year text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dt_select" ON document_templates;
CREATE POLICY "dt_select" ON document_templates FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_templates.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = document_templates.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "dt_insert" ON document_templates;
CREATE POLICY "dt_insert" ON document_templates FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_templates.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "dt_update" ON document_templates;
CREATE POLICY "dt_update" ON document_templates FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_templates.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_templates.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "dt_delete" ON document_templates;
CREATE POLICY "dt_delete" ON document_templates FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_templates.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 3. DOCUMENT TEMPLATE VERSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS document_template_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  version_number int NOT NULL,
  content text NOT NULL,
  modified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  modified_by_name text,
  change_note text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE document_template_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dtv_select" ON document_template_versions;
CREATE POLICY "dtv_select" ON document_template_versions FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_template_versions.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = document_template_versions.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "dtv_insert" ON document_template_versions;
CREATE POLICY "dtv_insert" ON document_template_versions FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_template_versions.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "dtv_delete" ON document_template_versions;
CREATE POLICY "dtv_delete" ON document_template_versions FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_template_versions.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 4. DOCUMENT HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS document_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  template_id uuid REFERENCES document_templates(id) ON DELETE SET NULL,
  template_name text,
  template_version int,
  doc_type text NOT NULL,
  doc_number text,
  student_id uuid,
  student_name text,
  class_name text,
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  generated_by_name text,
  academic_year text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE document_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dh_select" ON document_history;
CREATE POLICY "dh_select" ON document_history FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_history.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = document_history.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "dh_insert" ON document_history;
CREATE POLICY "dh_insert" ON document_history FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_history.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = document_history.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "dh_delete" ON document_history;
CREATE POLICY "dh_delete" ON document_history FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = document_history.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 5. DOCUMENT SYSTEM TEMPLATES (ASSOUNGA global)
-- ============================================================
CREATE TABLE IF NOT EXISTS document_system_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  doc_type text NOT NULL,
  category text NOT NULL,
  description text,
  content text NOT NULL,
  template_format text NOT NULL DEFAULT 'html',
  orientation text NOT NULL DEFAULT 'portrait',
  page_format text DEFAULT 'A4',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE document_system_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dst_select" ON document_system_templates;
CREATE POLICY "dst_select" ON document_system_templates FOR SELECT
TO authenticated USING (true);

-- ============================================================
-- 6. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_doc_templates_school ON document_templates(school_id);
CREATE INDEX IF NOT EXISTS idx_doc_template_versions_template ON document_template_versions(template_id);
CREATE INDEX IF NOT EXISTS idx_doc_history_school ON document_history(school_id);
CREATE INDEX IF NOT EXISTS idx_school_identity_school ON school_identity(school_id);
