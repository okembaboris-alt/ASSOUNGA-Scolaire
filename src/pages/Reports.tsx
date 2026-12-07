import { useEffect, useMemo, useState } from 'react'
import { Printer, FileText, Loader2, QrCode, Download, FileSpreadsheet } from 'lucide-react'
import QRCode from 'qrcode'
import { supabase, School, Student, Grade, Attendance, Subject, SchoolClass, ClassSubject, PedagogicalSettings } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatGrade, appreciation, subjectAverage20, generalAverage20, type GradeRow, type FormulaConfig } from '../lib/grades'
import { exportToExcel } from '../lib/exports'
import { generateBulletinPDF, type SchoolInfo, type StudentInfo } from '../lib/pdfDocuments'
import { getLogoUrl } from '../lib/logo'

const periods = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'Semestre 1', 'Semestre 2']

type SubjectRow = { subject: string; avg: number; coef: number; points: number; grades: Grade[] }

const subjectAppreciation = (avg: number): string => {
  if (avg >= 16) return 'Excellent'
  if (avg >= 14) return 'Très bien'
  if (avg >= 12) return 'Bien'
  if (avg >= 10) return 'Assez bien'
  if (avg >= 8) return 'Insuffisant'
  return 'Faible'
}

const CURRENT_YEAR = '2026-2027'

