// ============================================================
// Document Fields: dynamic field definitions and resolvers
// ============================================================
import { Student, School, Grade, Attendance, Payment, SchoolClass, Subject, ClassSubject } from './supabase'
import { formatGrade, subjectAverage20, generalAverage20, type GradeRow, type FormulaConfig } from './grades'
import { formatXAF, formatDate } from './format'

const CURRENT_YEAR = '2026-2027'

export type FieldCategory = 'eleve' | 'scolarite' | 'parent' | 'etablissement' | 'direction' | 'notes' | 'presence' | 'finance' | 'dates' | 'avance'

export type FieldDef = {
  key: string
  label: string
  category: FieldCategory
  description?: string
}

export const FIELD_CATEGORIES: { key: FieldCategory; label: string }[] = [
  { key: 'eleve', label: 'Élève' },
  { key: 'scolarite', label: 'Scolarité' },
  { key: 'parent', label: 'Parent / Responsable' },
  { key: 'etablissement', label: 'Établissement' },
  { key: 'direction', label: 'Direction' },
  { key: 'notes', label: 'Notes & Résultats' },
  { key: 'presence', label: 'Présence' },
  { key: 'finance', label: 'Finance' },
  { key: 'dates', label: 'Dates' },
  { key: 'avance', label: 'Champs avancés (tableaux)' },
]

export const ALL_FIELDS: FieldDef[] = [
  // Élève
  { key: 'nom_eleve', label: '{{nom_eleve}}', category: 'eleve', description: 'Nom de l\'élève' },
  { key: 'prenom_eleve', label: '{{prenom_eleve}}', category: 'eleve', description: 'Prénom de l\'élève' },
  { key: 'nom_complet', label: '{{nom_complet}}', category: 'eleve', description: 'Nom complet de l\'élève' },
  { key: 'matricule', label: '{{matricule}}', category: 'eleve', description: 'Matricule / numéro d\'inscription' },
  { key: 'date_naissance', label: '{{date_naissance}}', category: 'eleve', description: 'Date de naissance' },
  { key: 'lieu_naissance', label: '{{lieu_naissance}}', category: 'eleve', description: 'Lieu de naissance' },
  { key: 'sexe', label: '{{sexe}}', category: 'eleve', description: 'Sexe (M/F)' },
  { key: 'nationalite', label: '{{nationalite}}', category: 'eleve', description: 'Nationalité' },
  { key: 'photo_eleve', label: '{{photo_eleve}}', category: 'eleve', description: 'Photo de l\'élève' },
  { key: 'adresse', label: '{{adresse}}', category: 'eleve', description: 'Adresse de l\'élève' },
  { key: 'telephone', label: '{{telephone}}', category: 'eleve', description: 'Téléphone' },
  // Scolarité
  { key: 'classe', label: '{{classe}}', category: 'scolarite', description: 'Classe actuelle' },
  { key: 'niveau', label: '{{niveau}}', category: 'scolarite', description: 'Niveau scolaire' },
  { key: 'section', label: '{{section}}', category: 'scolarite', description: 'Section / série' },
  { key: 'serie', label: '{{serie}}', category: 'scolarite', description: 'Série (lycée)' },
  { key: 'annee_scolaire', label: '{{annee_scolaire}}', category: 'scolarite', description: 'Année scolaire en cours' },
  { key: 'date_inscription', label: '{{date_inscription}}', category: 'scolarite', description: 'Date d\'inscription' },
  { key: 'statut_eleve', label: '{{statut_eleve}}', category: 'scolarite', description: 'Statut (actif, transféré, etc.)' },
  { key: 'numero_dossier', label: '{{numero_dossier}}', category: 'scolarite', description: 'Numéro de dossier' },
  // Parent
  { key: 'nom_parent', label: '{{nom_parent}}', category: 'parent', description: 'Nom du parent' },
  { key: 'prenom_parent', label: '{{prenom_parent}}', category: 'parent', description: 'Prénom du parent' },
  { key: 'nom_complet_parent', label: '{{nom_complet_parent}}', category: 'parent', description: 'Nom complet du parent' },
  { key: 'telephone_parent', label: '{{telephone_parent}}', category: 'parent', description: 'Téléphone du parent' },
  { key: 'email_parent', label: '{{email_parent}}', category: 'parent', description: 'Email du parent' },
  { key: 'adresse_parent', label: '{{adresse_parent}}', category: 'parent', description: 'Adresse du parent' },
  { key: 'profession_parent', label: '{{profession_parent}}', category: 'parent', description: 'Profession du parent' },
  // Établissement
  { key: 'nom_ecole', label: '{{nom_ecole}}', category: 'etablissement', description: 'Nom de l\'établissement' },
  { key: 'logo_ecole', label: '{{logo_ecole}}', category: 'etablissement', description: 'Logo de l\'établissement' },
  { key: 'adresse_ecole', label: '{{adresse_ecole}}', category: 'etablissement', description: 'Adresse de l\'établissement' },
  { key: 'telephone_ecole', label: '{{telephone_ecole}}', category: 'etablissement', description: 'Téléphone' },
  { key: 'email_ecole', label: '{{email_ecole}}', category: 'etablissement', description: 'Email' },
  { key: 'site_ecole', label: '{{site_ecole}}', category: 'etablissement', description: 'Site web' },
  { key: 'devise_ecole', label: '{{devise_ecole}}', category: 'etablissement', description: 'Devise / slogan' },
  { key: 'cachet_ecole', label: '{{cachet_ecole}}', category: 'etablissement', description: 'Cachet officiel' },
  // Direction
  { key: 'nom_directeur', label: '{{nom_directeur}}', category: 'direction', description: 'Nom du directeur' },
  { key: 'prenom_directeur', label: '{{prenom_directeur}}', category: 'direction', description: 'Prénom du directeur' },
  { key: 'nom_complet_directeur', label: '{{nom_complet_directeur}}', category: 'direction', description: 'Nom complet du directeur' },
  { key: 'fonction_directeur', label: '{{fonction_directeur}}', category: 'direction', description: 'Fonction du directeur' },
  { key: 'signature_directeur', label: '{{signature_directeur}}', category: 'direction', description: 'Signature du directeur' },
  // Notes
  { key: 'moyenne_generale', label: '{{moyenne_generale}}', category: 'notes', description: 'Moyenne générale /20' },
  { key: 'rang', label: '{{rang}}', category: 'notes', description: 'Rang dans la classe' },
  { key: 'moyenne_classe', label: '{{moyenne_classe}}', category: 'notes', description: 'Moyenne de la classe' },
  { key: 'appreciation', label: '{{appreciation}}', category: 'notes', description: 'Appréciation générale' },
  { key: 'total_points', label: '{{total_points}}', category: 'notes', description: 'Total des points' },
  { key: 'total_coefficients', label: '{{total_coefficients}}', category: 'notes', description: 'Total des coefficients' },
  // Présence
  { key: 'nombre_absences', label: '{{nombre_absences}}', category: 'presence', description: 'Nombre total d\'absences' },
  { key: 'nombre_absences_justifiees', label: '{{nombre_absences_justifiees}}', category: 'presence', description: 'Absences justifiées' },
  { key: 'nombre_absences_non_justifiees', label: '{{nombre_absences_non_justifiees}}', category: 'presence', description: 'Absences non justifiées' },
  { key: 'nombre_retards', label: '{{nombre_retards}}', category: 'presence', description: 'Nombre de retards' },
  // Finance
  { key: 'numero_facture', label: '{{numero_facture}}', category: 'finance', description: 'Numéro de facture' },
  { key: 'numero_recu', label: '{{numero_recu}}', category: 'finance', description: 'Numéro de reçu' },
  { key: 'montant', label: '{{montant}}', category: 'finance', description: 'Montant' },
  { key: 'montant_paye', label: '{{montant_paye}}', category: 'finance', description: 'Montant payé' },
  { key: 'montant_restant', label: '{{montant_restant}}', category: 'finance', description: 'Montant restant à payer' },
  { key: 'mode_paiement', label: '{{mode_paiement}}', category: 'finance', description: 'Mode de paiement' },
  { key: 'date_paiement', label: '{{date_paiement}}', category: 'finance', description: 'Date de paiement' },
  { key: 'date_echeance', label: '{{date_echeance}}', category: 'finance', description: 'Date d\'échéance' },
  // Dates
  { key: 'date_du_jour', label: '{{date_du_jour}}', category: 'dates', description: 'Date du jour' },
  { key: 'date_generation', label: '{{date_generation}}', category: 'dates', description: 'Date et heure de génération' },
  { key: 'date_debut', label: '{{date_debut}}', category: 'dates', description: 'Date de début (année scolaire)' },
  { key: 'date_fin', label: '{{date_fin}}', category: 'dates', description: 'Date de fin (année scolaire)' },
  // Avancés
  { key: 'tableau_notes', label: '{{tableau_notes}}', category: 'avance', description: 'Tableau complet des notes' },
  { key: 'tableau_paiements', label: '{{tableau_paiements}}', category: 'avance', description: 'Tableau des paiements' },
  { key: 'tableau_matieres', label: '{{tableau_matieres}}', category: 'avance', description: 'Tableau des matières' },
  { key: 'tableau_absences', label: '{{tableau_absences}}', category: 'avance', description: 'Tableau des absences' },
  { key: 'tableau_frais', label: '{{tableau_frais}}', category: 'avance', description: 'Tableau des frais' },
]

