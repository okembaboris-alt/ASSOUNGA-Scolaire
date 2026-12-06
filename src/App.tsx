import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Landing from './pages/Landing'
import Login from './pages/Login'
import AppLayout from './pages/AppLayout'
import ParentLayout from './pages/ParentLayout'
import ParentLogin from './pages/ParentLogin'
import ParentDashboard from './pages/ParentDashboard'
import ParentChildProfile from './pages/ParentChildProfile'
import ParentGrades from './pages/ParentGrades'
import ParentAttendance from './pages/ParentAttendance'
import ParentSchedule from './pages/ParentSchedule'
import ParentFinance from './pages/ParentFinance'
import ParentDocuments from './pages/ParentDocuments'
import ParentNotifications from './pages/ParentNotifications'
import ParentMessages from './pages/ParentMessages'
import ParentAppointments from './pages/ParentAppointments'
import ParentAnnouncements from './pages/ParentAnnouncements'
import ParentProfile from './pages/ParentProfile'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Payments from './pages/Payments'
import Attendance from './pages/Attendance'
import Grades from './pages/Grades'
import Reports from './pages/Reports'
import Teachers from './pages/Teachers'
import Schedule from './pages/Schedule'
import Members from './pages/Members'
import Messages from './pages/Messages'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import PremiumAccess from './pages/PremiumAccess'
import Transport from './pages/Transport'
import Canteen from './pages/Canteen'
import Expenses from './pages/Expenses'
import SchoolCards from './pages/SchoolCards'
import Enrollments from './pages/Enrollments'
import Classes from './pages/Classes'
import ClassSubjects from './pages/ClassSubjects'
import FinancialReport from './pages/FinancialReport'
import GlobalResults from './pages/GlobalResults'
import HigherDashboard from './pages/HigherDashboard'
import HigherYears from './pages/HigherYears'
import HigherPrograms from './pages/HigherPrograms'
import HigherStudents from './pages/HigherStudents'
import HigherUnits from './pages/HigherUnits'
import HigherGrades from './pages/HigherGrades'
import HigherTranscripts from './pages/HigherTranscripts'
import HigherFinance from './pages/HigherFinance'
import HigherAttendance from './pages/HigherAttendance'
import HigherTimetable from './pages/HigherTimetable'
import HigherInternships from './pages/HigherInternships'
import HigherTheses from './pages/HigherTheses'
import HigherDiplomas from './pages/HigherDiplomas'
import HigherSettings from './pages/HigherSettings'
import HigherCycles from './pages/HigherCycles'
import HigherSemesters from './pages/HigherSemesters'
import HigherRooms from './pages/HigherRooms'
import HigherAssignments from './pages/HigherAssignments'
import HigherRetakes from './pages/HigherRetakes'
import HigherEnrollments from './pages/HigherEnrollments'
import LessonLog from './pages/LessonLog'
import Assignments from './pages/Assignments'
import Competencies from './pages/Competencies'
import StudentTracking from './pages/StudentTracking'
import Discipline from './pages/Discipline'
import ClassCouncil from './pages/ClassCouncil'
import Guardians from './pages/Guardians'
import Transfers from './pages/Transfers'
import FeeTypes from './pages/FeeTypes'
import Invoices from './pages/Invoices'
import UnpaidBalances from './pages/UnpaidBalances'
import Library from './pages/Library'
import Infirmary from './pages/Infirmary'
import Supplies from './pages/Supplies'
import Activities from './pages/Activities'
import Documents from './pages/Documents'
import DocumentTemplates from './pages/DocumentTemplates'
import TeacherSchedule from './pages/TeacherSchedule'
import TeacherAttendancePage from './pages/TeacherAttendance'
import TeacherPayroll from './pages/TeacherPayroll'
import { Loader2 } from 'lucide-react'

