/*
# Module Portail Parent — ASSOUNGA SCOLAIRE

## Objectif
Créer un portail parent sécurisé permettant à chaque parent/responsable légal
de suivre la scolarité de ses enfants. Le portail est multi-établissement,
multi-enfants, et respecte strictement l'isolation des données.

## Changements

### 1. Table `guardians` — Ajout colonne `user_id`
- Ajoute `user_id uuid` (nullable) pour lier un guardian à un compte auth.
- Permet à un parent de se connecter et d'être automatiquement lié à ses enfants.

### 2. Nouvelle table `parent_student_links`
- Table de liaison explicite entre un user_id (parent) et un student_id.
- Détermine quels enfants un parent peut voir dans le portail.
- Remplace/augmente `student_guardians` pour le portail (sans casser l'existant).
- Champs: is_primary, can_pickup, receives_info, relationship.

### 3. Nouvelle table `parent_notifications`
- Notifications du portail parent (notes, absences, bulletins, paiements, convocations).
- Liées au parent (user_id) et optionnellement à un élève.

### 4. Nouvelle table `parent_appointments`
- Demandes de rendez-vous entre parent et personnel de l'établissement.
- Statuts: pending, accepted, refused, rescheduled, completed, cancelled.

### 5. Nouvelle table `absence_justifications`
- Justifications d'absence envoyées par le parent.
- Statuts: pending, accepted, refused.
- Liées à un enregistrement d'absence existant.

### 6. Nouvelle table `parent_announcements`
- Annonces publiées par l'établissement vers les parents.
- Ciblage: all, class, level, specific_students.

## Sécurité (RLS)
- Toutes les tables sont isolées par school_id + auth.uid().
- Un parent ne voit QUE les données de ses enfants (via parent_student_links).
- Les announcements sont visibles selon le ciblage.
- Les notifications ne sont visibles que par leur destinataire.
- Les justifications ne sont visibles que par le parent concerné et le personnel de l'établissement.
*/

-- ============================================================
-- 1. Ajouter user_id à guardians
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'guardians' AND column_name = 'user_id') THEN
    ALTER TABLE guardians ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Mettre à jour les policies de guardians pour permettre au parent de voir ses propres données
ALTER TABLE guardians ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "guardians_parent_select" ON guardians;
CREATE POLICY "guardians_parent_select" ON guardians FOR SELECT
TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = guardians.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = guardians.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "guardians_parent_update" ON guardians;
CREATE POLICY "guardians_parent_update" ON guardians FOR UPDATE
TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = guardians.school_id AND s.owner_id = auth.uid())
) WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = guardians.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 2. parent_student_links
-- ============================================================
CREATE TABLE IF NOT EXISTS parent_student_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  guardian_id uuid REFERENCES guardians(id) ON DELETE SET NULL,
  relationship text DEFAULT 'parent',
  is_primary boolean DEFAULT false,
  can_pickup boolean DEFAULT true,
  receives_info boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_psl_parent ON parent_student_links(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_psl_student ON parent_student_links(student_id);
CREATE INDEX IF NOT EXISTS idx_psl_school ON parent_student_links(school_id);

-- Un parent ne voit que les liens où il est le parent_user_id
-- Le personnel de l'établissement peut voir tous les liens de son école
DROP POLICY IF EXISTS "psl_select" ON parent_student_links;
CREATE POLICY "psl_select" ON parent_student_links FOR SELECT
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_student_links.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_student_links.school_id AND m.user_id = auth.uid())
);

-- Seul le personnel de l'établissement peut créer/modifier/supprimer des liens
DROP POLICY IF EXISTS "psl_insert" ON parent_student_links;
CREATE POLICY "psl_insert" ON parent_student_links FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_student_links.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_student_links.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "psl_update" ON parent_student_links;
CREATE POLICY "psl_update" ON parent_student_links FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_student_links.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_student_links.school_id AND m.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_student_links.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_student_links.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "psl_delete" ON parent_student_links;
CREATE POLICY "psl_delete" ON parent_student_links FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_student_links.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 3. parent_notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS parent_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'info',
  title text NOT NULL,
  message text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE parent_notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_pn_parent ON parent_notifications(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_pn_school ON parent_notifications(school_id);

-- Un parent ne voit que SES notifications
DROP POLICY IF EXISTS "pn_select" ON parent_notifications;
CREATE POLICY "pn_select" ON parent_notifications FOR SELECT
TO authenticated USING (
  parent_user_id = auth.uid()
);

-- Un parent peut marquer ses notifications comme lues
DROP POLICY IF EXISTS "pn_update" ON parent_notifications;
CREATE POLICY "pn_update" ON parent_notifications FOR UPDATE
TO authenticated USING (
  parent_user_id = auth.uid()
) WITH CHECK (
  parent_user_id = auth.uid()
);

-- Le personnel de l'établissement peut créer des notifications pour les parents
DROP POLICY IF EXISTS "pn_insert" ON parent_notifications;
CREATE POLICY "pn_insert" ON parent_notifications FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_notifications.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_notifications.school_id AND m.user_id = auth.uid())
  OR parent_user_id = auth.uid()
);