// All valid field keys for validation
export const VALID_FIELD_KEYS = new Set(ALL_FIELDS.map(f => f.key))

// Extract fields from content
export function extractFields(content: string): string[] {
  const regex = /\{\{(\w+)\}\}/g
  const found: string[] = []
  let match
  while ((match = regex.exec(content)) !== null) {
    if (!found.includes(match[1])) found.push(match[1])
  }
  return found
}

// Validate fields in content
export function validateFields(content: string): { valid: string[]; invalid: string[] } {
  const found = extractFields(content)
  const valid: string[] = []
  const invalid: string[] = []
  for (const f of found) {
    if (VALID_FIELD_KEYS.has(f)) valid.push(f)
    else invalid.push(f)
  }
  return { valid, invalid }
}

// ============================================================
// Data resolver: builds the data context for field replacement
// ============================================================
export type DocumentContext = {
  school: School
  student: Student
  grades?: Grade[]
  attendance?: Attendance[]
  payments?: Payment[]
  classes?: SchoolClass[]
  subjects?: Subject[]
  classSubjects?: ClassSubject[]
  formulaConfig?: FormulaConfig
  period?: string
  payment?: Payment
  directorName?: string
  directorFunction?: string
  identity?: { motto?: string; website?: string; director_signature_path?: string; stamp_path?: string }
}

