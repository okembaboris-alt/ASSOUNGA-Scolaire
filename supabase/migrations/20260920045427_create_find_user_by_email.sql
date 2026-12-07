/*
# Fonction de recherche d'utilisateur par e-mail

1. Objectif
- Permettre à un propriétaire d'établissement de trouver l'identifiant d'un utilisateur par son e-mail, pour l'inviter comme membre.
- La table auth.users n'est pas accessible via le client anon/authenticated, d'où cette fonction SECURITY DEFINER.

2. Nouvelle fonction
- `find_user_by_email(email text)` : retourne l'identifiant UUID de l'utilisateur auth.users correspondant, ou null.
- SECURITY DEFINER : s'exécute avec les privilèges du propriétaire (postgres).
- Retourne uniquement l'ID, jamais l'e-mail ou d'autres données sensibles.

3. Sécurité
- La fonction est accessible aux utilisateurs authentifiés.
- Elle ne retourne que l'identifiant UUID, pas d'autres informations.
*/

CREATE OR REPLACE FUNCTION public.find_user_by_email(email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_id uuid;
BEGIN
  SELECT id INTO user_id FROM auth.users WHERE email = find_user_by_email.email LIMIT 1;
  RETURN user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_user_by_email(text) TO authenticated;