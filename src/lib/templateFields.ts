// ============================================================
// Visual field definitions for document templates
// No HTML or {{}} syntax exposed to the user
// ============================================================

export type FieldCategory = {
  key: string
  label: string
  icon: string
}

export type VisualField = {
  key: string
  label: string
  category: string
  description?: string
}

export const FIELD_CATEGORIES: FieldCategory[] = [
  { key: 'etablissement', label: 'Établissement', icon: 'building' },
  { key: 'eleve', label: 'Élève', icon: 'user' },
  { key: 'parent', label: 'Parent / Tuteur', icon: 'users' },
  { key: 'scolarite', label: 'Scolarité', icon: 'graduation' },
  { key: 'notes', label: 'Notes & Résultats', icon: 'award' },
  { key: 'finance', label: 'Finances', icon: 'dollar' },
  { key: 'rh', label: 'Ressources humaines', icon: 'briefcase' },
  { key: 'dates', label: 'Dates', icon: 'calendar' },
  { key: 'signatures', label: 'Signatures & Cachets', icon: 'pen' },
]

export const ALL_VISUAL_FIELDS: VisualField[] = [
  // Établissement
  { key: 'nom_ecole', label: 'Nom de l\'établissement', category: 'etablissement' },
  { key: 'logo_ecole', label: 'Logo de l\'établissement', category: 'etablissement' },
  { key: 'adresse_ecole', label: 'Adresse de l\'établissement', category: 'etablissement' },
  { key: 'telephone_ecole', label: 'Téléphone de l\'établissement', category: 'etablissement' },
  { key: 'email_ecole', label: 'Email de l\'établissement', category: 'etablissement' },
  { key: 'site_ecole', label: 'Site web', category: 'etablissement' },
  { key: 'devise_ecole', label: 'Devise / Slogan', category: 'etablissement' },
  { key: 'nom_directeur', label: 'Nom du directeur', category: 'etablissement' },
  { key: 'cachet_ecole', label: 'Cachet de l\'établissement', category: 'etablissement' },

  // Élève
  { key: 'matricule', label: 'Matricule de l\'élève', category: 'eleve' },
  { key: 'nom_eleve', label: 'Nom de l\'élève', category: 'eleve' },
  { key: 'prenom_eleve', label: 'Prénom de l\'élève', category: 'eleve' },
  { key: 'nom_complet', label: 'Nom complet de l\'élève', category: 'eleve' },
  { key: 'date_naissance', label: 'Date de naissance', category: 'eleve' },
  { key: 'lieu_naissance', label: 'Lieu de naissance', category: 'eleve' },
  { key: 'sexe', label: 'Sexe', category: 'eleve' },
  { key: 'photo_eleve', label: 'Photo de l\'élève', category: 'eleve' },
  { key: 'nationalite', label: 'Nationalité', category: 'eleve' },
  { key: 'adresse', label: 'Adresse de l\'élève', category: 'eleve' },

  // Parent / Tuteur
  { key: 'nom_parent', label: 'Nom du parent', category: 'parent' },
  { key: 'prenom_parent', label: 'Prénom du parent', category: 'parent' },
  { key: 'nom_complet_parent', label: 'Nom complet du parent', category: 'parent' },
  { key: 'telephone_parent', label: 'Téléphone du parent', category: 'parent' },
  { key: 'email_parent', label: 'Email du parent', category: 'parent' },
  { key: 'adresse_parent', label: 'Adresse du parent', category: 'parent' },
  { key: 'profession_parent', label: 'Profession du parent', category: 'parent' },

  // Scolarité
  { key: 'classe', label: 'Classe', category: 'scolarite' },
  { key: 'niveau', label: 'Niveau scolaire', category: 'scolarite' },
  { key: 'serie', label: 'Série / Filière', category: 'scolarite' },
  { key: 'annee_scolaire', label: 'Année scolaire', category: 'scolarite' },
  { key: 'date_inscription', label: 'Date d\'inscription', category: 'scolarite' },
  { key: 'statut_eleve', label: 'Statut de l\'élève', category: 'scolarite' },
  { key: 'numero_dossier', label: 'Numéro de dossier', category: 'scolarite' },

  // Notes & Résultats
  { key: 'matiere', label: 'Matière', category: 'notes' },
  { key: 'note_devoir', label: 'Note devoir', category: 'notes' },
  { key: 'note_examen', label: 'Note examen / composition', category: 'notes' },
  { key: 'moyenne_matiere', label: 'Moyenne par matière', category: 'notes' },
  { key: 'coefficient', label: 'Coefficient', category: 'notes' },
  { key: 'moyenne_ponderee', label: 'Moyenne pondérée', category: 'notes' },
  { key: 'moyenne_generale', label: 'Moyenne générale', category: 'notes' },
  { key: 'rang', label: 'Rang / Classement', category: 'notes' },
  { key: 'appreciation', label: 'Appréciation', category: 'notes' },
  { key: 'total_points', label: 'Total des points', category: 'notes' },
  { key: 'total_coefficients', label: 'Total des coefficients', category: 'notes' },
  { key: 'tableau_notes', label: 'Tableau complet des notes', category: 'notes', description: 'Génère automatiquement toutes les lignes de matières' },

  // Finances
  { key: 'numero_recu', label: 'Numéro de reçu', category: 'finance' },
  { key: 'numero_facture', label: 'Numéro de facture', category: 'finance' },
  { key: 'date_paiement', label: 'Date de paiement', category: 'finance' },
  { key: 'montant', label: 'Montant', category: 'finance' },
  { key: 'montant_paye', label: 'Montant payé', category: 'finance' },
  { key: 'montant_restant', label: 'Reste à payer / Solde', category: 'finance' },
  { key: 'mode_paiement', label: 'Mode de paiement', category: 'finance' },
  { key: 'motif_paiement', label: 'Motif du paiement', category: 'finance' },
  { key: 'total_frais', label: 'Total des frais', category: 'finance' },
  { key: 'date_echeance', label: 'Date d\'échéance', category: 'finance' },

  // Ressources humaines
  { key: 'nom_enseignant', label: 'Nom de l\'enseignant', category: 'rh' },
  { key: 'matricule_enseignant', label: 'Matricule enseignant', category: 'rh' },
  { key: 'fonction_enseignant', label: 'Fonction', category: 'rh' },
  { key: 'matiere_enseignant', label: 'Matière enseignée', category: 'rh' },
  { key: 'salaire_base', label: 'Salaire de base', category: 'rh' },
  { key: 'heures_travaillees', label: 'Heures travaillées', category: 'rh' },
  { key: 'prime', label: 'Prime', category: 'rh' },
  { key: 'retenue', label: 'Retenue', category: 'rh' },
  { key: 'net_a_payer', label: 'Net à payer', category: 'rh' },
  { key: 'periode_paie', label: 'Période de paie', category: 'rh' },

  // Dates
  { key: 'date_du_jour', label: 'Date du jour', category: 'dates' },
  { key: 'date_generation', label: 'Date et heure de génération', category: 'dates' },
  { key: 'date_debut', label: 'Date de début (année scolaire)', category: 'dates' },
  { key: 'date_fin', label: 'Date de fin (année scolaire)', category: 'dates' },

  // Signatures & Cachets
  { key: 'signature_directeur', label: 'Signature du directeur', category: 'signatures' },
  { key: 'signature_directeur_etudes', label: 'Signature du directeur des études', category: 'signatures' },
  { key: 'signature_enseignant', label: 'Signature de l\'enseignant', category: 'signatures' },
  { key: 'signature_parent', label: 'Signature du parent', category: 'signatures' },
  { key: 'cachet_etablissement', label: 'Cachet de l\'établissement', category: 'signatures' },
]