export function resolveField(field: string, ctx: DocumentContext): string {
  const { school: sc, student: st } = ctx
  const full = `${st.last_name} ${st.first_name}`

  switch (field) {
    // Élève
    case 'nom_eleve': return st.last_name
    case 'prenom_eleve': return st.first_name
    case 'nom_complet': return full
    case 'matricule': return st.registration_number
    case 'date_naissance': return st.birth_date ? formatDate(st.birth_date) : '—'
    case 'lieu_naissance': return '—'
    case 'sexe': return st.gender === 'F' ? 'Fille' : st.gender === 'M' ? 'Garçon' : '—'
    case 'nationalite': return sc.country || '—'
    case 'photo_eleve': return st.photo_url || ''
    case 'adresse': return '—'
    case 'telephone': return '—'
    // Scolarité
    case 'classe': return st.class_name || '—'
    case 'niveau': return st.level_name || '—'
    case 'section': return '—'
    case 'serie': return '—'
    case 'annee_scolaire': return CURRENT_YEAR
    case 'date_inscription': return formatDate(st.created_at)
    case 'statut_eleve': return st.status === 'active' ? 'Actif' : st.status
    case 'numero_dossier': return st.registration_number
    // Parent
    case 'nom_parent': return st.guardian_name || '—'
    case 'prenom_parent': return '—'
    case 'nom_complet_parent': return st.guardian_name || '—'
    case 'telephone_parent': return st.guardian_phone || '—'
    case 'email_parent': return '—'
    case 'adresse_parent': return '—'
    case 'profession_parent': return '—'
    // Établissement
    case 'nom_ecole': return sc.name
    case 'logo_ecole': return sc.logo_path || ''
    case 'adresse_ecole': return sc.address || '—'
    case 'telephone_ecole': return sc.phone || '—'
    case 'email_ecole': return sc.email || '—'
    case 'site_ecole': return ctx.identity?.website || '—'
    case 'devise_ecole': return ctx.identity?.motto || '—'
    case 'cachet_ecole': return ctx.identity?.stamp_path || '[CACHET]'
    // Direction
    case 'nom_directeur': return (ctx.directorName || sc.name).split(' ').pop() || '—'
    case 'prenom_directeur': return (ctx.directorName || '').split(' ').slice(0, -1).join(' ') || '—'
    case 'nom_complet_directeur': return ctx.directorName || '—'
    case 'fonction_directeur': return ctx.directorFunction || 'Directeur'
    case 'signature_directeur': return ctx.identity?.director_signature_path || '[SIGNATURE]'
    // Notes
    case 'moyenne_generale': return resolveMoyenne(ctx)
    case 'rang': return resolveRang(ctx)
    case 'moyenne_classe': return '—'
    case 'appreciation': return resolveAppreciation(ctx)
    case 'total_points': return resolveTotalPoints(ctx)
    case 'total_coefficients': return resolveTotalCoef(ctx)
    // Présence
    case 'nombre_absences': return resolveAbsenceCount(ctx, 'all')
    case 'nombre_absences_justifiees': return resolveAbsenceCount(ctx, 'justified')
    case 'nombre_absences_non_justifiees': return resolveAbsenceCount(ctx, 'absent')
    case 'nombre_retards': return resolveAbsenceCount(ctx, 'late')
    // Finance
    case 'numero_facture': return ctx.payment?.reference || '—'
    case 'numero_recu': return ctx.payment?.reference || '—'
    case 'montant': return ctx.payment ? formatXAF(ctx.payment.amount) : '—'
    case 'montant_paye': return ctx.payment && ctx.payment.status === 'paid' ? formatXAF(ctx.payment.amount) : '—'
    case 'montant_restant': return '—'
    case 'mode_paiement': return ctx.payment?.payment_method || '—'
    case 'date_paiement': return ctx.payment ? formatDate(ctx.payment.paid_at) : '—'
    case 'date_echeance': return '—'
    // Dates
    case 'date_du_jour': return formatDate(new Date().toISOString())
    case 'date_generation': return new Date().toLocaleString('fr-FR')
    case 'date_debut': return '—'
    case 'date_fin': return '—'
    // Avancés
    case 'tableau_notes': return resolveTableauNotes(ctx)
    case 'tableau_paiements': return resolveTableauPaiements(ctx)
    case 'tableau_matieres': return resolveTableauMatieres(ctx)
    case 'tableau_absences': return resolveTableauAbsences(ctx)
    case 'tableau_frais': return '—'
    default: return `{{${field}}}`
  }
}

function resolveMoyenne(ctx: DocumentContext): string {
  if (!ctx.grades || !ctx.period) return '—'
  const rows = buildSubjectRows(ctx.student.id, ctx.student, ctx.period, ctx.grades, ctx.classes ?? [], ctx.subjects ?? [], ctx.classSubjects ?? [], ctx.formulaConfig ?? { formula_type: 'simple', devoir_pct: 40, composition_pct: 60, absence_behavior: 'skip' })
  return formatGrade(generalAverage20(rows.map(r => ({ avg: r.avg, coef: r.coef }))))
}

function resolveRang(ctx: DocumentContext): string {
  return '—'
}

function resolveAppreciation(ctx: DocumentContext): string {
  if (!ctx.grades || !ctx.period) return '—'
  const avg = parseFloat(resolveMoyenne(ctx))
  if (isNaN(avg)) return '—'
  if (avg >= 16) return 'Excellent'
  if (avg >= 14) return 'Très bien'
  if (avg >= 12) return 'Bien'
  if (avg >= 10) return 'Assez bien'
  if (avg >= 8) return 'Insuffisant'
  return 'Faible'
}

function resolveTotalPoints(ctx: DocumentContext): string {
  if (!ctx.grades || !ctx.period) return '—'
  const rows = buildSubjectRows(ctx.student.id, ctx.student, ctx.period, ctx.grades, ctx.classes ?? [], ctx.subjects ?? [], ctx.classSubjects ?? [], ctx.formulaConfig ?? { formula_type: 'simple', devoir_pct: 40, composition_pct: 60, absence_behavior: 'skip' })
  return formatGrade(rows.reduce((s, r) => s + r.points, 0))
}

