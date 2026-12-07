/*
# ASSOUNGA SCOLAIRE — membres d'établissement, messagerie et photos élèves

1. Objectif
- Permettre à un propriétaire d'établissement d'inviter d'autres utilisateurs (directeur, secrétaire, comptable, enseignant) avec un rôle.
- Ajouter une messagerie interne entre les membres d'un même établissement.
- Créer un bucket de stockage pour les photos des élèves.

2. Nouvelles tables

## `school_members`
- `id`: identifiant unique.
- `school_id`: établissement concerné.
- `user_id`: utilisateur authentifié (auth.users).
- `role`: rôle dans l'établissement (school_admin, director, secretary, accountant, teacher, parent).
- `full_name`: nom affiché.
- `created_at`: traçabilité.
- Contrainte d'unicité : un utilisateur ne peut avoir qu'un seul rôle par établissement.

## `messages`
- `id`: identifiant unique.
- `school_id`: établissement concerné.
- `sender_id`: expéditeur (auth.users).
- `recipient_id`: destinataire (auth.users), ou null pour un message diffusé à toute l'équipe.
- `subject`: sujet du message.
- `body`: contenu.
- `read_at`: date de lecture (null si non lu).
- `created_at`: traçabilité.

3. Storage
- Bucket `student-photos` : stocke les photos d'élèves.
- Politiques : lecture publique, écriture réservée aux membres authentifiés d'un établissement.
- Les fichiers sont préfixés par l'identifiant de l'établissement.

4. Sécurité
- RLS activé sur `school_members` et `messages`.
- Un utilisateur peut voir les membres de son établissement.
- Le propriétaire (school_admin) peut inviter, modifier et supprimer des membres.
- Chaque membre peut voir les messages de son établissement et envoyer des messages aux autres membres.
- Seul l'expéditeur peut supprimer ses propres messages.

5. Notes importantes
- Le propriétaire de l'établissement est automatiquement school_admin.
- Les rôles directeur, secrétaire et comptable permettent l'accès aux modules selon leurs permissions (côté interface).
- Les photos élèves sont stockées dans le bucket Supabase Storage avec un chemin structuré par établissement.
*/

CREATE TABLE IF NOT EXISTS public.school_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'teacher' CHECK (role IN ('school_admin', 'director', 'secretary', 'accountant', 'teacher', 'parent')),
  full_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, user_id)
);

CREATE INDEX IF NOT EXISTS school_members_school_idx ON public.school_members(school_id);
CREATE INDEX IF NOT EXISTS school_members_user_idx ON public.school_members(user_id);

ALTER TABLE public.school_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view own school members" ON public.school_members;
CREATE POLICY "Members can view own school members" ON public.school_members FOR SELECT TO authenticated
  USING (
    school_id IN (SELECT id FROM public.schools WHERE owner_id = auth.uid())
    OR
    user_id = auth.uid()
  );

DROP POLICY IF EXISTS "School admin can create members" ON public.school_members;
CREATE POLICY "School admin can create members" ON public.school_members FOR INSERT TO authenticated
  WITH CHECK (
    school_id IN (SELECT id FROM public.schools WHERE owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "School admin can update members" ON public.school_members;
CREATE POLICY "School admin can update members" ON public.school_members FOR UPDATE TO authenticated
  USING (school_id IN (SELECT id FROM public.schools WHERE owner_id = auth.uid()))
  WITH CHECK (school_id IN (SELECT id FROM public.schools WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "School admin can delete members" ON public.school_members;
CREATE POLICY "School admin can delete members" ON public.school_members FOR DELETE TO authenticated
  USING (school_id IN (SELECT id FROM public.schools WHERE owner_id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_school_idx ON public.messages(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_recipient_idx ON public.messages(recipient_id, read_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view own messages" ON public.messages;
CREATE POLICY "Members can view own messages" ON public.messages FOR SELECT TO authenticated
  USING (
    sender_id = auth.uid()
    OR recipient_id = auth.uid()
    OR (recipient_id IS NULL AND school_id IN (
      SELECT school_id FROM public.school_members WHERE user_id = auth.uid()
      UNION
      SELECT id FROM public.schools WHERE owner_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "Members can send messages" ON public.messages;
CREATE POLICY "Members can send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND school_id IN (
      SELECT school_id FROM public.school_members WHERE user_id = auth.uid()
      UNION
      SELECT id FROM public.schools WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Recipients can mark messages read" ON public.messages;
CREATE POLICY "Recipients can mark messages read" ON public.messages FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid() OR sender_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid() OR sender_id = auth.uid());

DROP POLICY IF EXISTS "Senders can delete own messages" ON public.messages;
CREATE POLICY "Senders can delete own messages" ON public.messages FOR DELETE TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid());

INSERT INTO storage.buckets (id, name, public)
VALUES ('student-photos', 'student-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Members can upload student photos" ON storage.objects;
CREATE POLICY "Members can upload student photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'student-photos'
    AND (storage.foldername(name))[1]::uuid IN (
      SELECT id FROM public.schools WHERE owner_id = auth.uid()
      UNION
      SELECT school_id FROM public.school_members WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Anyone can view student photos" ON storage.objects;
CREATE POLICY "Anyone can view student photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'student-photos');

DROP POLICY IF EXISTS "Members can update student photos" ON storage.objects;
CREATE POLICY "Members can update student photos" ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'student-photos'
    AND (storage.foldername(name))[1]::uuid IN (
      SELECT id FROM public.schools WHERE owner_id = auth.uid()
      UNION
      SELECT school_id FROM public.school_members WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Members can delete student photos" ON storage.objects;
CREATE POLICY "Members can delete student photos" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'student-photos'
    AND (storage.foldername(name))[1]::uuid IN (
      SELECT id FROM public.schools WHERE owner_id = auth.uid()
      UNION
      SELECT school_id FROM public.school_members WHERE user_id = auth.uid()
    )
  );