export default function Reports() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [subjectList, setSubjectList] = useState<Subject[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([])
  const [pedagoSettings, setPedagoSettings] = useState<PedagogicalSettings | null>(null)
  const [period, setPeriod] = useState('Trimestre 1')
  const [studentId, setStudentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [qr, setQr] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      const logo = await getLogoUrl((s as School).logo_path)
      setLogoUrl(logo)
      const [st, gr, att, sub, cls, cs, ps] = await Promise.all([
        supabase.from('students').select('*').eq('school_id', s.id).eq('status', 'active').order('last_name'),
        supabase.from('grades').select('*').eq('school_id', s.id),
        supabase.from('attendance').select('*').eq('school_id', s.id),
        supabase.from('subjects').select('*').eq('school_id', s.id).order('name'),
        supabase.from('classes').select('*').eq('school_id', s.id).order('name'),
        supabase.from('class_subjects').select('*').eq('school_id', s.id).eq('academic_year', CURRENT_YEAR),
        supabase.from('pedagogical_settings').select('*').eq('school_id', s.id).eq('academic_year', CURRENT_YEAR).is('class_name', null).is('level_name', null).maybeSingle(),
      ])
      setStudents(st.data as Student[])
      setGrades(gr.data as Grade[])
      setAttendance(att.data as Attendance[])
      setSubjectList(sub.data as Subject[])
      setClasses(cls.data as SchoolClass[])
      setClassSubjects(cs.data as ClassSubject[] ?? [])
      setPedagoSettings(ps.data as PedagogicalSettings | null)
      if (st.data && st.data[0]) setStudentId(st.data[0].id)
      setLoading(false)
    })()
  }, [user])

  const student = students.find(s => s.id === studentId)
  const studentGrades = grades.filter(g => g.student_id === studentId && g.period_name === period)

  const formulaConfig: FormulaConfig = useMemo(() => ({
    formula_type: pedagoSettings?.formula_type ?? 'simple',
    devoir_pct: pedagoSettings?.devoir_pct ?? 40,
    composition_pct: pedagoSettings?.composition_pct ?? 60,
    absence_behavior: pedagoSettings?.absence_behavior ?? 'skip',
  }), [pedagoSettings])

  const getCoef = (studentRecord: Student, subjectName: string): number => {
    const cls = classes.find(c => c.name === studentRecord.class_name)
    if (!cls) return 1
    const subj = subjectList.find(s => s.name === subjectName)
    if (!subj) return 1
    const cs = classSubjects.find(cs => cs.class_id === cls.id && cs.subject_id === subj.id)
    return cs ? Number(cs.coefficient) : 1
  }

  const subjectRows: SubjectRow[] = useMemo(() => {
    const map = new Map<string, SubjectRow>()
    studentGrades.forEach(g => {
      const cur = map.get(g.subject_name) ?? { subject: g.subject_name, avg: 0, coef: 0, points: 0, grades: [] }
      cur.grades.push(g)
      map.set(g.subject_name, cur)
    })
    return Array.from(map.values()).map(r => {
      const rows: GradeRow[] = r.grades.map(g => ({
        score: g.score, max_score: g.max_score, coefficient: g.coefficient,
        assessment_type: g.assessment_type || (g.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'),
        is_absent: g.is_absent, is_exempt: g.is_exempt, not_graded: g.not_graded,
      }))
      const coef = student ? getCoef(student, r.subject) : r.grades[0]?.coefficient ?? 1
      const avg = subjectAverage20(rows, formulaConfig)
      return { ...r, avg, coef, points: avg * coef }
    })
  }, [studentGrades, formulaConfig, student, classes, subjectList, classSubjects])

  const generalAvg = generalAverage20(subjectRows.map(s => ({ avg: s.avg, coef: s.coef })))
  const totalCoef = subjectRows.reduce((s, r) => s + r.coef, 0)
  const totalPoints = subjectRows.reduce((s, r) => s + r.points, 0)
  const ap = appreciation(generalAvg)

  const classSize = students.filter(s => s.class_name === student?.class_name).length
  const classAverages = students.map(st => {
    const sg = grades.filter(g => g.student_id === st.id && g.period_name === period && g.academic_year === CURRENT_YEAR)
    const subjMap = new Map<string, GradeRow[]>()
    sg.forEach(g => {
      const rows = subjMap.get(g.subject_name) ?? []
      rows.push({ score: g.score, max_score: g.max_score, coefficient: g.coefficient, assessment_type: g.assessment_type || (g.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'), is_absent: g.is_absent, is_exempt: g.is_exempt, not_graded: g.not_graded })
      subjMap.set(g.subject_name, rows)
    })
    const subjAvgs = Array.from(subjMap.entries()).map(([name, rows]) => ({ avg: subjectAverage20(rows, formulaConfig), coef: getCoef(st, name) }))
    return generalAverage20(subjAvgs)
  }).sort((a, b) => b - a)
  const rank = classAverages.findIndex(a => Math.abs(a - generalAvg) < 0.001) + 1 || 0
  const studentAbsences = attendance.filter(a => a.student_id === studentId && a.status === 'absent').length

  useEffect(() => {
    if (!student || !school) return
    const payload = JSON.stringify({ school: school.short_name || school.name, student: student.registration_number, period, avg: formatGrade(generalAvg) })
    QRCode.toDataURL(payload, { width: 160, margin: 1 }).then(setQr).catch(() => setQr(''))
  }, [student, school, period, generalAvg])

  const print = () => window.print()

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement...</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d’abord votre établissement.</p></div>

  const lvl = student?.level_name?.toLowerCase() ?? ''
  const levelLabel = lvl.includes('maternelle') ? 'MATERNELLE' : lvl.includes('primaire') ? 'PRIMAIRE' : lvl.includes('college') ? 'COLLEGE' : lvl.includes('lycee') ? 'LYCEE' : lvl.includes('superieur') || lvl.includes('supérieur') ? 'SUPERIEUR' : 'COLLEGE'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Bulletins</h1>
          <p className="text-slate-500 text-sm">Générez un bulletin imprimable par élève et par période.</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select className="input w-auto" value={studentId} onChange={e => setStudentId(e.target.value)}>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} - {s.class_name}</option>)}
          </select>
          <select className="input w-auto" value={period} onChange={e => setPeriod(e.target.value)}>
            {periods.map(p => <option key={p}>{p}</option>)}
          </select>
          <button onClick={print} className="btn-primary"><Printer className="w-4 h-4" /> Imprimer</button>
          {student && <button onClick={() => {
            const schoolInfo: SchoolInfo = {
              name: school.name, short_name: school.short_name, address: school.address,
              city: school.city, country: school.country, phone: school.phone, email: school.email,
              primary_color: school.primary_color, secondary_color: school.secondary_color,
              logoDataUrl: logoUrl ?? null,
            }
            const studentInfo: StudentInfo = {
              first_name: student.first_name, last_name: student.last_name,
              registration_number: student.registration_number, birth_date: student.birth_date,
              class_name: student.class_name, level_name: student.level_name,
              gender: student.gender, guardian_name: student.guardian_name,
              guardian_phone: student.guardian_phone, photo_url: student.photo_url, status: student.status,
            }
            generateBulletinPDF(schoolInfo, studentInfo, period, grades, attendance, students.map(s => ({
              first_name: s.first_name, last_name: s.last_name, registration_number: s.registration_number,
              birth_date: s.birth_date, class_name: s.class_name, level_name: s.level_name,
              gender: s.gender, guardian_name: s.guardian_name, guardian_phone: s.guardian_phone,
              photo_url: s.photo_url, status: s.status,
            })), classes, subjectList, classSubjects, formulaConfig)
          }} className="btn-ghost"><Download className="w-4 h-4" /> PDF</button>}
          {students.length > 0 && <button onClick={() => exportToExcel('bulletins_' + period, 'Bulletins', students.map(st => { const sg = grades.filter(g => g.student_id === st.id && g.period_name === period && g.academic_year === CURRENT_YEAR); const subjMap = new Map<string, GradeRow[]>(); sg.forEach(g => { const rows = subjMap.get(g.subject_name) ?? []; rows.push({ score: g.score, max_score: g.max_score, coefficient: g.coefficient, assessment_type: g.assessment_type || (g.assessment_name.toLowerCase().includes('composition') ? 'composition' : 'devoir'), is_absent: g.is_absent, is_exempt: g.is_exempt, not_graded: g.not_graded }); subjMap.set(g.subject_name, rows) }); const subjAvgs = Array.from(subjMap.entries()).map(([name, rows]) => ({ avg: subjectAverage20(rows, formulaConfig), coef: getCoef(st, name) })); return { Eleve: `${st.first_name} ${st.last_name}`, Matricule: st.registration_number, Classe: st.class_name, Moyenne: formatGrade(generalAverage20(subjAvgs)) } }))} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Excel</button>}
        </div>
      </div>

      {student && (
        <div className="card p-6 sm:p-8 max-w-3xl mx-auto print:shadow-none print:border-0" id="bulletin">
          <div className="flex items-start justify-between gap-4 pb-5 border-b-2 border-brand-700">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
                {logoUrl ? <img src={logoUrl} alt="logo" className="h-14 w-14 object-contain" /> : <span className="font-display font-bold text-brand-700 text-xl">{(school.short_name || school.name)[0]}</span>}
              </div>
              <div>
                <p className="font-display font-extrabold text-slate-800 text-lg leading-tight">{school.name}</p>
                <p className="text-xs text-slate-500">{school.address || school.city}, {school.country}</p>
                <p className="text-xs text-slate-500">{school.phone ? `Tel. ${school.phone}` : ''} {school.email ? `${school.email}` : ''}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-danger-600 font-bold uppercase tracking-wide">Bulletin de notes - {levelLabel}</p>
              <p className="font-display font-bold text-brand-700">{period}</p>
              <p className="text-xs text-slate-500">Année {new Date().getFullYear()}-{new Date().getFullYear() + 1}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 py-5 text-sm bg-slate-50 rounded-lg px-4">
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Nom et prénoms</span><span className="font-semibold text-slate-800">{student.first_name} {student.last_name}</span></div>
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Classe</span><span className="font-semibold text-slate-800">{student.class_name || '-'}</span></div>
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Matricule</span><span className="font-semibold text-slate-800">{student.registration_number}</span></div>
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Né(e) le</span><span className="font-semibold text-slate-800">{student.birth_date || '-'}</span></div>
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Trimestre</span><span className="font-semibold text-slate-800">{period}</span></div>
            <div className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-400">Effectif classe</span><span className="font-semibold text-slate-800">{classSize}</span></div>
          </div>

          <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden mt-4">
            <thead className="bg-brand-700 text-white text-xs uppercase">
              <tr>
                <th className="text-left px-3 py-2.5 font-semibold">Matière</th>
                <th className="text-right px-3 py-2.5 font-semibold">Note /20</th>
                <th className="text-right px-3 py-2.5 font-semibold">Coef.</th>
                <th className="text-right px-3 py-2.5 font-semibold">Total</th>
                <th className="text-left px-3 py-2.5 font-semibold">Appréciation</th>
              </tr>
            </thead>
            <tbody>
              {subjectRows.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-slate-400 py-6">Aucune note pour {period}.</td></tr>
              ) : subjectRows.map((s, i) => (
                <tr key={s.subject} className={`border-t border-slate-100 ${i % 2 === 0 ? 'bg-slate-50/50' : ''}`}>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{s.subject}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-brand-700">{formatGrade(s.avg)}</td>
                  <td className="px-3 py-2.5 text-right text-slate-500">{formatGrade(s.coef)}</td>
                  <td className="px-3 py-2.5 text-right text-slate-600">{formatGrade(s.points)}</td>
                  <td className="px-3 py-2.5 text-slate-500 italic">{subjectAppreciation(s.avg)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-brand-700 text-white">
                <td className="px-3 py-3 font-bold">Moyenne générale</td>
                <td className="px-3 py-3 text-right font-extrabold">{formatGrade(generalAvg)}</td>
                <td className="px-3 py-3 text-right font-semibold">{formatGrade(totalCoef)}</td>
                <td className="px-3 py-3 text-right font-semibold">{formatGrade(totalPoints)}</td>
                <td className="px-3 py-3 font-semibold">{ap.label}</td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-4 gap-2 mt-4 bg-slate-50 rounded-lg p-4 text-center">
            <div>
              <p className="text-xs text-slate-400">Moyenne générale</p>
              <p className="font-display text-lg font-bold text-slate-800">{formatGrade(generalAvg)}/20</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Rang</p>
              <p className="font-display text-lg font-bold text-slate-800">{rank > 0 ? `${rank}e / ${classSize}` : '-'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Conduite</p>
              <p className="font-display text-lg font-bold text-slate-800">{studentAbsences > 5 ? 'À améliorer' : 'Satisfaisante'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Absences</p>
              <p className="font-display text-lg font-bold text-slate-800">{studentAbsences}</p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-xs text-brand-700 font-bold uppercase tracking-wide">Appréciation générale du conseil de classe</p>
            <p className={`text-sm font-semibold mt-1 ${ap.tone}`}>{ap.label}</p>
            {generalAvg >= 10 ? (
              <p className="text-sm text-danger-600 font-bold mt-1">Décision du conseil de classe : Admis</p>
            ) : (
              <p className="text-sm text-danger-600 font-bold mt-1">Décision du conseil de classe : Conseil de classe</p>
            )}
          </div>

          <div className="flex items-end justify-between mt-6 pt-5 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-8 text-center">
              <div>
                <div className="w-32 border-b border-slate-300 mt-8" />
                <p className="text-xs text-slate-400 mt-1">Le Directeur</p>
              </div>
              <div>
                <div className="w-32 border-b border-slate-300 mt-8" />
                <p className="text-xs text-slate-400 mt-1">Le Professeur Principal</p>
              </div>
              <div>
                <div className="w-32 border-b border-slate-300 mt-8" />
                <p className="text-xs text-slate-400 mt-1">Le Parent / Tuteur</p>
              </div>
            </div>
            {qr && (
              <div className="text-center">
                <img src={qr} alt="QR bulletin" className="w-20 h-20 mx-auto" />
                <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1"><QrCode className="w-3 h-3" /> Verifiable</p>
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-slate-400 mt-6">
            Bulletin généré par ASSOUNGA - Année {new Date().getFullYear()}-{new Date().getFullYear() + 1} - Document officiel de {school.name}.
          </p>
        </div>
      )}

      {!student && studentId && (
        <div className="card p-8 text-center text-slate-400 flex flex-col items-center gap-2">
          <FileText className="w-8 h-8 text-slate-300" />
          <p>Sélectionnez un élève pour générer son bulletin.</p>
        </div>
      )}
    </div>
  )
}