function resolveTotalCoef(ctx: DocumentContext): string {
  if (!ctx.grades || !ctx.period) return '—'
  const rows = buildSubjectRows(ctx.student.id, ctx.student, ctx.period, ctx.grades, ctx.classes ?? [], ctx.subjects ?? [], ctx.classSubjects ?? [], ctx.formulaConfig ?? { formula_type: 'simple', devoir_pct: 40, composition_pct: 60, absence_behavior: 'skip' })
  return formatGrade(rows.reduce((s, r) => s + r.coef, 0))
}

function resolveAbsenceCount(ctx: DocumentContext, type: string): string {
  if (!ctx.attendance) return '—'
  const studentAtt = ctx.attendance.filter(a => a.student_id === ctx.student.id)
  if (type === 'all') return String(studentAtt.length)
  if (type === 'justified') return String(studentAtt.filter(a => a.status === 'justified').length)
  if (type === 'absent') return String(studentAtt.filter(a => a.status === 'absent').length)
  if (type === 'late') return String(studentAtt.filter(a => a.status === 'late').length)
  return '—'
}

function resolveTableauNotes(ctx: DocumentContext): string {
  if (!ctx.grades || !ctx.period) return '[Aucune note pour cette période]'
  const rows = buildSubjectRows(ctx.student.id, ctx.student, ctx.period, ctx.grades, ctx.classes ?? [], ctx.subjects ?? [], ctx.classSubjects ?? [], ctx.formulaConfig ?? { formula_type: 'simple', devoir_pct: 40, composition_pct: 60, absence_behavior: 'skip' })
  if (rows.length === 0) return '[Aucune note]'
  const header = '| Matière | Moyenne | Coef. | Points | Appréciation |\n|---|---|---|---|---|'
  const body = rows.map(r => `| ${r.subjectName} | ${formatGrade(r.avg)} | ${formatGrade(r.coef)} | ${formatGrade(r.points)} | ${r.avg >= 16 ? 'Excellent' : r.avg >= 14 ? 'Très bien' : r.avg >= 12 ? 'Bien' : r.avg >= 10 ? 'Assez bien' : 'Insuffisant'} |`).join('\n')
  return header + '\n' + body
}

function resolveTableauPaiements(ctx: DocumentContext): string {
  if (!ctx.payments) return '[Aucun paiement]'
  const studentPays = ctx.payments.filter(p => p.student_id === ctx.student.id)
  if (studentPays.length === 0) return '[Aucun paiement]'
  const header = '| Référence | Date | Montant | Statut |\n|---|---|---|---|'
  const body = studentPays.map(p => `| ${p.reference} | ${formatDate(p.paid_at)} | ${formatXAF(p.amount)} | ${p.status} |`).join('\n')
  return header + '\n' + body
}

function resolveTableauMatieres(ctx: DocumentContext): string {
  if (!ctx.subjects) return '[Aucune matière]'
  const header = '| Matière | Code | Coefficient |\n|---|---|---|'
  const body = ctx.subjects.map(s => `| ${s.name} | ${s.code} | ${s.coefficient} |`).join('\n')
  return header + '\n' + body
}

function resolveTableauAbsences(ctx: DocumentContext): string {
  if (!ctx.attendance) return '[Aucune absence]'
  const studentAtt = ctx.attendance.filter(a => a.student_id === ctx.student.id)
  if (studentAtt.length === 0) return '[Aucune absence]'
  const header = '| Date | Statut | Note |\n|---|---|---|'
  const body = studentAtt.map(a => `| ${formatDate(a.attendance_date)} | ${a.status} | ${a.note || ''} |`).join('\n')
  return header + '\n' + body
}