// ============================================================
// Auto-detection: map document labels to ASSOUNGA fields
// ============================================================
const DETECTION_MAP: { patterns: string[]; fieldKey: string }[] = [
  { patterns: ['nom', 'noms', 'surname'], fieldKey: 'nom_eleve', exact: true } as any,
  { patterns: ['prénom', 'prenom', 'first name', 'firstname'], fieldKey: 'prenom_eleve' } as any,
  { patterns: ['nom complet', 'nom et prénom', 'nom et prenom', 'élève', 'eleve', 'name'], fieldKey: 'nom_complet' } as any,
  { patterns: ['matricule', 'numéro matricule', 'numero matricule', 'n° matricule', 'matr'], fieldKey: 'matricule' } as any,
  { patterns: ['date de naissance', 'date naissance', 'naissance', 'born', 'dob'], fieldKey: 'date_naissance' } as any,
  { patterns: ['lieu de naissance', 'lieu naissance', 'birth place', 'birthplace'], fieldKey: 'lieu_naissance' } as any,
  { patterns: ['sexe', 'gender', 'genre'], fieldKey: 'sexe' } as any,
  { patterns: ['classe', 'class'], fieldKey: 'classe' } as any,
  { patterns: ['niveau', 'level'], fieldKey: 'niveau' } as any,
  { patterns: ['série', 'serie', 'filière', 'filiere', 'section'], fieldKey: 'serie' } as any,
  { patterns: ['année scolaire', 'annee scolaire', 'school year', 'année'], fieldKey: 'annee_scolaire' } as any,
  { patterns: ['date d\'inscription', 'date inscription', 'date insc', 'inscription'], fieldKey: 'date_inscription' } as any,
  { patterns: ['statut', 'status'], fieldKey: 'statut_eleve' } as any,
  { patterns: ['numéro dossier', 'numero dossier', 'n° dossier', 'dossier'], fieldKey: 'numero_dossier' } as any,
  { patterns: ['photo', 'photographie'], fieldKey: 'photo_eleve' } as any,
  { patterns: ['nationalité', 'nationalite', 'nationality'], fieldKey: 'nationalite' } as any,
  { patterns: ['adresse', 'address'], fieldKey: 'adresse' } as any,
  // Parent
  { patterns: ['nom parent', 'nom du parent', 'nom du père', 'nom du pere', 'père', 'pere', 'tuteur', 'tutor'], fieldKey: 'nom_parent' } as any,
  { patterns: ['prénom parent', 'prenom parent', 'prénom du parent'], fieldKey: 'prenom_parent' } as any,
  { patterns: ['téléphone parent', 'telephone parent', 'tél parent', 'tel parent', 'téléphone du parent', 'contact parent', 'phone parent'], fieldKey: 'telephone_parent' } as any,
  { patterns: ['email parent', 'email du parent', 'mail parent'], fieldKey: 'email_parent' } as any,
  { patterns: ['adresse parent', 'adresse du parent'], fieldKey: 'adresse_parent' } as any,
  { patterns: ['profession', 'métier', 'metier', 'occupation'], fieldKey: 'profession_parent' } as any,
  // Établissement
  { patterns: ['nom école', 'nom ecole', 'établissement', 'etablissement', 'school name'], fieldKey: 'nom_ecole' } as any,
  { patterns: ['logo', 'emblème', 'embleme'], fieldKey: 'logo_ecole' } as any,
  { patterns: ['adresse école', 'adresse ecole', 'adresse établissement', 'school address'], fieldKey: 'adresse_ecole' } as any,
  { patterns: ['téléphone école', 'telephone ecole', 'tél école', 'tel ecole', 'phone school'], fieldKey: 'telephone_ecole' } as any,
  { patterns: ['email école', 'email ecole', 'mail école'], fieldKey: 'email_ecole' } as any,
  { patterns: ['site web', 'website', 'site'], fieldKey: 'site_ecole' } as any,
  { patterns: ['devise', 'slogan', 'motto'], fieldKey: 'devise_ecole' } as any,
  { patterns: ['directeur', 'director', 'principal', 'proviseur'], fieldKey: 'nom_directeur' } as any,
  { patterns: ['cachet', 'stamp', 'sceau'], fieldKey: 'cachet_ecole' } as any,
  // Finance
  { patterns: ['numéro reçu', 'numero recu', 'n° reçu', 'no recu', 'reçu n°', 'recu no', 'reçu', 'recu'], fieldKey: 'numero_recu' } as any,
  { patterns: ['numéro facture', 'numero facture', 'n° facture', 'facture n°', 'facture'], fieldKey: 'numero_facture' } as any,
  { patterns: ['date paiement', 'date de paiement', 'payment date'], fieldKey: 'date_paiement' } as any,
  { patterns: ['montant', 'amount', 'somme'], fieldKey: 'montant' } as any,
  { patterns: ['montant payé', 'montant paye', 'amount paid', 'payé', 'paye'], fieldKey: 'montant_paye' } as any,
  { patterns: ['reste à payer', 'reste a payer', 'solde', 'balance', 'restant', 'reste'], fieldKey: 'montant_restant' } as any,
  { patterns: ['mode paiement', 'mode de paiement', 'payment method', 'moyen de paiement'], fieldKey: 'mode_paiement' } as any,
  { patterns: ['motif', 'raison', 'reason'], fieldKey: 'motif_paiement' } as any,
  { patterns: ['total frais', 'frais total', 'frais de scolarité', 'frais de scolarite', 'total fees'], fieldKey: 'total_frais' } as any,
  { patterns: ['échéance', 'echeance', 'due date', 'date limite'], fieldKey: 'date_echeance' } as any,
  // Notes
  { patterns: ['matière', 'matiere', 'subject'], fieldKey: 'matiere' } as any,
  { patterns: ['devoir', 'note devoir', 'dev'], fieldKey: 'note_devoir' } as any,
  { patterns: ['examen', 'composition', 'comp', 'note examen'], fieldKey: 'note_examen' } as any,
  { patterns: ['moyenne matière', 'moyenne matiere', 'moyenne mat', 'subject average'], fieldKey: 'moyenne_matiere' } as any,
  { patterns: ['coefficient', 'coef', 'coefficient mat'], fieldKey: 'coefficient' } as any,
  { patterns: ['moyenne pondérée', 'moyenne ponderee', 'weighted'], fieldKey: 'moyenne_ponderee' } as any,
  { patterns: ['moyenne générale', 'moyenne generale', 'moyenne gen', 'general average', 'moyenne'], fieldKey: 'moyenne_generale' } as any,
  { patterns: ['rang', 'classement', 'rank', 'position'], fieldKey: 'rang' } as any,
  { patterns: ['appréciation', 'appreciation', 'remarque', 'comment'], fieldKey: 'appreciation' } as any,
  { patterns: ['total points', 'somme points', 'points total'], fieldKey: 'total_points' } as any,
  { patterns: ['total coefficient', 'total coef', 'somme coef'], fieldKey: 'total_coefficients' } as any,
  // Dates
  { patterns: ['date du jour', 'date', 'fait à', 'fait le', 'today'], fieldKey: 'date_du_jour' } as any,
  // Signatures
  { patterns: ['signature directeur', 'signat. directeur', 'le directeur'], fieldKey: 'signature_directeur' } as any,
  { patterns: ['signature enseignant', 'le professeur', 'le prof', 'signature prof'], fieldKey: 'signature_enseignant' } as any,
  { patterns: ['signature parent', 'le parent', 'signature tuteur'], fieldKey: 'signature_parent' } as any,
  { patterns: ['cachet établissement', 'cachet ecole', 'cachet'], fieldKey: 'cachet_etablissement' } as any,
  // RH
  { patterns: ['nom enseignant', 'nom du prof', 'professeur', 'teacher name'], fieldKey: 'nom_enseignant' } as any,
  { patterns: ['matricule enseignant', 'matr enseignant'], fieldKey: 'matricule_enseignant' } as any,
  { patterns: ['fonction', 'function'], fieldKey: 'fonction_enseignant' } as any,
  { patterns: ['salaire base', 'salaire de base', 'base salary'], fieldKey: 'salaire_base' } as any,
  { patterns: ['heures travaillées', 'heures effectuees', 'hours'], fieldKey: 'heures_travaillees' } as any,
  { patterns: ['prime', 'bonus'], fieldKey: 'prime' } as any,
  { patterns: ['retenue', 'deduction'], fieldKey: 'retenue' } as any,
  { patterns: ['net à payer', 'net a payer', 'net pay'], fieldKey: 'net_a_payer' } as any,
  { patterns: ['période paie', 'periode paie', 'pay period', 'mois paie'], fieldKey: 'periode_paie' } as any,
]

