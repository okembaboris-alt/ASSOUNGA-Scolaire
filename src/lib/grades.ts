export type GradeRow = {
  score: number
  max_score: number
  coefficient: number
  assessment_type?: string
  is_absent?: boolean
  is_exempt?: boolean
  not_graded?: boolean
}

export const gradePoints20 = (score: number, max: number) => (max > 0 ? (score / max) * 20 : 0)

/**
 * Average of all "devoir" evaluations (assessment_type = 'devoir').
 * Absent students: score counted as 0 if absence_behavior='zero', skipped if 'skip'.
 * Exempt / not_graded students are always skipped.
 */
export const devoirAverage20 = (rows: GradeRow[], absenceBehavior: 'zero' | 'skip' = 'skip'): number => {
  const devoirs = rows.filter(r => r.assessment_type !== 'composition' && !r.is_exempt && !r.not_graded)
  const valid = devoirs.filter(r => !r.is_absent || absenceBehavior === 'zero')
  if (valid.length === 0) return 0
  const sum = valid.reduce((s, r) => s + gradePoints20(r.score, r.max_score), 0)
  return sum / valid.length
}

/**
 * Composition score on /20 (first composition found).
 */
export const compositionScore20 = (rows: GradeRow[]): number | null => {
  const comp = rows.find(r => r.assessment_type === 'composition' && !r.is_exempt && !r.not_graded && !r.is_absent)
  if (!comp) return null
  return gradePoints20(comp.score, comp.max_score)
}

export type FormulaConfig = {
  formula_type: 'simple' | 'weighted'
  devoir_pct: number
  composition_pct: number
  absence_behavior: 'zero' | 'skip'
}

/**
 * Subject average using either simple (devoirs+comp)/2 or weighted formula.
 */
export const subjectAverage20 = (rows: GradeRow[], config: FormulaConfig): number => {
  const devAvg = devoirAverage20(rows, config.absence_behavior)
  const compScore = compositionScore20(rows)

  if (compScore === null) return devAvg
  if (rows.filter(r => r.assessment_type !== 'composition' && !r.is_exempt && !r.not_graded && (!r.is_absent || config.absence_behavior === 'zero')).length === 0) {
    return compScore
  }

  if (config.formula_type === 'weighted') {
    return (devAvg * config.devoir_pct + compScore * config.composition_pct) / 100
  }
  return (devAvg + compScore) / 2
}

/**
 * Weighted average across all subjects for a period.
 * Each subject contributes: subjectAverage * coefficient, summed then divided by total coefficients.
 */
export const generalAverage20 = (
  subjects: { avg: number; coef: number }[]
): number => {
  const totalCoef = subjects.reduce((s, r) => s + r.coef, 0)
  if (totalCoef === 0) return 0
  const totalPoints = subjects.reduce((s, r) => s + r.avg * r.coef, 0)
  return totalPoints / totalCoef
}

/**
 * Legacy weightedAverage20 - kept for backward compat with Reports.
 */
export const weightedAverage20 = (rows: { score: number; max_score: number; coefficient: number }[]) => {
  if (rows.length === 0) return 0
  const totalWeight = rows.reduce((s, r) => s + (r.coefficient || 0), 0)
  if (totalWeight === 0) return 0
  const totalPoints = rows.reduce((s, r) => s + gradePoints20(r.score, r.max_score) * (r.coefficient || 0), 0)
  return totalPoints / totalWeight
}

export const formatGrade = (n: number) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export const appreciation = (avg: number): { label: string; tone: string } => {
  if (avg >= 16) return { label: 'Excellent', tone: 'text-emerald-600' }
  if (avg >= 14) return { label: 'Très bien', tone: 'text-emerald-600' }
  if (avg >= 12) return { label: 'Bien', tone: 'text-brand-600' }
  if (avg >= 10) return { label: 'Assez bien', tone: 'text-amber-600' }
  if (avg >= 8) return { label: 'Insuffisant', tone: 'text-orange-600' }
  return { label: 'Faible', tone: 'text-rose-600' }
}
