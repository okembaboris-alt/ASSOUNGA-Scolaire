import { useEffect, useState } from 'react'
import { FileText, Download, Loader2, Users, Wallet, BarChart3, IdCard, ScrollText, Award, Printer, CalendarCheck, GraduationCap } from 'lucide-react'
import { supabase, School, Student, Grade, Attendance, Payment, Expense, Subject, SchoolClass, ClassSubject, PedagogicalSettings } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getLogoUrl } from '../lib/logo'
import { formatXAF } from '../lib/format'
import { subjectAverage20, generalAverage20, type GradeRow, type FormulaConfig } from '../lib/grades'
import {
  generateBulletinPDF, generateReceiptPDF, generateEnrollmentFormPDF,
  generateCertificatePDF, generateTranscriptPDF, generateSchoolCardPDF,
  generateStudentListPDF, generateAttendanceSheetPDF, generateFinancialReportPDF,
  type SchoolInfo, type StudentInfo,
} from '../lib/pdfDocuments'

const CURRENT_YEAR = '2026-2027'
const periods = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'Semestre 1', 'Semestre 2']

type DocType = 'bulletin' | 'receipt' | 'enrollment' | 'certificate' | 'transcript' | 'card' | 'list' | 'attendance' | 'financial'

const docCards: { type: DocType; label: string; desc: string; icon: any; color: string }[] = [
  { type: 'bulletin', label: 'Bulletin scolaire', desc: 'Bulletin de notes par élève et période', icon: FileText, color: 'bg-brand-50 text-brand-600' },
  { type: 'receipt', label: 'Reçu de paiement', desc: 'Reçu officiel pour un paiement', icon: Wallet, color: 'bg-success-50 text-success-600' },
  { type: 'enrollment', label: "Fiche d'inscription", desc: "Fiche d'inscription d'un élève", icon: GraduationCap, color: 'bg-info-50 text-info-600' },
  { type: 'certificate', label: 'Certificat de scolarité', desc: 'Certificat officiel de scolarité', icon: Award, color: 'bg-warning-50 text-warning-600' },
  { type: 'transcript', label: 'Relevé de notes', desc: 'Relevé détaillé par période', icon: ScrollText, color: 'bg-brand-50 text-brand-600' },
  { type: 'card', label: 'Carte scolaire', desc: 'Carte scolaire PVC recto-verso', icon: IdCard, color: 'bg-accent-50 text-accent-600' },
  { type: 'list', label: 'Liste des élèves', desc: 'Liste imprimable par classe', icon: Users, color: 'bg-info-50 text-info-600' },
  { type: 'attendance', label: 'Feuille de présence', desc: 'Feuille de présence par classe', icon: CalendarCheck, color: 'bg-success-50 text-success-600' },
  { type: 'financial', label: 'Rapport financier', desc: 'Rapport recettes / dépenses', icon: BarChart3, color: 'bg-danger-50 text-danger-600' },
]

