# ASSOUNGA SCOLAIRE

Application de gestion scolaire (école primaire et secondaire + enseignement supérieur), pensée pour fonctionner même sans connexion Internet.

## Fonctionnalités principales

- **Tableau de bord** : vue d'ensemble de l'établissement (élèves, finances, présences)
- **Élèves et inscriptions** : gestion complète des dossiers élèves, avec photos
- **Enseignants, classes et matières** : organisation pédagogique
- **Notes et évaluations** : saisie des notes par période, avec historique
- **Présences** : appel quotidien élèves et enseignants
- **Finances** : paiements, factures, dépenses, rapports financiers
- **Documents** : fiches d'inscription, cartes scolaires, modèles de documents
- **Portail parents** : suivi de la scolarité, messages, rendez-vous
- **Module enseignement supérieur** : programmes, semestres, diplômes, mémoires

## Mode hors ligne

Les modules Élèves, Inscriptions, Enseignants, Classes, Présences, Notes et le Tableau de bord fonctionnent **sans connexion Internet** : les données sont enregistrées dans la mémoire du navigateur, puis envoyées automatiquement au serveur dès que la connexion revient. Les photos d'élèves fonctionnent selon le même principe.

## Installation

```
npm install
npm run dev
```

## Configuration

Les clés de connexion à la base de données sont lues dans les variables d'environnement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

---

Application développée avec React, TypeScript et Vite. Base de données : Supabase.
