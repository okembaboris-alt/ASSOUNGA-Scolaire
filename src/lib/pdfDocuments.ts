import { PdfEngine, MARGIN, PAGE_W, CONTENT_W, type SchoolInfo, type StudentInfo } from './pdfEngine'
import { formatGrade, subjectAverage20, generalAverage20, devoirAverage20, compositionScore20, type GradeRow, type FormulaConfig } from './grades'
import type { Grade, Attendance, Subject, SchoolClass, ClassSubject, Payment, Expense } from './supabase'

export type { SchoolInfo, StudentInfo } from './pdfEngine'

const CURRENT_YEAR = '2026-2027'

const subjectAppreciation = (avg: number): string => {
  if (avg >= 16) return 'Excellent'
  if (avg >= 14) return 'Très bien'
  if (avg >= 12) return 'Bien'
  if (avg >= 10) return 'Assez bien'
  if (avg >= 8) return 'Insuffisant'
  return 'Faible'
}

const getCoef = (student: StudentInfo, subjectName: string, classes: SchoolClass[], subjects: Subject[], classSubjects: ClassSubject[]): number => {
  const cls = classes.find(c => c.name === student.class_name)
  if (!cls) return 1
  const subj = subjects.find(s => s.name === subjectName)
  if (!subj) return 1
  const cs = classSubjects.find(cs => cs.class_id === cls.id && cs.subject_id === subj.id)
  return cs ? Number(cs.coefficient) : 1
}

const buildSubjectRows = (
  studentId: string,
  student: StudentInfo,
  period: string,
  grades: Grade[],
  classes: SchoolClass[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  formulaConfig: FormulaConfig
) => {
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
    const coef = getCoef(student, subjectName, classes, subjects, classSubjects)
    const avg = subjectAverage20(rows, formulaConfig)
    const devAvg = devoirAverage20(rows, formulaConfig.absence_behavior)
    const comp = compositionScore20(rows)
    const devoirs = subjectGrades.filter(g => g.assessment_type !== 'composition' && !g.is_exempt && !g.not_graded)
    return { subjectName, avg, coef, points: avg * coef, devAvg, compScore: comp, devoirs }
  })
}

