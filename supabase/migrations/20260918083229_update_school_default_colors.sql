/*
# Mise à jour des couleurs par défaut des établissements

1. Modifications
- La couleur principale par défaut des nouveaux établissements passe du bleu générique au bleu marine de la marque ASSOUNGA (#1d3263).
- La couleur secondaire par défaut passe de l'or au rouge de la marque ASSOUNGA (#e23b3b).

2. Sécurité
- Aucune modification de politique RLS.
- Aucune donnée utilisateur n'est perdue : seules les valeurs par défaut des futures insertions changent.
*/

ALTER TABLE public.schools
  ALTER COLUMN primary_color SET DEFAULT '#1d3263',
  ALTER COLUMN secondary_color SET DEFAULT '#e23b3b';