export function detectField(label: string): string | null {
  const normalized = label.toLowerCase().trim()
  if (!normalized) return null

  // Try exact match first
  for (const rule of DETECTION_MAP) {
    if (rule.patterns.some(p => normalized === p.toLowerCase())) {
      return rule.fieldKey
    }
  }
  // Then partial match
  for (const rule of DETECTION_MAP) {
    if (rule.patterns.some(p => normalized.includes(p.toLowerCase()))) {
      return rule.fieldKey
    }
  }
  return null
}

export function detectFieldsFromText(lines: string[]): { label: string; fieldKey: string | null }[] {
  return lines.map(line => {
    const cleaned = line.replace(/[:._\-]+$/, '').replace(/^\d+[.)]\s*/, '').trim()
    return { label: cleaned, fieldKey: detectField(cleaned) }
  })
}

export function detectFieldsFromExcelHeaders(headers: string[]): { header: string; fieldKey: string | null; column: string }[] {
  return headers.map((h, i) => ({
    header: h,
    fieldKey: detectField(h),
    column: columnLetter(i),
  }))
}

export function columnLetter(index: number): string {
  let result = ''
  let n = index
  while (n >= 0) {
    result = String.fromCharCode(65 + (n % 26)) + result
    n = Math.floor(n / 26) - 1
  }
  return result
}

