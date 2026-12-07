import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, BookMarked, Loader2, BookOpen, ArrowLeftRight, CalendarDays, User, CheckCircle2 } from 'lucide-react'
import { supabase, School, Student } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'

type Book = { id: string; title: string; author: string | null; isbn: string | null; category: string | null; total_copies: number; available_copies: number; condition: string }
type Loan = { id: string; book_id: string; student_id: string; loan_date: string; due_date: string; return_date: string | null; status: string }

const STATUS_LABELS: Record<string, string> = { loaned: 'Emprunté', returned: 'Rendu', overdue: 'En retard', lost: 'Perdu' }
const STATUS_TONES: Record<string, string> = { loaned: 'bg-info-100 text-info-700', returned: 'bg-success-100 text-success-700', overdue: 'bg-danger-100 text-danger-700', lost: 'bg-slate-200 text-slate-700' }
const CONDITION_LABELS: Record<string, string> = { new: 'Neuf', good: 'Bon', worn: 'Usé', damaged: 'Endommagé' }

export default function Library() {
  const { user, school: authSchool } = useAuth()
  const [school, setSchool] = useState<School | null>(authSchool)
  const [books, setBooks] = useState<Book[]>([])
  const [loans, setLoans] = useState<Loan[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'books' | 'loans'>('books')
  const [showBook, setShowBook] = useState(false)
  const [showLoan, setShowLoan] = useState(false)
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', category: '', total_copies: 1, condition: 'good' })
  const [loanForm, setLoanForm] = useState({ book_id: '', student_id: '', loan_date: new Date().toISOString().slice(0, 10), due_date: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user) return
    const s = authSchool ?? (await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()).data as School | null
    setSchool(s)
    if (!s) { setLoading(false); return }
    const [bRes, lRes, stRes] = await Promise.all([
      supabase.from('books').select('*').eq('school_id', s.id).order('title'),
      supabase.from('book_loans').select('*').eq('school_id', s.id).order('loan_date', { ascending: false }),
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
    ])
    setBooks(bRes.data as Book[] ?? [])
    setLoans(lRes.data as Loan[] ?? [])
    setStudents(stRes.data as Student[] ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filteredBooks = books.filter(b => `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(q.toLowerCase()))
  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.first_name} ${s.last_name}` : '—' }
  const bookTitle = (id: string) => books.find(b => b.id === id)?.title ?? '—'

  const saveBook = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true); setError('')
    const payload = { ...bookForm, author: bookForm.author || null, isbn: bookForm.isbn || null, category: bookForm.category || null, available_copies: bookForm.total_copies, school_id: school.id }
    const { error: er } = await supabase.from('books').insert(payload)
    if (er) { setError(er.message); setSaving(false); return }
    setSaving(false); setShowBook(false); setBookForm({ title: '', author: '', isbn: '', category: '', total_copies: 1, condition: 'good' }); load()
  }

  const saveLoan = async () => {
    if (!school || !loanForm.book_id || !loanForm.student_id) return
    setSaving(true); setError('')
    const dueDate = loanForm.due_date || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    const { error: er } = await supabase.from('book_loans').insert({ school_id: school.id, book_id: loanForm.book_id, student_id: loanForm.student_id, loan_date: loanForm.loan_date, due_date: dueDate, status: 'loaned' })
    if (er) { setError(er.message); setSaving(false); return }
    const book = books.find(b => b.id === loanForm.book_id)
    if (book) await supabase.from('books').update({ available_copies: Math.max(0, book.available_copies - 1) }).eq('id', book.id)
    setSaving(false); setShowLoan(false); setLoanForm({ book_id: '', student_id: '', loan_date: new Date().toISOString().slice(0, 10), due_date: '' }); load()
  }

  const returnBook = async (l: Loan) => {
    const today = new Date().toISOString().slice(0, 10)
    await supabase.from('book_loans').update({ return_date: today, status: 'returned', updated_at: new Date().toISOString() }).eq('id', l.id)
    const book = books.find(b => b.id === l.book_id)
    if (book) await supabase.from('books').update({ available_copies: Math.min(book.total_copies, book.available_copies + 1) }).eq('id', book.id)
    load()
  }

  const removeBook = async (b: Book) => { if (!confirm(`Supprimer « ${b.title} » ?`)) return; await supabase.from('books').delete().eq('id', b.id); load() }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><span className="page-kicker">Ressources pédagogiques</span><h1 className="page-heading mt-0.5">Bibliothèque</h1><p className="text-slate-500 text-sm mt-1">{books.length} livre(s) · {loans.filter(l => l.status === 'loaned' || l.status === 'overdue').length} emprunt(s) en cours · {school.name}</p></div>{tab === 'books' ? <button onClick={() => setShowBook(true)} className="btn-primary"><Plus className="w-4 h-4" /> Ajouter un livre</button> : <button onClick={() => setShowLoan(true)} className="btn-primary"><Plus className="w-4 h-4" /> Nouvel emprunt</button>}</div>

      <div className="flex bg-slate-100 rounded-xl p-1 max-w-xs"><button onClick={() => setTab('books')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition ${tab === 'books' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Catalogue</button><button onClick={() => setTab('loans')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition ${tab === 'loans' ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500'}`}>Emprunts</button></div>

      <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input className="input pl-10" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>

      {tab === 'books' ? (
        filteredBooks.length === 0 ? <div className="empty-state card p-8"><BookMarked className="w-12 h-12 text-slate-300" /><p className="text-slate-500">{q ? 'Aucun résultat' : 'Aucun livre dans le catalogue'}</p></div> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{filteredBooks.map(b => (
            <div key={b.id} className="card p-5 hover:-translate-y-0.5 hover:shadow-card transition"><div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><BookOpen className="w-5 h-5" /></div><div><p className="font-display font-semibold text-slate-800">{b.title}</p><p className="text-xs text-slate-400">{b.author ?? '—'} · {b.category ?? '—'}</p></div></div><button onClick={() => removeBook(b)} className="p-1.5 rounded-xl hover:bg-danger-50 text-danger-600"><Trash2 className="w-4 h-4" /></button></div><div className="flex items-center gap-3 mt-3 text-sm"><span className="badge bg-success-100 text-success-700">{b.available_copies} dispo</span><span className="text-slate-400 text-xs">/ {b.total_copies} total</span><span className="text-xs text-slate-400 ml-auto">{CONDITION_LABELS[b.condition] ?? b.condition}</span></div></div>
          ))}</div>
        )
      ) : (
        loans.length === 0 ? <div className="empty-state card p-8"><ArrowLeftRight className="w-12 h-12 text-slate-300" /><p className="text-slate-500">Aucun emprunt enregistré</p></div> : (
          <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide"><tr><th className="text-left px-4 py-3 font-semibold">Livre</th><th className="text-left px-4 py-3 font-semibold">Élève</th><th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Emprunt</th><th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Retour prévu</th><th className="text-left px-4 py-3 font-semibold">Statut</th><th className="px-4 py-3"></th></tr></thead><tbody>
            {loans.map(l => { const st = students.find(s => s.id === l.student_id); return (
              <tr key={l.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-3 text-slate-700 font-medium">{bookTitle(l.book_id)}</td><td className="px-4 py-3"><div className="flex items-center gap-2.5">{st?.photo_url ? <img src={st.photo_url} alt={st.first_name} className="w-7 h-7 rounded-full object-cover" /> : <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-semibold">{st ? initials(st.first_name, st.last_name) : '?'}</div>}<span className="font-medium text-slate-800">{st ? `${st.first_name} ${st.last_name}` : '—'}</span></div></td><td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{formatDate(l.loan_date)}</td><td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{formatDate(l.due_date)}</td><td className="px-4 py-3"><span className={`badge ${STATUS_TONES[l.status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[l.status] ?? l.status}</span></td><td className="px-4 py-3 text-right">{(l.status === 'loaned' || l.status === 'overdue') && <button onClick={() => returnBook(l)} className="text-xs text-success-600 hover:text-success-700 font-medium px-1.5 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Rendre</button>}</td></tr>
            )})}
          </tbody></table></div></div>
        )
      )}

      {showBook && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md"><div className="flex items-center justify-between p-5 border-b border-slate-100"><h3 className="font-display font-semibold text-slate-800">Ajouter un livre</h3><button onClick={() => setShowBook(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><form onSubmit={saveBook} className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Titre *</label><input className="input" required value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} /></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Auteur</label><input className="input" value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} /></div><div><label className="label">Catégorie</label><input className="input" value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })} placeholder="Roman, Science…" /></div></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Exemplaires</label><input type="number" min={1} className="input" value={bookForm.total_copies} onChange={e => setBookForm({ ...bookForm, total_copies: parseInt(e.target.value) || 1 })} /></div><div><label className="label">État</label><select className="input" value={bookForm.condition} onChange={e => setBookForm({ ...bookForm, condition: e.target.value })}>{Object.entries(CONDITION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div></div><div><label className="label">ISBN</label><input className="input" value={bookForm.isbn} onChange={e => setBookForm({ ...bookForm, isbn: e.target.value })} /></div><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowBook(false)} className="btn-ghost">Annuler</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></form></div></div>)}

      {showLoan && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="card w-full max-w-md"><div className="flex items-center justify-between p-5 border-b border-slate-100"><h3 className="font-display font-semibold text-slate-800">Nouvel emprunt</h3><button onClick={() => setShowLoan(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button></div><div className="p-5 space-y-4">{error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}<div><label className="label">Livre *</label><select className="input" value={loanForm.book_id} onChange={e => setLoanForm({ ...loanForm, book_id: e.target.value })}><option value="">— Choisir —</option>{books.filter(b => b.available_copies > 0).map(b => <option key={b.id} value={b.id}>{b.title} ({b.available_copies} dispo)</option>)}</select></div><div><label className="label">Élève *</label><select className="input" value={loanForm.student_id} onChange={e => setLoanForm({ ...loanForm, student_id: e.target.value })}><option value="">— Choisir —</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}</select></div><div className="grid grid-cols-2 gap-3"><div><label className="label">Date d'emprunt</label><input type="date" className="input" value={loanForm.loan_date} onChange={e => setLoanForm({ ...loanForm, loan_date: e.target.value })} /></div><div><label className="label">Retour prévu</label><input type="date" className="input" value={loanForm.due_date} onChange={e => setLoanForm({ ...loanForm, due_date: e.target.value })} /></div></div><div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowLoan(false)} className="btn-ghost">Annuler</button><button onClick={saveLoan} disabled={saving || !loanForm.book_id || !loanForm.student_id} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}</button></div></div></div></div>)}
    </div>
  )
}
