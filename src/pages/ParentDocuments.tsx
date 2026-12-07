import { useParentData } from '../lib/parentData'
import { FileText, Download, Award, Receipt, ScrollText, FileCheck, FileBadge } from 'lucide-react'
import { formatDate } from '../lib/format'

export default function ParentDocuments() {
  const { children: kids, selectedChildId, setSelectedChildId, childData, CURRENT_YEAR } = useParentData()
  const child = kids.find(k => k.id === selectedChildId)
  if (!child) return <p className="text-sm text-slate-500">Aucun enfant sélectionné.</p>

  const docTypes = [
    { type: 'Bulletin T1', icon: Award, desc: `Bulletin Trimestre 1 — ${CURRENT_YEAR}` },
    { type: 'Bulletin T2', icon: Award, desc: `Bulletin Trimestre 2 — ${CURRENT_YEAR}` },
    { type: 'Bulletin T3', icon: Award, desc: `Bulletin Trimestre 3 — ${CURRENT_YEAR}` },
    { type: 'Certificat de scolarité', icon: FileBadge, desc: 'Attestation de scolarité en cours' },
    { type: 'Certificat d\'inscription', icon: FileCheck, desc: `Confirmation d'inscription — ${CURRENT_YEAR}` },
    { type: 'Relevé de notes', icon: ScrollText, desc: `Relevé annuel — ${CURRENT_YEAR}` },
    { type: 'Certificat de fréquentation', icon: FileBadge, desc: 'Assiduité de l\'élève' },
  ]

  const payments = childData?.payments.filter(p => p.status === 'paid') ?? []
  const receiptDocs = payments.map(p => ({
    type: `Reçu ${p.reference}`,
    icon: Receipt,
    desc: `${p.fee_type} — ${formatDate(p.paid_at)}`,
  }))

  const allDocs = [...docTypes, ...receiptDocs]

  return (
    <div className="space-y-5">
      {/* Child selector */}
      {kids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {kids.map(k => (
            <button key={k.id} onClick={() => setSelectedChildId(k.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${k.id === selectedChildId ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-300'}`}>
              {k.first_name} {k.last_name}
            </button>
          ))}
        </div>
      )}

      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">Mes documents</h1>
        <p className="text-sm text-slate-500">{child.first_name} {child.last_name} — {CURRENT_YEAR}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {allDocs.map((doc, i) => (
          <div key={i} className="card p-4 flex items-center gap-3 hover:shadow-card transition group">
            <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <doc.icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">{doc.type}</p>
              <p className="text-xs text-slate-400 truncate">{doc.desc}</p>
            </div>
            <button className="text-brand-600 hover:text-brand-700 p-2 rounded-lg hover:bg-brand-50 transition shrink-0">
              <Download className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {allDocs.length === docTypes.length && (
        <div className="card p-6 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Les documents seront disponibles dès leur publication par l'établissement.</p>
        </div>
      )}
    </div>
  )
}
