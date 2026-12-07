import { useEffect, useState, FormEvent } from 'react'
import { Plus, Search, X, IdCard, Loader2, Trash2, FileSpreadsheet, Printer, Check, AlertCircle } from 'lucide-react'
import { supabase, School, Student, SchoolCard } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, initials } from '../lib/format'
import { exportToExcel } from '../lib/exports'
import jsPDF from 'jspdf'
import { getLogoUrl } from '../lib/logo'

const cardStatuses = ['active', 'expired', 'cancelled'] as const
const statusLabel = (s: string) => s === 'active' ? 'Active' : s === 'expired' ? 'Expirée' : 'Annulée'
const statusTone = (s: string) => s === 'active' ? 'bg-success-100 text-success-700' : s === 'expired' ? 'bg-warning-100 text-warning-700' : 'bg-danger-100 text-danger-700'

const genCardNumber = () => 'CARTE-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase()

export default function SchoolCards() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [cards, setCards] = useState<(SchoolCard & { student?: Student })[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ student_id: '', academic_year: '2026-2027', issued_at: new Date().toISOString().slice(0, 10), expires_at: '2027-08-31' })
  const [printingCard, setPrintingCard] = useState<(SchoolCard & { student?: Student }) | null>(null)
  const [error, setError] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const load = async () => {
    if (!user) return
    const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
    setSchool(s as School | null)
    if (!s) { setLoading(false); return }
    const logo = await getLogoUrl((s as School).logo_path)
    setLogoUrl(logo)
    const [st, cd] = await Promise.all([
      supabase.from('students').select('*').eq('school_id', s.id).order('last_name'),
      supabase.from('school_cards').select('*, student:students(*)').eq('school_id', s.id).order('created_at', { ascending: false }),
    ])
    setStudents(st.data as Student[])
    setCards(cd.data as any)
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const filtered = cards.filter(c =>
    `${c.student?.first_name ?? ''} ${c.student?.last_name ?? ''} ${c.card_number} ${c.academic_year}`.toLowerCase().includes(q.toLowerCase())
  )
  const activeCount = cards.filter(c => c.status === 'active').length
  const expiredCount = cards.filter(c => c.status === 'expired').length
  const studentsWithCards = new Set(cards.map(c => c.student_id)).size
  const studentsWithoutCards = students.length - studentsWithCards

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!school) return
    setSaving(true)
    const cardNumber = genCardNumber()
    const { error } = await supabase.from('school_cards').insert({
      school_id: school.id,
      student_id: form.student_id,
      card_number: cardNumber,
      academic_year: form.academic_year,
      issued_at: form.issued_at,
      expires_at: form.expires_at,
      status: 'active',
    })
    setSaving(false)
    if (error) {
      setError('Cet élève a déjà une carte pour cette année scolaire.')
      return
    }
    setError(''); setShowForm(false)
    setForm({ student_id: '', academic_year: '2026-2027', issued_at: new Date().toISOString().slice(0, 10), expires_at: '2027-08-31' })
    load()
  }

  const cancelCard = async (c: SchoolCard) => {
    if (!confirm(`Annuler la carte ${c.card_number} ?`)) return
    const { error: updError } = await supabase.from('school_cards').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', c.id)
    if (updError) { setError(updError.message); return }
    load()
  }

  const removeCard = async (c: SchoolCard) => {
    if (!confirm(`Supprimer définitivement la carte ${c.card_number} ?`)) return
    const { error: delError } = await supabase.from('school_cards').delete().eq('id', c.id)
    if (delError) { setError(delError.message); return }
    load()
  }

  const printCard = async (c: (SchoolCard & { student?: Student }) | null) => {
    if (!c || !school) return
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const cardW = 85
    const cardH = 54
    const x = (pageWidth - cardW) / 2
    const y = (pageHeight - cardH) / 2
    const navy = [14, 44, 88] as const
    const blue = [24, 102, 170] as const
    const red = [226, 59, 59] as const
    const gold = [230, 176, 48] as const

    const drawFrame = () => {
      doc.setFillColor(255, 255, 255)
      doc.roundedRect(x, y, cardW, cardH, 3, 3, 'F')
      doc.setDrawColor(...navy)
      doc.setLineWidth(0.5)
      doc.roundedRect(x, y, cardW, cardH, 3, 3, 'S')
    }

    drawFrame()
    doc.setFillColor(...navy)
    doc.roundedRect(x, y, cardW, 13, 3, 3, 'F')
    doc.setFillColor(...red)
    doc.roundedRect(x + 4, y + 3, 18, 3.5, 1.5, 1.5, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(5)
    doc.text('ASSOUNGA', x + 4.8, y + 5.6)
    if (logoUrl) {
      try {
        const img = await fetch(logoUrl)
        const blob = await img.blob()
        const reader = new FileReader()
        const dataUrl: string = await new Promise(res => { reader.onload = () => res(reader.result as string); reader.readAsDataURL(blob) })
        const fmt = dataUrl.includes('image/png') ? 'PNG' : 'JPEG'
        doc.addImage(dataUrl, fmt, x + cardW - 20, y + 1.5, 10, 10)
      } catch { /* skip logo on error */ }
    }
    doc.setFontSize(8)
    doc.text(school.short_name || school.name, x + 4, y + 10)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(5)
    doc.text('CARTE', x + cardW - 4, y + 9.5, { align: 'right' })
    doc.setDrawColor(...gold)
    doc.setLineWidth(1)
    doc.line(x + 3, y + 14.5, x + cardW - 3, y + 14.5)

    const student = c.student
    doc.setTextColor(...navy)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.text(`${student?.first_name ?? ''} ${student?.last_name ?? ''}`.trim() || 'ÉLÈVE', x + 4, y + 22)
    doc.setFillColor(...red)
    doc.roundedRect(x + 4, y + 24.5, 30, 4.5, 1.5, 1.5, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(5.5)
    doc.text(student?.class_name || 'Classe non renseignée', x + 6, y + 27.5)
    doc.setTextColor(55, 65, 81)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(5.5)
    doc.text(`Matricule : ${student?.registration_number ?? '—'}`, x + 4, y + 34)
    doc.text(`Né(e) le : ${student?.birth_date ? formatDate(student.birth_date) : '—'}`, x + 4, y + 38)
    doc.text(`Année : ${c.academic_year}`, x + 4, y + 42)
    doc.text(`N° carte : ${c.card_number}`, x + 4, y + 47)
    doc.setDrawColor(...blue)
    doc.setLineWidth(0.6)
    doc.rect(x + cardW - 23, y + 20, 16, 20)
    doc.setFontSize(4)
    doc.setTextColor(...blue)
    doc.text('PHOTO', x + cardW - 15, y + 31, { align: 'center' })
    doc.setFillColor(...navy)
    doc.roundedRect(x, y + cardH - 4, cardW, 4, 0, 0, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(4.5)
    doc.text('Document officiel - À conserver par l’élève', x + cardW / 2, y + cardH - 1.5, { align: 'center' })

    doc.addPage()
    drawFrame()
    doc.setFillColor(...navy)
    doc.roundedRect(x, y, cardW, 9, 3, 3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6)
    doc.text('INFORMATIONS COMPLÉMENTAIRES', x + 4, y + 5.8)
    doc.setTextColor(...navy)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(5.5)
    doc.text('Établissement', x + 4, y + 15)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(55, 65, 81)
    doc.text(school.name, x + 4, y + 19)
    doc.text(`${school.address || school.city}, ${school.country}`, x + 4, y + 23)
    doc.text(`Tél. ${school.phone || '—'}`, x + 4, y + 27)
    doc.setDrawColor(210, 220, 232)
    doc.line(x + 4, y + 30, x + cardW - 4, y + 30)
    doc.setTextColor(...navy)
    doc.setFont('helvetica', 'bold')
    doc.text('En cas d’urgence', x + 4, y + 36)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(55, 65, 81)
    doc.text(`Tuteur : ${student?.guardian_name || '—'}`, x + 4, y + 40)
    doc.text(`Téléphone : ${student?.guardian_phone || '—'}`, x + 4, y + 44)
    doc.setFillColor(...navy)
    doc.roundedRect(x, y + cardH - 4, cardW, 4, 0, 0, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(4.5)
    doc.text('Cette carte reste la propriété de l’établissement', x + cardW / 2, y + cardH - 1.5, { align: 'center' })

    doc.save(`carte_${(student?.first_name ?? 'eleve')}_${student?.last_name ?? ''}.pdf`)
  }

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Cartes scolaires</h1>
          <p className="text-slate-500 text-sm">{activeCount} carte(s) active(s) · {studentsWithoutCards} élève(s) sans carte</p>
        </div>
        <button onClick={() => { setForm({ student_id: '', academic_year: '2026-2027', issued_at: new Date().toISOString().slice(0, 10), expires_at: '2027-08-31' }); setShowForm(true) }} className="btn-primary"><Plus className="w-4 h-4" /> Émettre une carte</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-brand-50 text-brand-600"><IdCard className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total cartes</p>
          <p className="font-display text-xl font-bold text-slate-900">{cards.length}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-success-50 text-success-600"><Check className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Actives</p>
          <p className="font-display text-xl font-bold text-slate-900">{activeCount}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-warning-50 text-warning-600"><AlertCircle className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Expirées</p>
          <p className="font-display text-xl font-bold text-slate-900">{expiredCount}</p>
        </div>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-danger-50 text-danger-600"><IdCard className="w-5 h-5" /></div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Sans carte</p>
          <p className="font-display text-xl font-bold text-slate-900">{studentsWithoutCards}</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-10" placeholder="Rechercher par nom, numéro de carte…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Élève</th>
                <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">N° carte</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Année</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Émise le</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Expire le</th>
                <th className="text-center px-4 py-3 font-semibold">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-10">Aucune carte scolaire.</td></tr>
              ) : filtered.map(c => (
                <tr key={c.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {c.student?.photo_url ? (
                        <img src={c.student.photo_url} alt={c.student.first_name} className="w-9 h-9 rounded-full object-cover" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">{initials(c.student?.first_name ?? '', c.student?.last_name ?? '')}</div>
                      )}
                      <div>
                        <p className="font-medium text-slate-800">{c.student?.first_name} {c.student?.last_name}</p>
                        <p className="text-xs text-slate-400">{c.student?.class_name ?? '—'} · {c.student?.registration_number ?? '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-brand-700 hidden sm:table-cell">{c.card_number}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{c.academic_year}</td>
                  <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{formatDate(c.issued_at)}</td>
                  <td className="px-4 py-3 text-slate-500 hidden lg:table-cell">{formatDate(c.expires_at)}</td>
                  <td className="px-4 py-3 text-center"><span className={`badge ${statusTone(c.status)}`}>{statusLabel(c.status)}</span></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button onClick={() => printCard(c)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Imprimer"><Printer className="w-4 h-4" /></button>
                      {c.status === 'active' && <button onClick={() => cancelCard(c)} className="p-1.5 rounded-lg hover:bg-warning-50 text-warning-600" title="Annuler"><X className="w-4 h-4" /></button>}
                      <button onClick={() => removeCard(c)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {cards.length > 0 && (
        <div className="flex justify-end">
          <button onClick={() => exportToExcel('cartes_scolaires', 'Cartes', filtered.map(c => ({ Élève: `${c.student?.first_name ?? ''} ${c.student?.last_name ?? ''}`, Matricule: c.student?.registration_number ?? '', 'N° carte': c.card_number, Classe: c.student?.class_name ?? '', 'Année': c.academic_year, 'Émise le': formatDate(c.issued_at), 'Expire le': formatDate(c.expires_at), Statut: statusLabel(c.status) })))} className="btn-ghost"><FileSpreadsheet className="w-4 h-4" /> Exporter Excel</button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-display font-semibold text-slate-800">Émettre une carte scolaire</h3>
              {error && <div className="text-sm text-danger-600 bg-danger-50 border border-danger-200 rounded-lg px-3 py-2">{error}</div>}
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="p-5 space-y-4">
              <div><label className="label">Élève *</label>
                <select className="input" required value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">— Choisir un élève —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.class_name})</option>)}
                </select>
              </div>
              <div><label className="label">Année scolaire</label><input className="input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} placeholder="2026-2027" /></div>
              <div><label className="label">Date d'émission</label><input type="date" className="input" value={form.issued_at} onChange={e => setForm({ ...form, issued_at: e.target.value })} /></div>
              <div><label className="label">Date d'expiration</label><input type="date" className="input" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <IdCard className="w-4 h-4" />} Émettre la carte</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
