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