// Build subject rows (reused from pdfDocuments logic)
function buildSubjectRows(
  studentId: string,
  student: Student,
  period: string,
  grades: Grade[],
  classes: SchoolClass[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  formulaConfig: FormulaConfig
) {
  const studentGrades = grades.filter(g => g.student_id === studentId && g.period_name === period && g.academic_year === CURRENT_YEAR)
  const map = new Map<string, Grade[]>()
  studentGrades.forEach(g => {
    const arr = map.get(g.subject_name) ?? []
    arr.push(g)
    map.set(g.subject_name, arr)
  })
  return Array.from(map.entries()).map(([subjectName, subjectGrades]) => {
    const rows: GradeRow[] = subjectGrades.map(g => ({
      score: g.score, max_score: g.max_score, coefficient: g.coefficient,
      assessment_type: g.assessment_type || (g.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'),
      is_absent: g.is_absent, is_exempt: g.is_exempt, not_graded: g.not_graded,
    }))
    const cls = classes.find(c => c.name === student.class_name)
    const subj = subjects.find(s => s.name === subjectName)
    const cs = cls && subj ? classSubjects.find(c => c.class_id === cls.id && c.subject_id === subj.id) : null
    const coef = cs ? Number(cs.coefficient) : 1
    const avg = subjectAverage20(rows, formulaConfig)
    return { subjectName, avg, coef, points: avg * coef }
  })
}

// Replace all fields in content
export function replaceFields(content: string, ctx: DocumentContext): string {
  return content.replace(/\{\{(\w+)\}\}/g, (_, field) => resolveField(field, ctx))
}

// ============================================================
// Document types and categories
// ============================================================
export type DocType =
  | 'enrollment' | 're_enrollment' | 'info_form' | 'parent_form' | 'admission'
  | 'bulletin' | 'transcript' | 'cert_scolarite' | 'att_frequentation' | 'att_reussite' | 'cert_fin_etudes'
  | 'cert_transfert' | 'cert_radiation' | 'fiche_transfert' | 'demande_transfert'
  | 'recu' | 'facture' | 'quittance' | 'etat_paiements' | 'releve_compte'
  | 'convocation' | 'releve_resultats' | 'att_examen' | 'cert_reussite'
  | 'lettre_admin' | 'convocation_parent' | 'avertissement' | 'autorisation_sortie' | 'decision_admin'
  | 'contrat' | 'att_travail' | 'cert_travail' | 'fiche_personnel'
  | 'other'

export const DOC_CATEGORIES: { key: string; label: string; types: { key: DocType; label: string }[] }[] = [
  {
    key: 'inscription', label: 'Inscription',
    types: [
      { key: 'enrollment', label: "Fiche d'inscription" },
      { key: 're_enrollment', label: 'Fiche de réinscription' },
      { key: 'info_form', label: 'Fiche de renseignement' },
      { key: 'parent_form', label: 'Fiche parent / responsable légal' },
      { key: 'admission', label: "Fiche d'admission" },
    ],
  },
  {
    key: 'scolaire', label: 'Documents scolaires',
    types: [
      { key: 'bulletin', label: 'Bulletin scolaire' },
      { key: 'transcript', label: 'Relevé de notes' },
      { key: 'cert_scolarite', label: 'Certificat de scolarité' },
      { key: 'att_frequentation', label: 'Attestation de fréquentation' },
      { key: 'att_reussite', label: 'Attestation de réussite' },
      { key: 'cert_fin_etudes', label: 'Certificat de fin d\'études' },
    ],
  },
  {
    key: 'transfert', label: 'Transfert',
    types: [
      { key: 'cert_transfert', label: 'Certificat de transfert' },
      { key: 'cert_radiation', label: 'Certificat de radiation' },
      { key: 'fiche_transfert', label: 'Fiche de transfert' },
      { key: 'demande_transfert', label: 'Demande de transfert' },
    ],
  },
  {
    key: 'finance', label: 'Finance',
    types: [
      { key: 'recu', label: 'Reçu de paiement' },
      { key: 'facture', label: 'Facture' },
      { key: 'quittance', label: 'Quittance' },
      { key: 'etat_paiements', label: 'État des paiements' },
      { key: 'releve_compte', label: 'Relevé de compte élève' },
    ],
  },
  {
    key: 'examens', label: 'Examens',
    types: [
      { key: 'convocation', label: 'Convocation' },
      { key: 'releve_resultats', label: 'Relevé de résultats' },
      { key: 'att_examen', label: 'Attestation d\'examen' },
      { key: 'cert_reussite', label: 'Certificat de réussite' },
    ],
  },
  {
    key: 'administration', label: 'Administration',
    types: [
      { key: 'lettre_admin', label: 'Lettre administrative' },
      { key: 'convocation_parent', label: 'Convocation parent' },
      { key: 'avertissement', label: 'Avertissement' },
      { key: 'autorisation_sortie', label: 'Autorisation de sortie' },
      { key: 'decision_admin', label: 'Décision administrative' },
    ],
  },
  {
    key: 'personnel', label: 'Personnel',
    types: [
      { key: 'contrat', label: 'Contrat' },
      { key: 'att_travail', label: 'Attestation de travail' },
      { key: 'cert_travail', label: 'Certificat de travail' },
      { key: 'fiche_personnel', label: 'Fiche du personnel' },
    ],
  },
  {
    key: 'autres', label: 'Autres',
    types: [{ key: 'other', label: 'Autre document' }],
  },
]

export const DOC_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  DOC_CATEGORIES.flatMap(c => c.types.map(t => [t.key, t.label]))
)

export const DOC_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  DOC_CATEGORIES.map(c => [c.key, c.label])
)

