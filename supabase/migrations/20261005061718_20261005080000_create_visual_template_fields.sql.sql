/*
# Module Modèles de Documents — Refonte visuelle

## Objectif
Permettre l'import de modèles Word/Excel/PDF par les établissements, avec
association visuelle des champs (sans HTML), détection automatique, et
génération conservant le design original.

## Nouvelles tables
1. template_fields — Associations de champs entre le document importé et les données ASSOUNGA
2. template_activity_log — Journal d'activité des modèles (création, modification, import, etc.)

## Colonnes ajoutées à document_templates
- source_file_url — URL du fichier importé dans Supabase Storage
- source_file_name — Nom du fichier original
- source_file_type — Type: docx, xlsx, pdf, html
- parsed_content — Contenu parsé (HTML pour docx, JSON pour xlsx)
- sheet_name — Feuille Excel sélectionnée (si applicable)
- generation_mode — single (un élève) ou collective (liste/tableau)
- pages_count — Nombre de pages détectées

## Sécurité (RLS)
- Toutes les tables isolées par school_id + auth.uid()
- Seul le propriétaire peut créer/modifier/supprimer
- Les membres peuvent consulter et utiliser
*/

-- ============================================================
-- 1. AJOUTER COLONNES À document_templates
-- ============================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'source_file_url') THEN
    ALTER TABLE document_templates ADD COLUMN source_file_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'source_file_name') THEN
    ALTER TABLE document_templates ADD COLUMN source_file_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'source_file_type') THEN
    ALTER TABLE document_templates ADD COLUMN source_file_type text DEFAULT 'html';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'parsed_content') THEN
    ALTER TABLE document_templates ADD COLUMN parsed_content text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'sheet_name') THEN
    ALTER TABLE document_templates ADD COLUMN sheet_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'generation_mode') THEN
    ALTER TABLE document_templates ADD COLUMN generation_mode text DEFAULT 'single';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'document_templates' AND column_name = 'pages_count') THEN
    ALTER TABLE document_templates ADD COLUMN pages_count int DEFAULT 1;
  END IF;
END $$;

-- ============================================================
-- 2. TEMPLATE FIELDS — Associations de champs
-- ============================================================
CREATE TABLE IF NOT EXISTS template_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  field_label text NOT NULL,
  field_key text NOT NULL,
  data_source text NOT NULL,
  source_label text,
  position text,
  page_number int DEFAULT 1,
  is_table_column boolean DEFAULT false,
  column_letter text,
  is_required boolean DEFAULT false,
  is_custom boolean DEFAULT false,
  custom_type text,
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE template_fields ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tf_select" ON template_fields;
CREATE POLICY "tf_select" ON template_fields FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_fields.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = template_fields.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "tf_insert" ON template_fields;
CREATE POLICY "tf_insert" ON template_fields FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_fields.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "tf_update" ON template_fields;
CREATE POLICY "tf_update" ON template_fields FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_fields.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_fields.school_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "tf_delete" ON template_fields;
CREATE POLICY "tf_delete" ON template_fields FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_fields.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 3. TEMPLATE ACTIVITY LOG — Journal d'activité
-- ============================================================
CREATE TABLE IF NOT EXISTS template_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  template_id uuid REFERENCES document_templates(id) ON DELETE SET NULL,
  template_name text,
  action text NOT NULL,
  description text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE template_activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tal_select" ON template_activity_log;
CREATE POLICY "tal_select" ON template_activity_log FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_activity_log.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = template_activity_log.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "tal_insert" ON template_activity_log;
CREATE POLICY "tal_insert" ON template_activity_log FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = template_activity_log.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = template_activity_log.school_id AND m.user_id = auth.uid())
);

-- ============================================================
-- 4. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_template_fields_template ON template_fields(template_id);
CREATE INDEX IF NOT EXISTS idx_template_activity_log_school ON template_activity_log(school_id);
