import { useState, useEffect } from 'react'
import { supabase, School, Student, Grade, Attendance, Payment, ParentStudentLink, ParentNotification } from './supabase'
import { useAuth } from './auth'
import { generalAverage20 } from './grades'

const CURRENT_YEAR = '2026-2027'

export type ChildData = {
  student: Student
  grades: Grade[]
  attendance: Attendance[]
  payments: Payment[]
}

export function useParentData() {
  const { user, school } = useAuth()
  const [links, setLinks] = useState<ParentStudentLink[]>([])
  const [children, setChildren] = useState<Student[]>([])
  const [selectedChildId, setSelectedChildId] = useState<string>('')
  const [childData, setChildData] = useState<ChildData | null>(null)
  const [notifications, setNotifications] = useState<ParentNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: l } = await supabase
        .from('parent_student_links')
        .select('*')
        .eq('parent_user_id', user.id)
      if (!l || l.length === 0) { setLoading(false); return }
      setLinks(l as ParentStudentLink[])

      const studentIds = l.map(x => x.student_id)
      const { data: sts } = await supabase
        .from('students')
        .select('*')
        .in('id', studentIds)
        .eq('status', 'active')
      const studentsList = (sts ?? []) as Student[]
      setChildren(studentsList)
      if (studentsList.length > 0) setSelectedChildId(studentsList[0].id)

      const { data: notifs } = await supabase
        .from('parent_notifications')
        .select('*')
        .eq('parent_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      setNotifications((notifs ?? []) as ParentNotification[])

      setLoading(false)
    })()
  }, [user])

  useEffect(() => {
    if (!selectedChildId || !school) return
    ;(async () => {
      const [gr, att, pay] = await Promise.all([
        supabase.from('grades').select('*').eq('school_id', school.id).eq('student_id', selectedChildId).eq('academic_year', CURRENT_YEAR),
        supabase.from('attendance').select('*').eq('school_id', school.id).eq('student_id', selectedChildId),
        supabase.from('payments').select('*').eq('school_id', school.id).eq('student_id', selectedChildId).order('paid_at', { ascending: false }),
      ])
      const student = children.find(s => s.id === selectedChildId)
      if (student) {
        setChildData({
          student,
          grades: (gr.data ?? []) as Grade[],
          attendance: (att.data ?? []) as Attendance[],
          payments: (pay.data ?? []) as Payment[],
        })
      }
    })()
  }, [selectedChildId, school, children])

  const markNotificationRead = async (id: string) => {
    await supabase.from('parent_notifications').update({ is_read: true }).eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  const markAllRead = async () => {
    if (!user) return
    await supabase.from('parent_notifications').update({ is_read: true }).eq('parent_user_id', user.id).eq('is_read', false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const childAverage = (period?: string): number | null => {
    if (!childData) return null
    const studentGrades = period
      ? childData.grades.filter(g => g.period_name === period && g.grade_status === 'validated')
      : childData.grades.filter(g => g.grade_status === 'validated')
    if (studentGrades.length === 0) return null

    const map = new Map<string, Grade[]>()
    studentGrades.forEach(g => {
      const arr = map.get(g.subject_name) ?? []
      arr.push(g)
      map.set(g.subject_name, arr)
    })

    const subjects: { avg: number; coef: number }[] = []
    map.forEach(grades => {
      const validGrades = grades.filter(g => !g.is_absent && !g.is_exempt && !g.not_graded)
      if (validGrades.length === 0) return
      const subjectAvg = validGrades.reduce((s, g) => s + (g.score / g.max_score) * 20, 0) / validGrades.length
      const coef = grades[0]?.coefficient ?? 1
      subjects.push({ avg: subjectAvg, coef })
    })

    if (subjects.length === 0) return null
    return generalAverage20(subjects)
  }

  return {
    user, school, links, children, selectedChildId, setSelectedChildId,
    childData, notifications, loading, markNotificationRead, markAllRead,
    childAverage, CURRENT_YEAR,
  }
}