// ============================================================
// System template defaults
// ============================================================
export const SYSTEM_TEMPLATES: { name: string; doc_type: DocType; category: string; description: string; content: string }[] = [
  {
    name: 'Bulletin modèle premium',
    doc_type: 'bulletin',
    category: 'scolaire',
    description: 'Bulletin scolaire professionnel avec en-tête élégant, tableau de notes détaillé et signatures',
    content: `<div style="font-family: 'Times New Roman', serif; color: #1a1a2e; max-width: 800px; margin: 0 auto;">

<!-- EN-TÊTE AVEC BANDEAU COULEUR -->
<div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 20px 30px; border-radius: 8px 8px 0 0; display: flex; align-items: center; justify-content: space-between;">
<div>
  <h1 style="margin: 0; font-size: 22px; letter-spacing: 1px;">{{nom_ecole}}</h1>
  <p style="margin: 4px 0 0; font-size: 11px; opacity: 0.85;">{{adresse_ecole}} · Tél: {{telephone_ecole}} · {{email_ecole}}</p>
  <p style="margin: 2px 0 0; font-size: 10px; opacity: 0.7;">{{devise_ecole}}</p>
</div>
<div style="text-align: right; font-size: 10px; opacity: 0.8;">
  <p style="margin: 0;">Année scolaire</p>
  <p style="margin: 0; font-size: 14px; font-weight: bold;">{{annee_scolaire}}</p>
</div>
</div>

<!-- TITRE BULLETIN -->
<div style="text-align: center; padding: 16px 0; border-bottom: 2px solid #1e3a5f;">
  <h2 style="margin: 0; font-size: 18px; color: #1e3a5f; letter-spacing: 2px;">BULLETIN SCOLAIRE</h2>
  <p style="margin: 4px 0 0; font-size: 12px; color: #555;">{{niveau}} · Classe de {{classe}}</p>
</div>

<!-- CARTE IDENTITÉ ÉLÈVE -->
<div style="margin: 16px 0; padding: 12px 16px; background: #f8f9fa; border-left: 4px solid #1e3a5f; border-radius: 0 6px 6px 0;">
  <table style="width: 100%; font-size: 11px; border-collapse: collapse;">
    <tr>
      <td style="padding: 3px 8px; width: 18%; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Élève</td>
      <td style="padding: 3px 8px; font-weight: bold; font-size: 13px;">{{nom_complet}}</td>
      <td style="padding: 3px 8px; width: 18%; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Matricule</td>
      <td style="padding: 3px 8px; font-weight: bold;">{{matricule}}</td>
    </tr>
    <tr>
      <td style="padding: 3px 8px; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Né(e) le</td>
      <td style="padding: 3px 8px;">{{date_naissance}}</td>
      <td style="padding: 3px 8px; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Sexe</td>
      <td style="padding: 3px 8px;">{{sexe}}</td>
    </tr>
    <tr>
      <td style="padding: 3px 8px; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Parent</td>
      <td style="padding: 3px 8px;">{{nom_parent}}</td>
      <td style="padding: 3px 8px; color: #888; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;">Téléphone</td>
      <td style="padding: 3px 8px;">{{telephone_parent}}</td>
    </tr>
  </table>
</div>

<!-- TABLEAU DES NOTES -->
<h3 style="font-size: 12px; color: #1e3a5f; margin: 16px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px;">RÉSULTATS PAR MATIÈRE</h3>
{{tableau_notes}}

<!-- RÉCAPITULATIF -->
<div style="margin: 16px 0; display: flex; gap: 12px;">
  <div style="flex: 1; padding: 12px; background: #f0f4f8; border-radius: 6px; text-align: center;">
    <p style="margin: 0; font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 0.5px;">Moyenne générale</p>
    <p style="margin: 4px 0 0; font-size: 24px; font-weight: bold; color: #1e3a5f;">{{moyenne_generale}}<span style="font-size: 12px; color: #888;">/20</span></p>
    <p style="margin: 2px 0 0; font-size: 10px; color: #555;">{{appreciation}}</p>
  </div>
  <div style="flex: 1; padding: 12px; background: #f0f4f8; border-radius: 6px; text-align: center;">
    <p style="margin: 0; font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 0.5px;">Rang / Mention</p>
    <p style="margin: 4px 0 0; font-size: 18px; font-weight: bold; color: #1e3a5f;">{{rang}}</p>
    <p style="margin: 2px 0 0; font-size: 10px; color: #555;">Total: {{total_points}} pts · Coef: {{total_coefficients}}</p>
  </div>
  <div style="flex: 1; padding: 12px; background: #f0f4f8; border-radius: 6px; text-align: center;">
    <p style="margin: 0; font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 0.5px;">Assiduité</p>
    <p style="margin: 4px 0 0; font-size: 14px; font-weight: bold; color: #1e3a5f;">Abs: {{nombre_absences}} · Ret: {{nombre_retards}}</p>
    <p style="margin: 2px 0 0; font-size: 10px; color: #555;">Justifiées: {{nombre_absences_justifiees}}</p>
  </div>
</div>

<!-- OBSERVATIONS -->
<div style="margin: 16px 0; padding: 12px; border: 1px dashed #ccc; border-radius: 6px; min-height: 60px;">
  <p style="margin: 0 0 4px; font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 0.5px;">Observations du Conseil de classe</p>
  <p style="margin: 0; font-size: 11px; color: #555; font-style: italic;">{{appreciation}}</p>
</div>

<!-- SIGNATURES -->
<div style="margin-top: 30px; display: flex; justify-content: space-between; gap: 20px;">
  <div style="text-align: center; flex: 1;">
    <div style="border-top: 1px solid #999; padding-top: 6px; font-size: 10px; color: #555;">
      Le Professeur Principal
    </div>
  </div>
  <div style="text-align: center; flex: 1;">
    <div style="border-top: 1px solid #999; padding-top: 6px; font-size: 10px; color: #555;">
      Le Parent / Tuteur<br/><span style="font-size: 9px; color: #888;">{{nom_parent}}</span>
    </div>
  </div>
  <div style="text-align: center; flex: 1;">
    <div style="border-top: 1px solid #999; padding-top: 6px; font-size: 10px; color: #555;">
      {{fonction_directeur}}<br/><span style="font-size: 9px; color: #888;">{{nom_complet_directeur}}</span>
    </div>
  </div>
</div>

<!-- PIED DE PAGE -->
<div style="margin-top: 24px; padding-top: 10px; border-top: 1px solid #eee; text-align: center; font-size: 8px; color: #aaa;">
  {{nom_ecole}} · {{adresse_ecole}} · Document généré le {{date_generation}}
</div>

</div>`,
  },
  {
    name: 'Convocation parent modèle',
    doc_type: 'convocation_parent',
    category: 'administration',
    description: 'Convocation officielle des parents par la direction — modèle professionnel',
    content: `<div style="font-family: 'Times New Roman', serif; color: #1a1a2e; max-width: 700px; margin: 0 auto;">

<!-- EN-TÊTE -->
<div style="display: flex; align-items: center; gap: 16px; padding-bottom: 16px; border-bottom: 3px double #1e3a5f;">
  <div style="width: 60px; height: 60px; background: #1e3a5f; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; font-weight: bold;">A</div>
  <div style="flex: 1;">
    <h1 style="margin: 0; font-size: 20px; color: #1e3a5f; letter-spacing: 1px;">{{nom_ecole}}</h1>
    <p style="margin: 2px 0 0; font-size: 10px; color: #888;">{{adresse_ecole}} · Tél: {{telephone_ecole}} · {{email_ecole}}</p>
  </div>
  <div style="text-align: right; font-size: 9px; color: #888;">
    <p style="margin: 0;">{{date_du_jour}}</p>
  </div>
</div>

<!-- TITRE -->
<div style="text-align: center; margin: 24px 0;">
  <h2 style="margin: 0; font-size: 16px; color: #c0392b; letter-spacing: 2px; text-transform: uppercase;">Convocation</h2>
  <div style="width: 60px; height: 2px; background: #c0392b; margin: 6px auto;"></div>
</div>

<!-- CORPS -->
<div style="font-size: 12px; line-height: 1.8; color: #333; margin: 20px 0;">

  <p style="margin: 0 0 16px;">À l'attention de <strong>{{nom_parent}}</strong>,</p>

  <p style="margin: 0 0 12px;">Parent / Responsable légal de l'élève :</p>

  <div style="padding: 10px 16px; background: #f8f9fa; border-radius: 6px; margin: 0 0 16px;">
    <p style="margin: 0; font-size: 14px; font-weight: bold; color: #1e3a5f;">{{nom_complet}}</p>
    <p style="margin: 2px 0 0; font-size: 11px; color: #888;">Matricule: {{matricule}} · Classe de {{classe}}</p>
  </div>

  <p style="margin: 0 0 12px;">{{fonction_directeur}} de l'établissement <strong>{{nom_ecole}}</strong> a l'honneur de solliciter votre présence pour un entretien concernant la scolarité de votre enfant.</p>

  <table style="width: 100%; font-size: 11px; border-collapse: collapse; margin: 12px 0;">
    <tr>
      <td style="padding: 6px 10px; background: #f0f4f8; border-radius: 4px; color: #555; width: 30%;"><strong>Date:</strong></td>
      <td style="padding: 6px 10px;">{{date_du_jour}}</td>
    </tr>
    <tr>
      <td style="padding: 6px 10px; background: #f0f4f8; border-radius: 4px; color: #555;"><strong>Heure:</strong></td>
      <td style="padding: 6px 10px;">À convenir</td>
    </tr>
    <tr>
      <td style="padding: 6px 10px; background: #f0f4f8; border-radius: 4px; color: #555;"><strong>Lieu:</strong></td>
      <td style="padding: 6px 10px;">Bureau de la Direction — {{nom_ecole}}</td>
    </tr>
  </table>

  <p style="margin: 12px 0 0; font-size: 11px; color: #888;">Votre présence est vivement recommandée. En cas d'empêchement, merci de bien vouloir contacter le secrétariat au {{telephone_ecole}}.</p>

</div>

<!-- SIGNATURE -->
<div style="margin-top: 30px; text-align: right;">
  <p style="margin: 0; font-size: 11px; color: #555;">Le {{fonction_directeur}}</p>
  <p style="margin: 4px 0 0; font-size: 12px; font-weight: bold; color: #1e3a5f;">{{nom_complet_directeur}}</p>
  <p style="margin: 8px 0 0; font-size: 10px; color: #aaa;">{{cachet_ecole}}</p>
</div>

<!-- PIED DE PAGE -->
<div style="margin-top: 24px; padding-top: 8px; border-top: 1px solid #eee; text-align: center; font-size: 8px; color: #aaa;">
  {{nom_ecole}} · {{annee_scolaire}} · Convocation générée le {{date_generation}}
</div>

</div>`,
  },
  {
    name: 'Bulletin standard',
    doc_type: 'bulletin',
    category: 'scolaire',
    description: 'Bulletin scolaire standard avec tableau de notes',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>BULLETIN SCOLAIRE</h2>
<p>{{annee_scolaire}} · {{classe}} · {{niveau}}</p>
</div>

<p><strong>Élève:</strong> {{nom_complet}} · Matricule: {{matricule}}</p>
<p>Date de naissance: {{date_naissance}}</p>

<h3>Tableau des notes</h3>
{{tableau_notes}}

<p><strong>Moyenne générale:</strong> {{moyenne_generale}} / 20</p>
<p><strong>Rang:</strong> {{rang}}</p>
<p><strong>Total points:</strong> {{total_points}} · <strong>Total coef.:</strong> {{total_coefficients}}</p>
<p><strong>Appréciation:</strong> {{appreciation}}</p>

<h3>Assiduité</h3>
<p>Absences justifiées: {{nombre_absences_justifiees}} · Non justifiées: {{nombre_absences_non_justifiees}} · Retards: {{nombre_retards}}</p>

<div style="margin-top:40px; display:flex; justify-content:space-around;">
<p>Le Directeur<br/>{{nom_complet_directeur}}</p>
<p>Le Professeur Principal</p>
<p>Le Parent / Tuteur<br/>{{nom_parent}}</p>
</div>

<p style="text-align:center; color:#999; font-size:10px;">Document généré le {{date_generation}} · {{nom_ecole}}</p>`,
  },
  {
    name: "Fiche d'inscription standard",
    doc_type: 'enrollment',
    category: 'inscription',
    description: "Fiche d'inscription d'un nouvel élève",
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>FICHE D'INSCRIPTION</h2>
<p>Année scolaire: {{annee_scolaire}}</p>
</div>

<h3>Informations de l'élève</h3>
<p>Nom: {{nom_eleve}} · Prénom: {{prenom_eleve}}</p>
<p>Sexe: {{sexe}} · Date de naissance: {{date_naissance}}</p>
<p>Matricule: {{matricule}}</p>

<h3>Informations scolaires</h3>
<p>Niveau: {{niveau}} · Classe: {{classe}}</p>
<p>Date d'inscription: {{date_inscription}}</p>

<h3>Parent / Tuteur</h3>
<p>Nom: {{nom_parent}} · Téléphone: {{telephone_parent}}</p>

<div style="margin-top:40px; display:flex; justify-content:space-around;">
<p>Le Parent / Tuteur</p>
<p>Le Responsable Scolaire</p>
</div>

<p style="text-align:center; color:#999; font-size:10px;">{{nom_ecole}} · {{date_du_jour}}</p>`,
  },
  {
    name: 'Certificat de scolarité standard',
    doc_type: 'cert_scolarite',
    category: 'scolaire',
    description: 'Certificat de scolarité officiel',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>CERTIFICAT DE SCOLARITÉ</h2>
</div>

<p style="text-align:center; margin:30px 0;">
Je soussigné(e), {{fonction_directeur}} de l'établissement ci-dessus,<br/>
certifie que l'élève:
</p>

<p style="text-align:center; font-size:16px; font-weight:bold;">
{{nom_complet}}
</p>

<p style="text-align:center;">
Matricule: {{matricule}}<br/>
est régulièrement inscrit(e) dans notre établissement au titre de l'année scolaire {{annee_scolaire}}, en classe de {{classe}}.
</p>

<p style="text-align:center;">En foi de quoi, le présent certificat est délivré pour servir et valoir ce que de droit.</p>

<div style="margin-top:50px; text-align:right;">
<p>Fait à {{date_du_jour}}</p>
<p>Le Directeur<br/>{{nom_complet_directeur}}</p>
<p>{{cachet_ecole}}</p>
</div>`,
  },
  {
    name: 'Reçu de paiement standard',
    doc_type: 'recu',
    category: 'finance',
    description: 'Reçu officiel de paiement',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>REÇU DE PAIEMENT</h2>
<p>N° {{numero_recu}}</p>
</div>

<p><strong>Date:</strong> {{date_paiement}}</p>
<p><strong>Payeur:</strong> {{nom_parent}}</p>
<p><strong>Élève:</strong> {{nom_complet}} · Classe: {{classe}}</p>

<h3>Détails du paiement</h3>
<p><strong>Montant:</strong> {{montant}}</p>
<p><strong>Mode de paiement:</strong> {{mode_paiement}}</p>

<div style="margin-top:40px; display:flex; justify-content:space-around;">
<p>Le Payeur</p>
<p>Le Caissier</p>
</div>

<p style="text-align:right;">{{cachet_ecole}}</p>`,
  },
  {
    name: 'Certificat de transfert standard',
    doc_type: 'cert_transfert',
    category: 'transfert',
    description: 'Certificat de transfert officiel',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>CERTIFICAT DE TRANSFERT</h2>
</div>

<p style="text-align:center; margin:20px 0;">
Je soussigné(e), {{fonction_directeur}} de {{nom_ecole}},<br/>
certifie que l'élève:
</p>

<p style="text-align:center; font-size:16px; font-weight:bold;">
{{nom_complet}}
</p>

<p style="text-align:center;">
Matricule: {{matricule}} · Classe: {{classe}}<br/>
a été régulièrement inscrit(e) dans notre établissement jusqu'au {{date_du_jour}}.
</p>

<p style="text-align:center;">Le présent certificat est délivré pour lui permettre de poursuivre ses études dans un autre établissement.</p>

<div style="margin-top:50px; text-align:right;">
<p>Fait à {{date_du_jour}}</p>
<p>Le Directeur<br/>{{nom_complet_directeur}}</p>
<p>{{cachet_ecole}}</p>
</div>`,
  },
  {
    name: 'Attestation de réussite standard',
    doc_type: 'att_reussite',
    category: 'scolaire',
    description: 'Attestation de réussite scolaire',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<hr/>
<h2>ATTESTATION DE RÉUSSITE</h2>
</div>

<p style="text-align:center; margin:20px 0;">
Je soussigné(e), {{fonction_directeur}},<br/>
atteste que l'élève:
</p>

<p style="text-align:center; font-size:16px; font-weight:bold;">
{{nom_complet}}
</p>

<p style="text-align:center;">
Matricule: {{matricule}} · Classe: {{classe}}<br/>
a réussi l'année scolaire {{annee_scolaire}} avec une moyenne générale de {{moyenne_generale}} / 20.
</p>

<div style="margin-top:50px; text-align:right;">
<p>Fait à {{date_du_jour}}</p>
<p>Le Directeur<br/>{{nom_complet_directeur}}</p>
<p>{{cachet_ecole}}</p>
</div>`,
  },
  {
    name: 'Facture standard',
    doc_type: 'facture',
    category: 'finance',
    description: 'Facture officielle',
    content: `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}} · {{email_ecole}}</p>
<hr/>
<h2>FACTURE</h2>
<p>N° {{numero_facture}}</p>
</div>

<p><strong>Date:</strong> {{date_du_jour}}</p>
<p><strong>Élève:</strong> {{nom_complet}} · Classe: {{classe}}</p>
<p><strong>Parent:</strong> {{nom_parent}} · {{telephone_parent}}</p>

<h3>Détails</h3>
<p>Montant: {{montant}}</p>
<p>Mode de paiement: {{mode_paiement}}</p>

<div style="margin-top:40px; text-align:right;">
<p>Le Directeur<br/>{{nom_complet_directeur}}</p>
<p>{{cachet_ecole}}</p>
</div>`,
  },
]