export function getFieldLabel(key: string): string {
  return ALL_VISUAL_FIELDS.find(f => f.key === key)?.label ?? key
}

export function getCategoryLabel(key: string): string {
  return FIELD_CATEGORIES.find(c => c.key === key)?.label ?? key
}

// ============================================================
// Document categories for the UI
// ============================================================
export const DOC_CATEGORIES_UI = [
  { key: 'scolarite', label: 'Fiches scolaires' },
  { key: 'bulletins', label: 'Bulletins' },
  { key: 'finance', label: 'Finance' },
  { key: 'administration', label: 'Administration' },
  { key: 'rh', label: 'Ressources humaines' },
  { key: 'certificats', label: 'Certificats' },
  { key: 'cartes', label: 'Cartes scolaires' },
  { key: 'autres', label: 'Autres' },
]

export const DOC_TYPES_UI = [
  { key: 'enrollment', label: 'Fiche d\'inscription' },
  { key: 're_enrollment', label: 'Fiche de réinscription' },
  { key: 'info_form', label: 'Fiche de renseignement' },
  { key: 'bulletin', label: 'Bulletin scolaire' },
  { key: 'transcript', label: 'Relevé de notes' },
  { key: 'cert_scolarite', label: 'Certificat de scolarité' },
  { key: 'att_frequentation', label: 'Attestation de fréquentation' },
  { key: 'att_reussite', label: 'Attestation de réussite' },
  { key: 'cert_transfert', label: 'Certificat de transfert' },
  { key: 'cert_radiation', label: 'Certificat de radiation' },
  { key: 'recu', label: 'Reçu de paiement' },
  { key: 'facture', label: 'Facture' },
  { key: 'quittance', label: 'Quittance' },
  { key: 'contrat', label: 'Contrat enseignant' },
  { key: 'bulletin_paie', label: 'Bulletin de paie' },
  { key: 'att_travail', label: 'Attestation de travail' },
  { key: 'carte_scolaire', label: 'Carte scolaire' },
  { key: 'convocation', label: 'Convocation' },
  { key: 'liste_eleves', label: 'Liste des élèves' },
  { key: 'etat_paiements', label: 'État des paiements' },
  { key: 'etat_notes', label: 'État des notes' },
  { key: 'etat_presences', label: 'État des présences' },
  { key: 'autre', label: 'Autre document' },
]

export const FILE_TYPE_ICONS: Record<string, string> = {
  docx: '📄',
  xlsx: '📊',
  pdf: '📕',
  html: '📝',
}

export const FILE_TYPE_LABELS: Record<string, string> = {
  docx: 'Word',
  xlsx: 'Excel',
  pdf: 'PDF',
  html: 'HTML',
}