function Protected({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
  if (!session) return <Navigate to="/login" replace />
  return <AppLayout>{children}</AppLayout>
}

function PremiumProtected({ children }: { children: React.ReactNode }) {
  const { session, loading, isPremium } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
  if (!session) return <Navigate to="/login" replace />
  if (!isPremium) return <PremiumAccess />
  return <AppLayout>{children}</AppLayout>
}

function ParentProtected({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
  if (!session) return <Navigate to="/parent/login" replace />
  return <ParentLayout>{children}</ParentLayout>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<Protected><Dashboard /></Protected>} />
      <Route path="/app/students" element={<Protected><Students /></Protected>} />
      <Route path="/app/payments" element={<Protected><Payments /></Protected>} />
      <Route path="/app/attendance" element={<Protected><Attendance /></Protected>} />
      <Route path="/app/grades" element={<Protected><Grades /></Protected>} />
      <Route path="/app/reports" element={<Protected><Reports /></Protected>} />
      <Route path="/app/teachers" element={<Protected><Teachers /></Protected>} />
      <Route path="/app/schedule" element={<Protected><Schedule /></Protected>} />
      <Route path="/app/members" element={<Protected><Members /></Protected>} />
      <Route path="/app/messages" element={<Protected><Messages /></Protected>} />
      <Route path="/app/profile" element={<Protected><Profile /></Protected>} />
      <Route path="/app/settings" element={<Protected><Settings /></Protected>} />
      <Route path="/app/transport" element={<Protected><Transport /></Protected>} />
      <Route path="/app/canteen" element={<Protected><Canteen /></Protected>} />
      <Route path="/app/expenses" element={<Protected><Expenses /></Protected>} />
      <Route path="/app/cards" element={<Protected><SchoolCards /></Protected>} />
      <Route path="/app/enrollments" element={<Protected><Enrollments /></Protected>} />
      <Route path="/app/classes" element={<Protected><Classes /></Protected>} />
      <Route path="/app/classes/:classId/subjects" element={<Protected><ClassSubjects /></Protected>} />
      <Route path="/app/financial-report" element={<Protected><FinancialReport /></Protected>} />
      <Route path="/app/global-results" element={<Protected><GlobalResults /></Protected>} />
      <Route path="/app/lesson-log" element={<Protected><LessonLog /></Protected>} />
      <Route path="/app/assignments" element={<Protected><Assignments /></Protected>} />
      <Route path="/app/competencies" element={<Protected><Competencies /></Protected>} />
      <Route path="/app/tracking" element={<Protected><StudentTracking /></Protected>} />
      <Route path="/app/discipline" element={<Protected><Discipline /></Protected>} />
      <Route path="/app/council" element={<Protected><ClassCouncil /></Protected>} />
      <Route path="/app/guardians" element={<Protected><Guardians /></Protected>} />
      <Route path="/app/transfers" element={<Protected><Transfers /></Protected>} />
      <Route path="/app/fee-types" element={<Protected><FeeTypes /></Protected>} />
      <Route path="/app/invoices" element={<Protected><Invoices /></Protected>} />
      <Route path="/app/unpaid" element={<Protected><UnpaidBalances /></Protected>} />
      <Route path="/app/library" element={<Protected><Library /></Protected>} />
      <Route path="/app/infirmary" element={<Protected><Infirmary /></Protected>} />
      <Route path="/app/supplies" element={<Protected><Supplies /></Protected>} />
      <Route path="/app/activities" element={<Protected><Activities /></Protected>} />
      <Route path="/app/documents" element={<Protected><Documents /></Protected>} />
      <Route path="/app/doc-templates" element={<Protected><DocumentTemplates /></Protected>} />
      <Route path="/app/teacher-schedule" element={<Protected><TeacherSchedule /></Protected>} />
      <Route path="/app/teacher-attendance" element={<Protected><TeacherAttendancePage /></Protected>} />
      <Route path="/app/teacher-payroll" element={<Protected><TeacherPayroll /></Protected>} />
      <Route path="/app/higher" element={<PremiumProtected><HigherDashboard /></PremiumProtected>} />
      <Route path="/app/higher/years" element={<PremiumProtected><HigherYears /></PremiumProtected>} />
      <Route path="/app/higher/programs" element={<PremiumProtected><HigherPrograms /></PremiumProtected>} />
      <Route path="/app/higher/students" element={<PremiumProtected><HigherStudents /></PremiumProtected>} />
      <Route path="/app/higher/units" element={<PremiumProtected><HigherUnits /></PremiumProtected>} />
      <Route path="/app/higher/grades" element={<PremiumProtected><HigherGrades /></PremiumProtected>} />
      <Route path="/app/higher/transcripts" element={<PremiumProtected><HigherTranscripts /></PremiumProtected>} />
      <Route path="/app/higher/finance" element={<PremiumProtected><HigherFinance /></PremiumProtected>} />
      <Route path="/app/higher/attendance" element={<PremiumProtected><HigherAttendance /></PremiumProtected>} />
      <Route path="/app/higher/timetable" element={<PremiumProtected><HigherTimetable /></PremiumProtected>} />
      <Route path="/app/higher/internships" element={<PremiumProtected><HigherInternships /></PremiumProtected>} />
      <Route path="/app/higher/theses" element={<PremiumProtected><HigherTheses /></PremiumProtected>} />
      <Route path="/app/higher/diplomas" element={<PremiumProtected><HigherDiplomas /></PremiumProtected>} />
      <Route path="/app/higher/settings" element={<PremiumProtected><HigherSettings /></PremiumProtected>} />
      <Route path="/app/higher/cycles" element={<PremiumProtected><HigherCycles /></PremiumProtected>} />
      <Route path="/app/higher/semesters" element={<PremiumProtected><HigherSemesters /></PremiumProtected>} />
      <Route path="/app/higher/rooms" element={<PremiumProtected><HigherRooms /></PremiumProtected>} />
      <Route path="/app/higher/assignments" element={<PremiumProtected><HigherAssignments /></PremiumProtected>} />
      <Route path="/app/higher/retakes" element={<PremiumProtected><HigherRetakes /></PremiumProtected>} />
      <Route path="/app/higher/enrollments" element={<PremiumProtected><HigherEnrollments /></PremiumProtected>} />
      <Route path="/parent/login" element={<ParentLogin />} />
      <Route path="/parent" element={<ParentProtected><ParentDashboard /></ParentProtected>} />
      <Route path="/parent/child" element={<ParentProtected><ParentChildProfile /></ParentProtected>} />
      <Route path="/parent/grades" element={<ParentProtected><ParentGrades /></ParentProtected>} />
      <Route path="/parent/attendance" element={<ParentProtected><ParentAttendance /></ParentProtected>} />
      <Route path="/parent/schedule" element={<ParentProtected><ParentSchedule /></ParentProtected>} />
      <Route path="/parent/finance" element={<ParentProtected><ParentFinance /></ParentProtected>} />
      <Route path="/parent/documents" element={<ParentProtected><ParentDocuments /></ParentProtected>} />
      <Route path="/parent/appointments" element={<ParentProtected><ParentAppointments /></ParentProtected>} />
      <Route path="/parent/announcements" element={<ParentProtected><ParentAnnouncements /></ParentProtected>} />
      <Route path="/parent/notifications" element={<ParentProtected><ParentNotifications /></ParentProtected>} />
      <Route path="/parent/messages" element={<ParentProtected><ParentMessages /></ParentProtected>} />
      <Route path="/parent/profile" element={<ParentProtected><ParentProfile /></ParentProtected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