export function generateBulletinPDF(
  school: SchoolInfo,
  student: StudentInfo,
  period: string,
  grades: Grade[],
  attendance: Attendance[],
  students: StudentInfo[],
  classes: SchoolClass[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  formulaConfig: FormulaConfig
) {
  const eng = new PdfEngine(school)
  const levelLabel = (student.level_name || '').toLowerCase().includes('primaire') ? 'PRIMAIRE'
    : (student.level_name || '').toLowerCase().includes('lycée') ? 'LYCÉE' : 'COLLÈGE'

  eng.header('BULLETIN SCOLAIRE', `${levelLabel} — ${period} — Année ${CURRENT_YEAR}`)

  eng.infoBlock([
    ['Nom et prénom', `${student.last_name} ${student.first_name}`],
    ['Matricule', student.registration_number],
    ['Classe', student.class_name || '—'],
    ['Date de naissance', student.birth_date || '—'],
    ['Niveau', student.level_name || '—'],
    ['Effectif', String(students.filter(s => s.class_name === student.class_name).length)],
  ])

  const subjectRows = buildSubjectRows(student.registration_number, student, period, grades, classes, subjects, classSubjects, formulaConfig)

  const allAssessmentNames = Array.from(new Set(subjectRows.flatMap(s => s.devoirs.map(d => d.assessment_name)))).sort()
  const compColName = 'Composition'
  const headers = ['Matière', ...allAssessmentNames.map(n => n.slice(0, 8)), 'Moy. Dev.', compColName.slice(0, 8), 'Moy. Mat.', 'Coef.', 'Points', 'Appréciation']
  const fixedCols = 6
  const fixedWidths = [38, 12, 12, 12, 14, 10]
  const evalWidth = allAssessmentNames.length > 0 ? Math.min(12, (CONTENT_W - fixedWidths.reduce((a, b) => a + b, 0) - 24) / allAssessmentNames.length) : 0
  const colWidths = [38, ...allAssessmentNames.map(() => evalWidth), 14, 12, 14, 10, 12, CONTENT_W - 38 - allAssessmentNames.length * evalWidth - 14 - 12 - 14 - 10 - 12]

  const rows = subjectRows.map(s => {
    const evalCells = allAssessmentNames.map(an => {
      const d = s.devoirs.find(dv => dv.assessment_name === an)
      if (!d) return '—'
      if (d.is_absent) return 'Abs'
      if (d.is_exempt) return 'Disp'
      if (d.not_graded) return 'NN'
      return formatGrade(d.score)
    })
    return [
      s.subjectName.slice(0, 22),
      ...evalCells,
      formatGrade(s.devAvg),
      s.compScore !== null ? formatGrade(s.compScore) : '—',
      formatGrade(s.avg),
      formatGrade(s.coef),
      formatGrade(s.points),
      subjectAppreciation(s.avg),
    ]
  })

  if (rows.length === 0) {
    eng.sectionTitle('Tableau des résultats')
    eng.checkPage(10)
    eng.doc.setFontSize(9)
    eng.doc.setTextColor(150, 155, 165)
    eng.doc.text('Aucune note enregistrée pour cette période.', MARGIN + 5, eng.y + 5)
    eng.y += 10
  } else {
    eng.table(headers, rows, colWidths)
  }

  const generalAvg = generalAverage20(subjectRows.map(s => ({ avg: s.avg, coef: s.coef })))
  const totalCoef = subjectRows.reduce((s, r) => s + r.coef, 0)
  const totalPoints = subjectRows.reduce((s, r) => s + r.points, 0)
  const classSize = students.filter(s => s.class_name === student.class_name).length

  const allAvgs = students.map(st => {
    const sr = buildSubjectRows(st.registration_number, st, period, grades, classes, subjects, classSubjects, formulaConfig)
    return generalAverage20(sr.map(s => ({ avg: s.avg, coef: s.coef })))
  }).sort((a, b) => b - a)
  const rank = allAvgs.findIndex(a => Math.abs(a - generalAvg) < 0.001) + 1 || 0

  const studentAbs = attendance.filter(a => a.student_id === student.registration_number)
  const absJust = studentAbs.filter(a => a.status === 'justified').length
  const absUnjust = studentAbs.filter(a => a.status === 'absent').length
  const retards = studentAbs.filter(a => a.status === 'late').length

  eng.checkPage(20)
  eng.doc.setFillColor(...eng.primary)
  eng.doc.rect(MARGIN, eng.y, CONTENT_W, 8, 'F')
  eng.doc.setTextColor(255, 255, 255)
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setFontSize(8)
  eng.doc.text('MOYENNE GÉNÉRALE', MARGIN + 2, eng.y + 5)
  eng.doc.text(`${formatGrade(generalAvg)} / 20`, MARGIN + 60, eng.y + 5)
  eng.doc.text(`Rang: ${rank}e / ${classSize}`, MARGIN + 100, eng.y + 5)
  eng.doc.text(`Coef. total: ${formatGrade(totalCoef)}`, MARGIN + 140, eng.y + 5)
  eng.doc.text(`Points: ${formatGrade(totalPoints)}`, MARGIN + 175, eng.y + 5)
  eng.y += 12

  eng.checkPage(15)
  const statW = CONTENT_W / 4
  const stats: [string, string][] = [
    ['Moyenne générale', `${formatGrade(generalAvg)} / 20`],
    ['Rang', rank > 0 ? `${rank}e / ${classSize}` : '—'],
    ['Assiduité', `${absUnjust} abs., ${retards} ret.`],
    ['Décision', generalAvg >= 10 ? 'Admis' : 'Conseil'],
  ]
  eng.doc.setFillColor(...eng.lightBg)
  eng.doc.roundedRect(MARGIN, eng.y, CONTENT_W, 14, 2, 2, 'F')
  stats.forEach(([label, value], i) => {
    const cx = MARGIN + statW * i + statW / 2
    if (i > 0) { eng.doc.setDrawColor(...eng.lineColor); eng.doc.line(MARGIN + statW * i, eng.y + 2, MARGIN + statW * i, eng.y + 12) }
    eng.doc.setFont('helvetica', 'normal')
    eng.doc.setFontSize(6.5)
    eng.doc.setTextColor(110, 120, 130)
    eng.doc.text(label, cx, eng.y + 5, { align: 'center' })
    eng.doc.setFont('helvetica', 'bold')
    eng.doc.setFontSize(9)
    eng.doc.setTextColor(...eng.primary)
    eng.doc.text(value, cx, eng.y + 10, { align: 'center' })
  })
  eng.y += 18

  eng.sectionTitle('Assiduité')
  eng.checkPage(8)
  eng.doc.setFontSize(8)
  eng.doc.setTextColor(50, 55, 65)
  eng.doc.setFont('helvetica', 'normal')
  eng.doc.text(`Absences justifiées: ${absJust}    Absences non justifiées: ${absUnjust}    Retards: ${retards}`, MARGIN + 5, eng.y + 4)
  eng.y += 8

  eng.sectionTitle('Appréciation du conseil de classe')
  eng.checkPage(12)
  eng.doc.setFont('helvetica', 'italic')
  eng.doc.setFontSize(8)
  eng.doc.setTextColor(60, 65, 75)
  eng.doc.text(`Appréciation générale: ${subjectAppreciation(generalAvg)}`, MARGIN + 5, eng.y + 4)
  eng.y += 6
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setTextColor(...eng.secondary)
  eng.doc.text(`Décision: ${generalAvg >= 10 ? 'Admis' : 'Conseil de classe'}`, MARGIN + 5, eng.y + 4)
  eng.y += 8

  eng.signatures(['Le Directeur', 'Le Professeur Principal', 'Le Parent / Tuteur'])

  eng.save(`bulletin_${student.last_name}_${student.first_name}_${period.replace(/\s/g, '')}.pdf`)
}

export function generateReceiptPDF(
  school: SchoolInfo,
  payment: Payment,
  student: StudentInfo | null
) {
  const eng = new PdfEngine(school)
  eng.header('REÇU DE PAIEMENT', `N° ${payment.reference}`)

  eng.infoBlock([
    ['Date', new Date(payment.paid_at || Date.now()).toLocaleDateString('fr-FR')],
    ['Référence', payment.reference],
    ['Payeur', payment.payer_name],
    ['Élève', student ? `${student.last_name} ${student.first_name}` : '—'],
    ['Matricule', student?.registration_number || '—'],
    ['Classe', student?.class_name || '—'],
  ])

  eng.sectionTitle('Détails du paiement')
  const amountStr = new Intl.NumberFormat('fr-FR').format(payment.amount) + ' FCFA'
  eng.table(
    ['Motif', 'Mode de paiement', 'Montant', 'Statut'],
    [[payment.fee_type, payment.payment_method, amountStr, payment.status === 'paid' ? 'Payé' : payment.status]],
    [60, 45, 45, CONTENT_W - 150]
  )

  eng.signatures(['Le Payeur', 'Le Caissier'], true)
  eng.save(`recu_${payment.reference}.pdf`)
}

export function generateEnrollmentFormPDF(
  school: SchoolInfo,
  student: StudentInfo
) {
  const eng = new PdfEngine(school)
  eng.header("FICHE D'INSCRIPTION", `Année scolaire ${CURRENT_YEAR}`)

  eng.sectionTitle('Informations de l\'élève')
  eng.infoBlock([
    ['Nom', student.last_name],
    ['Prénom', student.first_name],
    ['Sexe', student.gender === 'F' ? 'Fille' : student.gender === 'M' ? 'Garçon' : 'Autre'],
    ['Date de naissance', student.birth_date || '—'],
    ['Matricule', student.registration_number],
    ['Statut', student.status],
  ])

  eng.sectionTitle('Informations scolaires')
  eng.infoBlock([
    ['Année scolaire', CURRENT_YEAR],
    ['Niveau', student.level_name || '—'],
    ['Classe', student.class_name || '—'],
    ["Date d'inscription", new Date().toLocaleDateString('fr-FR')],
  ])

  eng.sectionTitle('Parent / Tuteur')
  eng.infoBlock([
    ['Nom du tuteur', student.guardian_name || '—'],
    ['Téléphone', student.guardian_phone || '—'],
  ])

  eng.signatures(['Le Parent / Tuteur', 'Le Responsable Scolaire'], true)
  eng.save(`fiche_inscription_${student.last_name}_${student.first_name}.pdf`)
}

export function generateCertificatePDF(
  school: SchoolInfo,
  student: StudentInfo,
  docNumber: string
) {
  const eng = new PdfEngine(school)
  eng.header('CERTIFICAT DE SCOLARITÉ', `N° ${docNumber}`)

  eng.y += 15
  eng.doc.setFont('helvetica', 'normal')
  eng.doc.setFontSize(11)
  eng.doc.setTextColor(40, 45, 55)
  const lines = [
    'Je soussigné(e), Directeur(trice) de l\'établissement ci-dessus,',
    'certifie que l\'élève :',
  ]
  lines.forEach(l => { eng.doc.text(l, PAGE_W / 2, eng.y, { align: 'center' }); eng.y += 7 })

  eng.y += 4
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setFontSize(14)
  eng.doc.setTextColor(...eng.primary)
  eng.doc.text(`${student.last_name} ${student.first_name}`, PAGE_W / 2, eng.y, { align: 'center' })
  eng.y += 8

  eng.doc.setFont('helvetica', 'normal')
  eng.doc.setFontSize(11)
  eng.doc.setTextColor(40, 45, 55)
  eng.doc.text(`Matricule: ${student.registration_number}`, PAGE_W / 2, eng.y, { align: 'center' })
  eng.y += 8
  const body = `est régulièrement inscrit(e) dans notre établissement au titre de l'année scolaire ${CURRENT_YEAR}, en classe de ${student.class_name || '—'}.`
  eng.doc.text(body, PAGE_W / 2, eng.y, { align: 'center' })
  eng.y += 12

  eng.doc.text(`En foi de quoi, le présent certificat est délivré pour servir et valoir ce que de droit.`, PAGE_W / 2, eng.y, { align: 'center' })
  eng.y += 15

  eng.doc.text(`Fait à ${school.city || '—'}, le ${new Date().toLocaleDateString('fr-FR')}`, PAGE_W / 2, eng.y, { align: 'center' })
  eng.y += 15

  eng.signatures(['Le Directeur'], true)
  eng.save(`certificat_${student.last_name}_${student.first_name}.pdf`)
}

export function generateTranscriptPDF(
  school: SchoolInfo,
  student: StudentInfo,
  period: string,
  grades: Grade[],
  classes: SchoolClass[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  formulaConfig: FormulaConfig
) {
  const eng = new PdfEngine(school)
  eng.header('RELEVÉ DE NOTES', `${period} — ${CURRENT_YEAR}`)

  eng.infoBlock([
    ['Élève', `${student.last_name} ${student.first_name}`],
    ['Matricule', student.registration_number],
    ['Classe', student.class_name || '—'],
    ['Période', period],
  ])

  const subjectRows = buildSubjectRows(student.registration_number, student, period, grades, classes, subjects, classSubjects, formulaConfig)

  eng.table(
    ['Matière', 'Moy. Devoirs', 'Composition', 'Moy. Matière', 'Coefficient', 'Points'],
    subjectRows.map(s => [
      s.subjectName.slice(0, 28),
      formatGrade(s.devAvg),
      s.compScore !== null ? formatGrade(s.compScore) : '—',
      formatGrade(s.avg),
      formatGrade(s.coef),
      formatGrade(s.points),
    ]),
    [50, 25, 25, 25, 22, CONTENT_W - 147]
  )

  const generalAvg = generalAverage20(subjectRows.map(s => ({ avg: s.avg, coef: s.coef })))
  const totalCoef = subjectRows.reduce((s, r) => s + r.coef, 0)
  const totalPoints = subjectRows.reduce((s, r) => s + r.points, 0)

  eng.checkPage(10)
  eng.doc.setFillColor(...eng.primary)
  eng.doc.rect(MARGIN, eng.y, CONTENT_W, 8, 'F')
  eng.doc.setTextColor(255, 255, 255)
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setFontSize(9)
  eng.doc.text('MOYENNE GÉNÉRALE', MARGIN + 2, eng.y + 5)
  eng.doc.text(`${formatGrade(generalAvg)} / 20`, MARGIN + 80, eng.y + 5)
  eng.doc.text(`Total coef: ${formatGrade(totalCoef)}`, MARGIN + 120, eng.y + 5)
  eng.doc.text(`Total points: ${formatGrade(totalPoints)}`, MARGIN + 165, eng.y + 5)
  eng.y += 12

  eng.signatures(['Le Directeur', 'Le Secrétariat'])
  eng.save(`releve_${student.last_name}_${student.first_name}_${period.replace(/\s/g, '')}.pdf`)
}

export function generateSchoolCardPDF(
  school: SchoolInfo,
  student: StudentInfo
) {
  const eng = new PdfEngine(school, 'landscape')
  const pw = eng.doc.internal.pageSize.getWidth()
  const ph = eng.doc.internal.pageSize.getHeight()
  const cardW = 85
  const cardH = 54
  const cx = (pw - cardW * 2 - 10) / 2
  const cy = (ph - cardH) / 2

  eng.doc.setDrawColor(...eng.primary)
  eng.doc.setLineWidth(0.5)
  eng.doc.setFillColor(255, 255, 255)
  eng.doc.roundedRect(cx, cy, cardW, cardH, 3, 3, 'FD')
  eng.doc.setFillColor(...eng.primary)
  eng.doc.rect(cx, cy, cardW, 10, 'F')
  eng.addLogo(cx + 2, cy + 1.5, 7, 7)
  eng.doc.setTextColor(255, 255, 255)
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setFontSize(7)
  eng.doc.text(school.short_name || school.name.slice(0, 15), cx + 11, cy + 6)
  eng.doc.setFontSize(5)
  eng.doc.text('CARTE SCOLAIRE', cx + cardW - 2, cy + 6, { align: 'right' })

  eng.doc.setTextColor(40, 45, 55)
  eng.doc.setFontSize(6)
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.text('Nom:', cx + 4, cy + 16)
  eng.doc.text('Prénom:', cx + 4, cy + 21)
  eng.doc.text('Matricule:', cx + 4, cy + 26)
  eng.doc.text('Classe:', cx + 4, cy + 31)
  eng.doc.text('Année:', cx + 4, cy + 36)
  eng.doc.setFont('helvetica', 'normal')
  eng.doc.text(student.last_name.slice(0, 20), cx + 25, cy + 16)
  eng.doc.text(student.first_name.slice(0, 20), cx + 25, cy + 21)
  eng.doc.text(student.registration_number, cx + 25, cy + 26)
  eng.doc.text(student.class_name || '—', cx + 25, cy + 31)
  eng.doc.text(CURRENT_YEAR, cx + 25, cy + 36)
  eng.doc.setFontSize(5)
  eng.doc.setTextColor(120, 125, 135)
  eng.doc.text(`${school.address || school.city}`, cx + 4, cy + 46)
  eng.doc.text(`Tél: ${school.phone || '—'}`, cx + 4, cy + 49)
  eng.doc.line(cx + cardW - 25, cy + 48, cx + cardW - 4, cy + 48)
  eng.doc.text('Signature', cx + cardW - 14, cy + 52, { align: 'center' })

  const cx2 = cx + cardW + 10
  eng.doc.setFillColor(...eng.lightBg)
  eng.doc.roundedRect(cx2, cy, cardW, cardH, 3, 3, 'FD')
  eng.doc.setDrawColor(...eng.primary)
  eng.doc.setLineWidth(0.5)
  eng.doc.roundedRect(cx2, cy, cardW, cardH, 3, 3)
  eng.doc.setFillColor(...eng.primary)
  eng.doc.rect(cx2, cy + cardH - 10, cardW, 10, 'F')
  eng.doc.setTextColor(255, 255, 255)
  eng.doc.setFont('helvetica', 'bold')
  eng.doc.setFontSize(6)
  eng.doc.text(school.name.slice(0, 30), cx2 + cardW / 2, cy + cardH - 4, { align: 'center' })

  if (student.photo_url) {
    try {
      const fmt = student.photo_url.includes('image/png') ? 'PNG' : 'JPEG'
      eng.doc.addImage(student.photo_url, fmt, cx2 + cardW / 2 - 15, cy + 4, 30, 30)
    } catch { /* skip */ }
  } else {
    eng.doc.setDrawColor(...eng.lineColor)
    eng.doc.roundedRect(cx2 + cardW / 2 - 12, cy + 5, 24, 28, 2, 2)
    eng.doc.setFontSize(6)
    eng.doc.setTextColor(160, 170, 180)
    eng.doc.text('PHOTO', cx2 + cardW / 2, cy + 20, { align: 'center' })
  }

  eng.doc.setFontSize(5)
  eng.doc.setTextColor(120, 125, 135)
  eng.doc.text(`Né(e) le: ${student.birth_date || '—'}`, cx2 + 4, cy + 38)
  eng.doc.text(`Sexe: ${student.gender === 'F' ? 'F' : 'M'}`, cx2 + 4, cy + 42)

  eng.doc.setFontSize(5.5)
  eng.doc.setTextColor(150, 155, 165)
  eng.doc.text(`Carte générée par ASSOUNGA SCOLAIRE — ${new Date().toLocaleDateString('fr-FR')}`, pw / 2, ph - 5, { align: 'center' })

  eng.doc.save(`carte_${student.last_name}_${student.first_name}.pdf`)
}

export function generateStudentListPDF(
  school: SchoolInfo,
  students: StudentInfo[],
  className?: string
) {
  const eng = new PdfEngine(school, 'landscape')
  eng.header('LISTE DES ÉLÈVES', `${className ? `Classe: ${className} — ` : ''}Année ${CURRENT_YEAR}`)

  const filtered = className ? students.filter(s => s.class_name === className) : students
  const rows = filtered.map((s, i) => [
    String(i + 1),
    s.registration_number,
    s.last_name,
    s.first_name,
    s.gender === 'F' ? 'F' : s.gender === 'M' ? 'M' : '—',
    s.birth_date || '—',
    s.class_name || '—',
    s.guardian_phone || '—',
    s.status,
  ])

  eng.table(
    ['N°', 'Matricule', 'Nom', 'Prénom', 'Sexe', 'Naissance', 'Classe', 'Téléphone', 'Statut'],
    rows,
    [10, 28, 35, 35, 12, 25, 25, 30, 20]
  )

  eng.doc.setFontSize(7)
  eng.doc.setTextColor(120, 125, 135)
  eng.doc.text(`Total: ${filtered.length} élève(s) — Imprimé le ${new Date().toLocaleDateString('fr-FR')}`, MARGIN, eng.y + 4)
  eng.y += 6

  eng.footer()
  eng.doc.save(`liste_eleves${className ? '_' + className.replace(/\s/g, '') : ''}.pdf`)
}

export function generateAttendanceSheetPDF(
  school: SchoolInfo,
  className: string,
  subjectName: string,
  teacherName: string,
  date: string,
  students: StudentInfo[]
) {
  const eng = new PdfEngine(school, 'landscape')
  eng.header('FEUILLE DE PRÉSENCE', `${className} — ${subjectName} — ${date}`)

  eng.infoBlock([
    ['Classe', className],
    ['Matière', subjectName],
    ['Enseignant', teacherName || '—'],
    ['Date', date],
  ])

  const rows = students.map((s, i) => [String(i + 1), s.registration_number, s.last_name, s.first_name, '', '', '', ''])
  eng.table(
    ['N°', 'Matricule', 'Nom', 'Prénom', 'Présent', 'Absent', 'Retard', 'Observation'],
    rows,
    [10, 28, 35, 35, 18, 18, 18, 50]
  )

  eng.signatures(['L\'Enseignant', 'Le Censeur / Surveillant'])
  eng.footer()
  eng.doc.save(`presence_${className.replace(/\s/g, '')}_${date.replace(/\//g, '-')}.pdf`)
}

export function generateFinancialReportPDF(
  school: SchoolInfo,
  payments: Payment[],
  expenses: Expense[],
  periodLabel: string
) {
  const eng = new PdfEngine(school)
  eng.header('RAPPORT FINANCIER', `${periodLabel} — Année ${CURRENT_YEAR}`)

  const paid = payments.filter(p => p.status === 'paid')
  const totalRev = paid.reduce((s, p) => s + p.amount, 0)
  const totalExp = expenses.reduce((s, e) => s + e.amount, 0)
  const net = totalRev - totalExp
  const pending = payments.filter(p => p.status === 'pending').reduce((s, p) => s + p.amount, 0)

  eng.checkPage(20)
  const statW = CONTENT_W / 4
  const stats: [string, string, [number, number, number]][] = [
    ['Recettes', new Intl.NumberFormat('fr-FR').format(totalRev) + ' FCFA', [22, 163, 74]],
    ['Dépenses', new Intl.NumberFormat('fr-FR').format(totalExp) + ' FCFA', [220, 38, 38]],
    ['Solde net', new Intl.NumberFormat('fr-FR').format(net) + ' FCFA', net >= 0 ? [14, 44, 88] : [220, 38, 38]],
    ['Impayés', new Intl.NumberFormat('fr-FR').format(pending) + ' FCFA', [245, 158, 11]],
  ]
  eng.doc.setFillColor(...eng.lightBg)
  eng.doc.roundedRect(MARGIN, eng.y, CONTENT_W, 16, 2, 2, 'F')
  stats.forEach(([label, value, color], i) => {
    const cx = MARGIN + statW * i + statW / 2
    if (i > 0) { eng.doc.setDrawColor(...eng.lineColor); eng.doc.line(MARGIN + statW * i, eng.y + 2, MARGIN + statW * i, eng.y + 14) }
    eng.doc.setFont('helvetica', 'normal')
    eng.doc.setFontSize(7)
    eng.doc.setTextColor(110, 120, 130)
    eng.doc.text(label, cx, eng.y + 5, { align: 'center' })
    eng.doc.setFont('helvetica', 'bold')
    eng.doc.setFontSize(9)
    eng.doc.setTextColor(...color)
    eng.doc.text(value, cx, eng.y + 11, { align: 'center' })
  })
  eng.y += 20

  eng.sectionTitle('Recettes par type de frais')
  const feeMap: Record<string, number> = {}
  paid.forEach(p => { feeMap[p.fee_type] = (feeMap[p.fee_type] || 0) + p.amount })
  eng.table(['Type de frais', 'Montant', 'Transactions'], Object.entries(feeMap).map(([k, v]) => [k, new Intl.NumberFormat('fr-FR').format(v) + ' FCFA', String(paid.filter(p => p.fee_type === k).length)]), [80, 60, CONTENT_W - 140])

  eng.sectionTitle('Dépenses par catégorie')
  const expMap: Record<string, number> = {}
  expenses.forEach(e => { expMap[e.category] = (expMap[e.category] || 0) + e.amount })
  eng.table(['Catégorie', 'Montant', 'Transactions'], Object.entries(expMap).map(([k, v]) => [k, new Intl.NumberFormat('fr-FR').format(v) + ' FCFA', String(expenses.filter(e => e.category === k).length)]), [80, 60, CONTENT_W - 140])

  eng.signatures(['Le Comptable', 'Le Directeur'])
  eng.save(`rapport_financier_${periodLabel.replace(/\s/g, '')}.pdf`)
}

export { exportToExcel } from './exports'