export default function Documents() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [subjectList, setSubjectList] = useState<Subject[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([])
  const [pedagoSettings, setPedagoSettings] = useState<PedagogicalSettings | null>(null)
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState<DocType | null>(null)

  const [selectedDoc, setSelectedDoc] = useState<DocType | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [selectedPeriod, setSelectedPeriod] = useState('Trimestre 1')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedPaymentId, setSelectedPaymentId] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [sheetDate, setSheetDate] = useState(new Date().toISOString().slice(0, 10))

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      if (!s) { setLoading(false); return }
      const sc = s as School
      if (sc.logo_path) {
        const url = await getLogoUrl(sc.logo_path)
        try {
          if (!url) throw new Error('no url')
          const res = await fetch(url)
          const blob = await res.blob()
          const reader = new FileReader()
          const dataUrl: string = await new Promise(r => { reader.onload = () => r(reader.result as string); reader.readAsDataURL(blob) })
          setLogoDataUrl(dataUrl)
        } catch { setLogoDataUrl(null) }
      }
      const [st, gr, att, pay, exp, sub, cls, cs, ps] = await Promise.all([
        supabase.from('students').select('*').eq('school_id', sc.id).eq('status', 'active').order('last_name'),
        supabase.from('grades').select('*').eq('school_id', sc.id),
        supabase.from('attendance').select('*').eq('school_id', sc.id),
        supabase.from('payments').select('*').eq('school_id', sc.id).order('paid_at', { ascending: false }).limit(50),
        supabase.from('expenses').select('*').eq('school_id', sc.id),
        supabase.from('subjects').select('*').eq('school_id', sc.id).order('name'),
        supabase.from('classes').select('*').eq('school_id', sc.id).order('name'),
        supabase.from('class_subjects').select('*').eq('school_id', sc.id).eq('academic_year', CURRENT_YEAR),
        supabase.from('pedagogical_settings').select('*').eq('school_id', sc.id).eq('academic_year', CURRENT_YEAR).is('class_name', null).is('level_name', null).maybeSingle(),
      ])
      setStudents(st.data as Student[])
      setGrades(gr.data as Grade[])
      setAttendance(att.data as Attendance[])
      setPayments(pay.data as Payment[])
      setExpenses(exp.data as Expense[])
      setSubjectList(sub.data as Subject[])
      setClasses(cls.data as SchoolClass[])
      setClassSubjects(cs.data as ClassSubject[] ?? [])
      setPedagoSettings(ps.data as PedagogicalSettings | null)
      if (st.data && st.data[0]) setSelectedStudentId(st.data[0].id)
      setLoading(false)
    })()
  }, [user])

  const schoolInfo: SchoolInfo | null = school ? {
    name: school.name, short_name: school.short_name, address: school.address,
    city: school.city, country: school.country, phone: school.phone, email: school.email,
    primary_color: school.primary_color, secondary_color: school.secondary_color,
    logoDataUrl,
  } : null

  const formulaConfig: FormulaConfig = {
    formula_type: pedagoSettings?.formula_type ?? 'simple',
    devoir_pct: pedagoSettings?.devoir_pct ?? 40,
    composition_pct: pedagoSettings?.composition_pct ?? 60,
    absence_behavior: pedagoSettings?.absence_behavior ?? 'skip',
  }

  const toStudentInfo = (s: Student): StudentInfo => ({
    first_name: s.first_name, last_name: s.last_name, registration_number: s.registration_number,
    birth_date: s.birth_date, class_name: s.class_name, level_name: s.level_name,
    gender: s.gender, guardian_name: s.guardian_name, guardian_phone: s.guardian_phone,
    photo_url: s.photo_url, status: s.status,
  })

  const generate = async () => {
    if (!schoolInfo || !selectedDoc) return
    setGenerating(selectedDoc)
    try {
      const student = students.find(s => s.id === selectedStudentId)
      const studentInfo = student ? toStudentInfo(student) : null

      switch (selectedDoc) {
        case 'bulletin':
          if (studentInfo) generateBulletinPDF(schoolInfo, studentInfo, selectedPeriod, grades, attendance, students.map(toStudentInfo), classes, subjectList, classSubjects, formulaConfig)
          break
        case 'receipt':
          const pay = payments.find(p => p.id === selectedPaymentId)
          const payStudent = pay?.student_id ? students.find(s => s.id === pay.student_id) : null
          if (pay) generateReceiptPDF(schoolInfo, pay, payStudent ? toStudentInfo(payStudent) : null)
          break
        case 'enrollment':
          if (studentInfo) generateEnrollmentFormPDF(schoolInfo, studentInfo)
          break
        case 'certificate':
          if (studentInfo) {
            const docNum = `CERT-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`
            generateCertificatePDF(schoolInfo, studentInfo, docNum)
          }
          break
        case 'transcript':
          if (studentInfo) generateTranscriptPDF(schoolInfo, studentInfo, selectedPeriod, grades, classes, subjectList, classSubjects, formulaConfig)
          break
        case 'card':
          if (studentInfo) generateSchoolCardPDF(schoolInfo, studentInfo)
          break
        case 'list':
          generateStudentListPDF(schoolInfo, students.map(toStudentInfo), selectedClass || undefined)
          break
        case 'attendance':
          const classStudents = students.filter(s => s.class_name === selectedClass)
          generateAttendanceSheetPDF(schoolInfo, selectedClass, selectedSubject, teacherName, sheetDate, classStudents.map(toStudentInfo))
          break
        case 'financial':
          generateFinancialReportPDF(schoolInfo, payments, expenses, selectedPeriod)
          break
      }
    } catch (e) { console.error(e) }
    setGenerating(null)
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div>
        <span className="page-kicker">Administration</span>
        <h1 className="page-heading mt-0.5">Documents administratifs</h1>
        <p className="text-slate-500 text-sm mt-1">Générez des documents PDF professionnels pour {school.name}</p>
      </div>

      {!selectedDoc ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {docCards.map(card => (
            <button key={card.type} onClick={() => { setSelectedDoc(card.type); setSelectedStudentId(students[0]?.id || ''); setSelectedPaymentId(payments[0]?.id || ''); setSelectedClass(classes[0]?.name || ''); setSelectedSubject(subjectList[0]?.name || '') }}
              className="card p-5 text-left hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card transition group cursor-pointer">
              <div className={`w-11 h-11 rounded-xl ${card.color} flex items-center justify-center mb-3 group-hover:scale-105 transition`}>
                <card.icon className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-slate-800">{card.label}</p>
              <p className="text-xs text-slate-400 mt-1">{card.desc}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="card p-6 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${docCards.find(d => d.type === selectedDoc)?.color} flex items-center justify-center`}>
                {(() => { const Icon = docCards.find(d => d.type === selectedDoc)?.icon; return Icon ? <Icon className="w-5 h-5" /> : null })()}
              </div>
              <div>
                <p className="font-display font-semibold text-slate-800">{docCards.find(d => d.type === selectedDoc)?.label}</p>
                <p className="text-xs text-slate-400">{docCards.find(d => d.type === selectedDoc)?.desc}</p>
              </div>
            </div>
            <button onClick={() => setSelectedDoc(null)} className="text-sm text-slate-500 hover:text-slate-700">← Retour</button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {['bulletin', 'enrollment', 'certificate', 'transcript', 'card'].includes(selectedDoc) && (
              <div className="sm:col-span-2">
                <label className="label">Élève *</label>
                <select className="input" value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                  <option value="">— Choisir —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.last_name} {s.first_name} ({s.class_name})</option>)}
                </select>
              </div>
            )}
            {['bulletin', 'transcript'].includes(selectedDoc) && (
              <div>
                <label className="label">Période</label>
                <select className="input" value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
                  {periods.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            )}
            {selectedDoc === 'receipt' && (
              <div className="sm:col-span-2">
                <label className="label">Paiement *</label>
                <select className="input" value={selectedPaymentId} onChange={e => setSelectedPaymentId(e.target.value)}>
                  <option value="">— Choisir —</option>
                  {payments.map(p => <option key={p.id} value={p.id}>{p.reference} — {p.payer_name} — {formatXAF(p.amount)}</option>)}
                </select>
              </div>
            )}
            {['list', 'attendance'].includes(selectedDoc) && (
              <div>
                <label className="label">Classe</label>
                <select className="input" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
                  <option value="">Toutes les classes</option>
                  {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
            )}
            {selectedDoc === 'attendance' && (
              <>
                <div>
                  <label className="label">Matière</label>
                  <select className="input" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                    <option value="">— Choisir —</option>
                    {subjectList.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Enseignant</label>
                  <input className="input" value={teacherName} onChange={e => setTeacherName(e.target.value)} placeholder="Nom de l'enseignant" />
                </div>
                <div>
                  <label className="label">Date</label>
                  <input type="date" className="input" value={sheetDate} onChange={e => setSheetDate(e.target.value)} />
                </div>
              </>
            )}
            {selectedDoc === 'financial' && (
              <div className="sm:col-span-2">
                <label className="label">Période</label>
                <select className="input" value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
                  <option value="Année en cours">Année en cours</option>
                  <option value="Trimestre en cours">Trimestre en cours</option>
                  <option value="Mois en cours">Mois en cours</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button onClick={() => setSelectedDoc(null)} className="btn-ghost">Annuler</button>
            <button onClick={generate} disabled={generating !== null || (!selectedStudentId && ['bulletin', 'enrollment', 'certificate', 'transcript', 'card'].includes(selectedDoc)) || (!selectedPaymentId && selectedDoc === 'receipt')}
              className="btn-primary">
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Générer le PDF
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