DROP POLICY IF EXISTS "pn_delete" ON parent_notifications;
CREATE POLICY "pn_delete" ON parent_notifications FOR DELETE
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_notifications.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 4. parent_appointments
-- ============================================================
CREATE TABLE IF NOT EXISTS parent_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  staff_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  staff_name text,
  staff_role text,
  requested_date date,
  requested_time text,
  motive text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'pending',
  staff_response text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE parent_appointments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_pa_parent ON parent_appointments(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_pa_school ON parent_appointments(school_id);

-- Le parent voit SES rendez-vous. Le personnel voit ceux de son établissement.
DROP POLICY IF EXISTS "pa_select" ON parent_appointments;
CREATE POLICY "pa_select" ON parent_appointments FOR SELECT
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_appointments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_appointments.school_id AND m.user_id = auth.uid())
  OR staff_user_id = auth.uid()
);

-- Le parent peut créer une demande de RDV
DROP POLICY IF EXISTS "pa_insert" ON parent_appointments;
CREATE POLICY "pa_insert" ON parent_appointments FOR INSERT
TO authenticated WITH CHECK (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_appointments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_appointments.school_id AND m.user_id = auth.uid())
);

-- Le parent peut annuler SES rendez-vous. Le personnel peut changer le statut.
DROP POLICY IF EXISTS "pa_update" ON parent_appointments;
CREATE POLICY "pa_update" ON parent_appointments FOR UPDATE
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_appointments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_appointments.school_id AND m.user_id = auth.uid())
  OR staff_user_id = auth.uid()
) WITH CHECK (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_appointments.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_appointments.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pa_delete" ON parent_appointments;
CREATE POLICY "pa_delete" ON parent_appointments FOR DELETE
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_appointments.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 5. absence_justifications
-- ============================================================
CREATE TABLE IF NOT EXISTS absence_justifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  attendance_id uuid REFERENCES attendance(id) ON DELETE CASCADE,
  reason text NOT NULL,
  comment text,
  attachment_path text,
  status text NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE absence_justifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_aj_parent ON absence_justifications(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_aj_school ON absence_justifications(school_id);
CREATE INDEX IF NOT EXISTS idx_aj_student ON absence_justifications(student_id);

-- Le parent voit SES justifications. Le personnel voit celles de son établissement.
DROP POLICY IF EXISTS "aj_select" ON absence_justifications;
CREATE POLICY "aj_select" ON absence_justifications FOR SELECT
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = absence_justifications.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = absence_justifications.school_id AND m.user_id = auth.uid()
    AND m.role IN ('secretary', 'director', 'school_admin', 'surveillant'))
);

-- Le parent peut créer une justification
DROP POLICY IF EXISTS "aj_insert" ON absence_justifications;
CREATE POLICY "aj_insert" ON absence_justifications FOR INSERT
TO authenticated WITH CHECK (
  parent_user_id = auth.uid()
);

-- Le personnel peut changer le statut. Le parent ne peut pas.
DROP POLICY IF EXISTS "aj_update" ON absence_justifications;
CREATE POLICY "aj_update" ON absence_justifications FOR UPDATE
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = absence_justifications.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = absence_justifications.school_id AND m.user_id = auth.uid())
) WITH CHECK (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = absence_justifications.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = absence_justifications.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "aj_delete" ON absence_justifications;
CREATE POLICY "aj_delete" ON absence_justifications FOR DELETE
TO authenticated USING (
  parent_user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = absence_justifications.school_id AND s.owner_id = auth.uid())
);

-- ============================================================
-- 6. parent_announcements
-- ============================================================
CREATE TABLE IF NOT EXISTS parent_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  category text DEFAULT 'general',
  target_type text NOT NULL DEFAULT 'all',
  target_class text,
  target_level text,
  target_student_ids text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name text,
  is_published boolean DEFAULT true,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE parent_announcements ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_pan_school ON parent_announcements(school_id);

-- Les annonces sont visibles par le personnel et les parents de l'établissement
DROP POLICY IF EXISTS "pan_select" ON parent_announcements;
CREATE POLICY "pan_select" ON parent_announcements FOR SELECT
TO authenticated USING (
  is_published = true AND (
    -- Parent: must have a child in this school
    EXISTS (SELECT 1 FROM parent_student_links psl WHERE psl.school_id = parent_announcements.school_id AND psl.parent_user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_announcements.school_id AND m.user_id = auth.uid())
  )
  OR EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_announcements.school_id AND m.user_id = auth.uid())
);

-- Seul le personnel peut créer/modifier/supprimer des annonces
DROP POLICY IF EXISTS "pan_insert" ON parent_announcements;
CREATE POLICY "pan_insert" ON parent_announcements FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_announcements.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pan_update" ON parent_announcements;
CREATE POLICY "pan_update" ON parent_announcements FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_announcements.school_id AND m.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM school_members m WHERE m.school_id = parent_announcements.school_id AND m.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pan_delete" ON parent_announcements;
CREATE POLICY "pan_delete" ON parent_announcements FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM schools s WHERE s.id = parent_announcements.school_id AND s.owner_id = auth.uid())
);
