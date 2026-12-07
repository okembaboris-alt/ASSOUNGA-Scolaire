import { useEffect, useState, useRef, FormEvent } from 'react'
import {
  Plus, X, Loader2, Trash2, Search, Pencil, Eye, Copy, FileText,
  Download, CheckCircle2, AlertTriangle, Layers, History, Settings,
  Star, Archive, FilePlus, ChevronRight, Building2, Shield,
  RefreshCw, FileCode, Upload, FileSpreadsheet, FileType, Wand2,
  ArrowRight, ArrowLeft, Check, Link2, Unlink, Pen, Clock,
} from 'lucide-react'
import { supabase, School, Student, DocumentTemplate, DocumentTemplateVersion, DocumentHistoryEntry, SchoolIdentity, TemplateField, TemplateActivityLog } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatXAF, formatDate } from '../lib/format'
import {
  DOC_CATEGORIES, DOC_TYPE_LABELS, DOC_CATEGORY_LABELS,
  SYSTEM_TEMPLATES, DocumentContext, replaceFields,
} from '../lib/documentFields'
import {
  FIELD_CATEGORIES, ALL_VISUAL_FIELDS, detectField, detectFieldsFromText,
  detectFieldsFromExcelHeaders, getFieldLabel, getCategoryLabel,
  DOC_CATEGORIES_UI, DOC_TYPES_UI, FILE_TYPE_ICONS, FILE_TYPE_LABELS,
  columnLetter,
} from '../lib/templateFields'
import { parseFile, validateFile, formatFileSize, type ParseResult } from '../lib/templateParser'
import { PdfEngine, MARGIN, type SchoolInfo } from '../lib/pdfEngine'

const CURRENT_YEAR = '2026-2027'

type Tab = 'library' | 'wizard' | 'preview' | 'versions' | 'history' | 'identity' | 'system'

export default function DocumentTemplates() {
  const { user } = useAuth()
  const [school, setSchool] = useState<School | null>(null)
  const [tab, setTab] = useState<Tab>('library')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: s } = await supabase.from('schools').select('*').eq('owner_id', user.id).maybeSingle()
      setSchool(s as School | null)
      setLoading(false)
    })()
  }, [user])

  if (loading) return <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</div>
  if (!school) return <div className="card p-8 text-center"><p className="text-slate-500">Créez d'abord votre établissement.</p></div>

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'library', label: 'Mes modèles', icon: FileText },
    { key: 'system', label: 'Modèles système', icon: Shield },
    { key: 'versions', label: 'Versions', icon: Layers },
    { key: 'history', label: 'Historique', icon: History },
    { key: 'identity', label: 'Identité', icon: Building2 },
  ]

  return (
    <div className="space-y-5">
      {tab !== 'wizard' && (
        <>
          <div>
            <p className="page-kicker">Documents</p>
            <h1 className="page-heading mt-0.5">Modèles de documents</h1>
            <p className="text-slate-500 text-sm mt-1">Créez, importez et personnalisez les documents utilisés par votre établissement · {school.name}</p>
          </div>

          <div className="flex flex-wrap gap-1 bg-slate-100 rounded-xl p-1">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${tab === t.key ? 'bg-white text-brand-600 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'library' && <LibraryTab school={school} onNew={() => setTab('wizard')} />}
      {tab === 'wizard' && <WizardTab school={school} onClose={() => setTab('library')} />}
      {tab === 'system' && <SystemTab school={school} onDone={() => setTab('library')} />}
      {tab === 'versions' && <VersionsTab school={school} />}
      {tab === 'history' && <HistoryTab school={school} />}
      {tab === 'identity' && <IdentityTab school={school} />}
    </div>
  )
}

// ============================================================
// LIBRARY TAB — Cards with filters
// ============================================================
function LibraryTab({ school, onNew }: { school: School; onNew: () => void }) {
  const { user } = useAuth()
  const [templates, setTemplates] = useState<(DocumentTemplate & { field_count?: number })[]>([])
  const [q, setQ] = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [filterFormat, setFilterFormat] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('document_templates').select('*').eq('school_id', school.id).order('updated_at', { ascending: false })
    const tpls = (data as DocumentTemplate[]) || []
    // Load field counts
    const { data: fields } = await supabase.from('template_fields').select('template_id').eq('school_id', school.id)
    const counts: Record<string, number> = {}
    ;(fields || []).forEach((f: any) => { counts[f.template_id] = (counts[f.template_id] || 0) + 1 })
    setTemplates(tpls.map(t => ({ ...t, field_count: counts[t.id] || 0 })))
    setLoading(false)
  }

  useEffect(() => { load() }, [school.id])

  const filtered = templates.filter(t => {
    const matchQ = t.name.toLowerCase().includes(q.toLowerCase())
    const matchCat = !filterCat || t.category === filterCat
    const matchFormat = !filterFormat || (t.source_file_type || 'html') === filterFormat
    return matchQ && matchCat && matchFormat
  })

  const duplicate = async (t: DocumentTemplate) => {
    await supabase.from('document_templates').insert({
      school_id: school.id, name: `${t.name} (copie)`, doc_type: t.doc_type, category: t.category,
      description: t.description, content: t.content, orientation: t.orientation, page_format: t.page_format,
      academic_year: t.academic_year, is_active: false, is_default: false, version: 1,
      source_file_url: t.source_file_url, source_file_name: t.source_file_name,
      source_file_type: t.source_file_type, parsed_content: t.parsed_content,
      sheet_name: t.sheet_name, generation_mode: t.generation_mode, pages_count: t.pages_count,
      created_by: user?.id ?? null, created_by_name: user?.email ?? '—',
    })
    load()
  }

  const setDefault = async (t: DocumentTemplate) => {
    await supabase.from('document_templates').update({ is_default: false }).eq('school_id', school.id).eq('doc_type', t.doc_type)
    await supabase.from('document_templates').update({ is_default: true }).eq('id', t.id)
    await logActivity(school.id, t.id, t.name, 'set_default', 'Défini comme modèle par défaut', user)
    load()
  }

  const toggleActive = async (t: DocumentTemplate) => {
    await supabase.from('document_templates').update({ is_active: !t.is_active, updated_at: new Date().toISOString() }).eq('id', t.id)
    load()
  }

  const remove = async (t: DocumentTemplate) => {
    if (!confirm(`Supprimer le modèle « ${t.name} » ?`)) return
    await supabase.from('document_templates').delete().eq('id', t.id)
    await logActivity(school.id, t.id, t.name, 'deleted', 'Modèle supprimé', user)
    load()
  }

  const generatePDF = async (t: DocumentTemplate) => {
    const { data: students } = await supabase.from('students').select('*').eq('school_id', school.id).eq('status', 'active').limit(1)
    if (!students || students.length === 0) { alert('Aucun élève trouvé pour le test.'); return }
    const st = students[0] as Student
    const ctx: DocumentContext = { school, student: st }
    const resolved = replaceFields(t.content, ctx)
    generatePDFFromContent(resolved, school, t.orientation)
    await supabase.from('document_history').insert({
      school_id: school.id, template_id: t.id, template_name: t.name, template_version: t.version,
      doc_type: t.doc_type, doc_number: `TEST-${Date.now()}`, student_id: st.id,
      student_name: `${st.last_name} ${st.first_name}`, class_name: st.class_name,
      generated_by: user?.id ?? null, generated_by_name: user?.email ?? '—', academic_year: CURRENT_YEAR,
    })
  }

  const formatIcon = (type: string) => {
    if (type === 'xlsx') return <FileSpreadsheet className="w-5 h-5 text-success-600" />
    if (type === 'pdf') return <FileType className="w-5 h-5 text-danger-600" />
    if (type === 'docx') return <FileText className="w-5 h-5 text-brand-600" />
    return <FileText className="w-5 h-5 text-slate-400" />
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-10" placeholder="Rechercher un modèle…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <select className="input max-w-[160px]" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
            <option value="">Tous</option>
            {DOC_CATEGORIES_UI.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
          <select className="input max-w-[140px]" value={filterFormat} onChange={e => setFilterFormat(e.target.value)}>
            <option value="">Tous formats</option>
            <option value="docx">Word</option>
            <option value="xlsx">Excel</option>
            <option value="pdf">PDF</option>
            <option value="html">HTML</option>
          </select>
        </div>
        <button onClick={onNew} className="btn-primary"><Plus className="w-4 h-4" /> Nouveau modèle</button>
      </div>

      {loading ? (
        <div className="card p-10 text-center"><Loader2 className="w-8 h-8 text-brand-600 mx-auto animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p>Aucun modèle. Cliquez sur « Nouveau modèle » pour créer votre premier document.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(t => {
            const ftype = t.source_file_type || 'html'
            return (
              <div key={t.id} className="card p-5 hover:shadow-lg transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">{formatIcon(ftype)}</div>
                    <div>
                      <p className="font-display font-semibold text-slate-800 text-sm">{t.name}</p>
                      <p className="text-xs text-slate-400">{DOC_TYPE_LABELS[t.doc_type] ?? t.doc_type} · {FILE_TYPE_LABELS[ftype] ?? ftype.toUpperCase()}</p>
                    </div>
                  </div>
                  {t.is_default && <span className="badge bg-warning-100 text-warning-700"><Star className="w-3 h-3" /> Défaut</span>}
                </div>

                {t.description && <p className="text-xs text-slate-500 mb-2 line-clamp-2">{t.description}</p>}

                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className={`badge ${t.is_active ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'}`}>{t.is_active ? 'Actif' : 'Inactif'}</span>
                  <span className="badge bg-slate-100 text-slate-500">{DOC_CATEGORY_LABELS[t.category] ?? t.category}</span>
                  {t.academic_year && <span className="badge bg-info-50 text-info-600">{t.academic_year}</span>}
                  <span className="badge bg-slate-100 text-slate-500">{t.orientation === 'landscape' ? 'Paysage' : 'Portrait'}</span>
                  {(t.field_count ?? 0) > 0 && <span className="badge bg-brand-50 text-brand-700">{t.field_count} champs</span>}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                  <button onClick={() => generatePDF(t)} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Tester / PDF"><Download className="w-4 h-4" /></button>
                  <button onClick={() => onNew()} className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600" title="Modifier"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => duplicate(t)} className="p-1.5 rounded-lg hover:bg-info-50 text-info-600" title="Dupliquer"><Copy className="w-4 h-4" /></button>
                  {!t.is_default && <button onClick={() => setDefault(t)} className="p-1.5 rounded-lg hover:bg-warning-50 text-warning-600" title="Définir par défaut"><Star className="w-4 h-4" /></button>}
                  <button onClick={() => toggleActive(t)} className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-500" title={t.is_active ? 'Archiver' : 'Activer'}>{t.is_active ? <Archive className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}</button>
                  <button onClick={() => remove(t)} className="p-1.5 rounded-lg hover:bg-danger-50 text-danger-600 ml-auto" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================
// WIZARD TAB — 5-step visual assistant
// ============================================================
const WIZARD_STEPS = ['Informations', 'Importation', 'Champs', 'Aperçu', 'Enregistrer']

function WizardTab({ school, onClose }: { school: School; onClose: () => void }) {
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [info, setInfo] = useState({
    name: '', category: 'scolarite', doc_type: 'enrollment',
    academic_year: CURRENT_YEAR, description: '', orientation: 'portrait', page_format: 'A4',
    generation_mode: 'single',
  })
  const [file, setFile] = useState<File | null>(null)
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [parsing, setParsing] = useState(false)
  const [parseError, setParseError] = useState('')
  const [fields, setFields] = useState<{ label: string; fieldKey: string | null; isColumn?: boolean; column?: string }[]>([])
  const [selectedSheet, setSelectedSheet] = useState('')
  const [customFields, setCustomFields] = useState<{ name: string; type: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [previewStudent, setPreviewStudent] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [previewHtml, setPreviewHtml] = useState('')
  const [savedTemplate, setSavedTemplate] = useState<DocumentTemplate | null>(null)
  const [showSetDefault, setShowSetDefault] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load students for preview
  useEffect(() => {
    if (step === 3) {
      ;(async () => {
        const { data } = await supabase.from('students').select('*').eq('school_id', school.id).eq('status', 'active').order('last_name').limit(50)
        setStudents(data as Student[] || [])
      })()
    }
  }, [step, school.id])

  const handleFileSelect = async (f: File) => {
    const validation = validateFile(f)
    if (!validation.valid) { setParseError(validation.error || 'Fichier invalide'); return }
    setParseError('')
    setFile(f)
    setParsing(true)
    const result = await parseFile(f)
    setParseResult(result)
    setParsing(false)
    if (result.error && !result.docx && !result.excel && !result.pdf) {
      setParseError(result.error)
    }
    // Auto-detect fields
    autoDetectFields(result)
  }

  const autoDetectFields = (result: ParseResult) => {
    if (result.docx) {
      const detected = detectFieldsFromText(result.docx.lines.filter(l => l.length < 60 && l.length > 2))
      setFields(detected.map(d => ({ label: d.label, fieldKey: d.fieldKey })))
    } else if (result.excel) {
      const sheet = result.excel.sheets[0]
      if (sheet) {
        setSelectedSheet(sheet.name)
        const detected = detectFieldsFromExcelHeaders(sheet.headers)
        setFields(detected.map(d => ({ label: d.header, fieldKey: d.fieldKey, isColumn: true, column: d.column })))
      }
    } else if (result.pdf?.lines) {
      const detected = detectFieldsFromText(result.pdf.lines.filter(l => l.length < 60 && l.length > 2))
      setFields(detected.map(d => ({ label: d.label, fieldKey: d.fieldKey })))
    }
  }

  const canNext = (): boolean => {
    if (step === 0) return info.name.trim().length > 0 && info.doc_type.length > 0
    if (step === 1) return file !== null && (!parseError || !!parseResult?.pdf?.isScanned === false || !!parseResult?.docx || !!parseResult?.excel)
    if (step === 2) return true
    if (step === 3) return true
    return true
  }

  const next = () => { if (canNext() && step < 4) setStep(step + 1) }
  const prev = () => { if (step > 0) setStep(step - 1) }

  const doPreview = () => {
    const st = students.find(s => s.id === previewStudent)
    if (!st) return
    const ctx: DocumentContext = { school, student: st }
    // Build HTML from parsed content or use content
    const baseContent = parseResult?.docx?.html || buildHtmlFromFields(fields, info)
    const resolved = replaceFields(baseContent, ctx)
    setPreviewHtml(resolved)
  }

  const save = async () => {
    setSaving(true)
    const content = parseResult?.docx?.html || buildHtmlFromFields(fields, info)
    const parsedContent = parseResult?.excel ? JSON.stringify(parseResult.excel) : parseResult?.docx?.html || null

    let sourceFileUrl: string | null = null
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase()
      const path = `templates/${school.id}/${Date.now()}_${file.name}`
      const { data: uploadData } = await supabase.storage.from('documents').upload(path, file)
      if (uploadData) sourceFileUrl = uploadData.path
    }

    const { data: tplData } = await supabase.from('document_templates').insert({
      school_id: school.id, name: info.name, doc_type: info.doc_type, category: info.category,
      description: info.description, content, orientation: info.orientation, page_format: info.page_format,
      academic_year: info.academic_year, is_active: true, is_default: false, version: 1,
      source_file_url: sourceFileUrl, source_file_name: file?.name || null,
      source_file_type: file?.name.split('.').pop()?.toLowerCase() || 'html',
      parsed_content: parsedContent, sheet_name: selectedSheet || null,
      generation_mode: info.generation_mode, pages_count: parseResult?.docx?.pagesEstimate || parseResult?.pdf?.pages || 1,
      created_by: user?.id ?? null, created_by_name: user?.email ?? '—',
    }).select().single()

    if (tplData) {
      const tpl = tplData as DocumentTemplate
      setSavedTemplate(tpl)
      // Save fields
      const fieldRows = fields.filter(f => f.fieldKey).map((f, i) => ({
        school_id: school.id, template_id: tpl.id,
        field_label: ALL_VISUAL_FIELDS.find(vf => vf.key === f.fieldKey)?.label || f.label,
        field_key: f.fieldKey!, data_source: f.fieldKey!,
        source_label: f.label, position: null, page_number: 1,
        is_table_column: f.isColumn || false, column_letter: f.column || null,
        is_required: false, is_custom: false, sort_order: i,
      }))
      if (fieldRows.length > 0) {
        await supabase.from('template_fields').insert(fieldRows)
      }
      // Save custom fields
      const customRows = customFields.map((cf, i) => ({
        school_id: school.id, template_id: tpl.id,
        field_label: cf.name, field_key: `custom_${cf.name.toLowerCase().replace(/\s+/g, '_')}`,
        data_source: 'custom', source_label: cf.name, position: null, page_number: 1,
        is_table_column: false, column_letter: null, is_required: false, is_custom: true,
        custom_type: cf.type, sort_order: 1000 + i,
      }))
      if (customRows.length > 0) {
        await supabase.from('template_fields').insert(customRows)
      }
      await logActivity(school.id, tpl.id, tpl.name, 'created', 'Modèle créé', user)
    }
    setSaving(false)
    setStep(4)
  }

  const confirmSetDefault = async (yes: boolean) => {
    if (yes && savedTemplate) {
      await supabase.from('document_templates').update({ is_default: false }).eq('school_id', school.id).eq('doc_type', savedTemplate.doc_type)
      await supabase.from('document_templates').update({ is_default: true }).eq('id', savedTemplate.id)
      await logActivity(school.id, savedTemplate.id, savedTemplate.name, 'set_default', 'Défini comme modèle par défaut', user)
    }
    setShowSetDefault(false)
    onClose()
  }

  return (
    <div className="space-y-5">
      {/* Header with close */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Nouveau modèle</h1>
          <p className="text-slate-500 text-sm">Assistant de création en 5 étapes</p>
        </div>
        <button onClick={onClose} className="btn-ghost flex items-center gap-2"><X className="w-4 h-4" /> Annuler</button>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-1">
        {WIZARD_STEPS.map((label, i) => (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${i < step ? 'bg-success-500 text-white' : i === step ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-sm font-medium hidden sm:inline ${i === step ? 'text-brand-700' : i < step ? 'text-success-700' : 'text-slate-400'}`}>{label}</span>
            </div>
            {i < WIZARD_STEPS.length - 1 && <div className={`h-0.5 flex-1 mx-2 rounded ${i < step ? 'bg-success-400' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="card p-6 min-h-[400px]">
        {step === 0 && <StepInfo info={info} setInfo={setInfo} />}
        {step === 1 && (
          <StepImport
            file={file} parsing={parsing} parseError={parseError} parseResult={parseResult}
            onFileSelect={handleFileSelect} fileInputRef={fileInputRef}
            selectedSheet={selectedSheet} setSelectedSheet={setSelectedSheet}
          />
        )}
        {step === 2 && (
          <StepFields
            fields={fields} setFields={setFields}
            parseResult={parseResult} selectedSheet={selectedSheet}
            customFields={customFields} setCustomFields={setCustomFields}
          />
        )}
        {step === 3 && (
          <StepPreview
            students={students} previewStudent={previewStudent} setPreviewStudent={setPreviewStudent}
            previewHtml={previewHtml} doPreview={doPreview} parseResult={parseResult}
            fields={fields} school={school}
          />
        )}
        {step === 4 && (
          <StepSummary
            info={info} file={file} fields={fields} customFields={customFields}
            parseResult={parseResult} saving={saving} saved={savedTemplate !== null}
            showSetDefault={showSetDefault} setShowSetDefault={setShowSetDefault}
            onSetDefault={confirmSetDefault} onClose={onClose}
          />
        )}
      </div>

      {/* Navigation buttons */}
      {step < 4 && (
        <div className="flex justify-between">
          <button onClick={prev} disabled={step === 0} className="btn-ghost flex items-center gap-2 disabled:opacity-30">
            <ArrowLeft className="w-4 h-4" /> Précédent
          </button>
          <button onClick={next} disabled={!canNext()} className="btn-primary flex items-center gap-2 disabled:opacity-30">
            Suivant <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
      {step === 4 && !savedTemplate && (
        <div className="flex justify-end">
          <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Enregistrer le modèle
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================================
// STEP 1 — Informations
// ============================================================
function StepInfo({ info, setInfo }: { info: any; setInfo: (v: any) => void }) {
  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-lg font-display font-bold text-slate-800 mb-1">Informations du modèle</h2>
        <p className="text-sm text-slate-500">Décrivez votre document. Ces informations vous aideront à l'identifier.</p>
      </div>

      <div><label className="label">Nom du modèle *</label>
        <input className="input" required value={info.name} onChange={e => setInfo({ ...info, name: e.target.value })}
          placeholder="Ex. Fiche d'inscription 2026-2027" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">Catégorie *</label>
          <select className="input" value={info.category} onChange={e => setInfo({ ...info, category: e.target.value })}>
            {DOC_CATEGORIES_UI.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>
        <div><label className="label">Type de document *</label>
          <select className="input" value={info.doc_type} onChange={e => setInfo({ ...info, doc_type: e.target.value })}>
            {DOC_TYPES_UI.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div><label className="label">Orientation</label>
          <select className="input" value={info.orientation} onChange={e => setInfo({ ...info, orientation: e.target.value })}>
            <option value="portrait">Portrait</option>
            <option value="landscape">Paysage</option>
          </select>
        </div>
        <div><label className="label">Format</label>
          <select className="input" value={info.page_format} onChange={e => setInfo({ ...info, page_format: e.target.value })}>
            <option value="A4">A4</option>
            <option value="A5">A5</option>
          </select>
        </div>
        <div><label className="label">Année scolaire</label>
          <input className="input" value={info.academic_year} onChange={e => setInfo({ ...info, academic_year: e.target.value })} />
        </div>
      </div>

      <div>
        <label className="label">Type de génération</label>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setInfo({ ...info, generation_mode: 'single' })}
            className={`p-4 rounded-lg border-2 text-left transition ${info.generation_mode === 'single' ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <FileText className="w-5 h-5 text-brand-600 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Document individuel</p>
            <p className="text-xs text-slate-500">Un élève par document (fiche, bulletin, certificat…)</p>
          </button>
          <button type="button" onClick={() => setInfo({ ...info, generation_mode: 'collective' })}
            className={`p-4 rounded-lg border-2 text-left transition ${info.generation_mode === 'collective' ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <FileSpreadsheet className="w-5 h-5 text-success-600 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Tableau / Liste collective</p>
            <p className="text-xs text-slate-500">Plusieurs élèves dans un tableau (liste, état…)</p>
          </button>
        </div>
      </div>

      <div><label className="label">Description (facultatif)</label>
        <input className="input" value={info.description} onChange={e => setInfo({ ...info, description: e.target.value })}
          placeholder="Ex. Modèle officiel de fiche d'inscription utilisé par notre établissement." />
      </div>
    </div>
  )
}

// ============================================================
// STEP 2 — Import
// ============================================================
function StepImport({ file, parsing, parseError, parseResult, onFileSelect, fileInputRef, selectedSheet, setSelectedSheet }: any) {
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) onFileSelect(f)
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-lg font-display font-bold text-slate-800 mb-1">Importez le modèle de votre établissement</h2>
        <p className="text-sm text-slate-500">Utilisez votre propre document Word, Excel ou PDF. ASSOUNGA conservera sa mise en page et vous permettra d'associer les données scolaires.</p>
      </div>

      {/* Format selection */}
      <div className="flex gap-2">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-50 text-brand-700 text-sm font-medium"><FileText className="w-4 h-4" /> Word (.docx)</div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-success-50 text-success-700 text-sm font-medium"><FileSpreadsheet className="w-4 h-4" /> Excel (.xlsx)</div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-danger-50 text-danger-700 text-sm font-medium"><FileType className="w-4 h-4" /> PDF (.pdf)</div>
      </div>

      {!file ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition ${dragOver ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50'}`}
        >
          <div className="text-5xl mb-3">📄</div>
          <p className="text-slate-700 font-medium mb-1">Glissez votre fichier ici</p>
          <p className="text-sm text-slate-400 mb-4">ou</p>
          <button type="button" className="btn-primary mx-auto">Choisir un fichier</button>
          <p className="text-xs text-slate-400 mt-4">Word (.docx) · Excel (.xlsx) · PDF (.pdf) — Max 10 Mo</p>
          <input ref={fileInputRef} type="file" accept=".docx,.xlsx,.pdf" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileSelect(f) }} />
        </div>
      ) : parsing ? (
        <div className="text-center py-12">
          <Loader2 className="w-10 h-10 text-brand-600 mx-auto animate-spin mb-3" />
          <p className="text-slate-600 font-medium">Analyse du fichier en cours…</p>
          <p className="text-sm text-slate-400">ASSOUNGA détecte automatiquement les champs</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* File info */}
          <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-3xl">
              {parseResult?.type === 'docx' ? '📄' : parseResult?.type === 'xlsx' ? '📊' : '📕'}
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">
                {formatFileSize(file.size)} · {parseResult?.type === 'docx' ? `${parseResult.docx?.pagesEstimate} page(s)` :
                  parseResult?.type === 'xlsx' ? `${parseResult.excel?.sheetNames.length} feuille(s)` :
                  parseResult?.type === 'pdf' ? `${parseResult.pdf?.pages} page(s)` : ''}
              </p>
            </div>
            <button type="button" onClick={() => { fileInputRef.current?.click() }} className="btn-ghost text-sm">Remplacer</button>
            <input ref={fileInputRef} type="file" accept=".docx,.xlsx,.pdf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileSelect(f) }} />
          </div>

          {/* Parse error */}
          {parseError && (
            <div className="p-4 rounded-lg bg-warning-50 border border-warning-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-warning-800">{parseError}</p>
                {parseResult?.pdf?.isScanned && (
                  <p className="text-xs text-warning-700 mt-1">Vous pouvez continuer, mais les champs devront être associés manuellement à l'étape suivante.</p>
                )}
              </div>
            </div>
          )}

          {/* Excel sheets */}
          {parseResult?.excel && parseResult.excel.sheets.length > 0 && (
            <div>
              <p className="label">Feuilles détectées dans le classeur</p>
              <div className="space-y-2">
                {parseResult.excel.sheets.map((sheet: any) => (
                  <button key={sheet.name} type="button"
                    onClick={() => setSelectedSheet(sheet.name)}
                    className={`w-full text-left p-3 rounded-lg border transition ${selectedSheet === sheet.name ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">📊 {sheet.name}</span>
                      <span className="text-xs text-slate-400">{sheet.rowCount} lignes · {sheet.colCount} colonnes</span>
                    </div>
                    {sheet.headers.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {sheet.headers.slice(0, 6).map((h: string, i: number) => (
                          <span key={i} className="badge bg-white text-slate-600 text-[10px]">{h || '(vide)'}</span>
                        ))}
                        {sheet.headers.length > 6 && <span className="text-xs text-slate-400">+{sheet.headers.length - 6}</span>}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Parsed preview */}
          {parseResult?.docx && (
            <div>
              <p className="label">Aperçu du contenu détecté</p>
              <div className="max-h-[200px] overflow-y-auto p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 whitespace-pre-wrap">
                {parseResult.docx.text.slice(0, 500)}…
              </div>
              <div className="flex gap-3 mt-2 text-xs text-slate-500">
                {parseResult.docx.hasTables && <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-success-600" /> Tableaux détectés</span>}
                {parseResult.docx.hasImages && <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-success-600" /> Images détectées</span>}
                <span className="flex items-center gap-1"><Wand2 className="w-3 h-3 text-brand-600" /> Champs analysés</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================
// STEP 3 — Field Association
// ============================================================
function StepFields({ fields, setFields, parseResult, selectedSheet, customFields, setCustomFields }: any) {
  const [activeCat, setActiveCat] = useState('')
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [newCustom, setNewCustom] = useState({ name: '', type: 'Texte' })

  const detectedCount = fields.filter((f: any) => f.fieldKey).length
  const undetectedCount = fields.filter((f: any) => !f.fieldKey).length

  const updateField = (index: number, fieldKey: string | null) => {
    setFields(fields.map((f: any, i: number) => i === index ? { ...f, fieldKey } : f))
  }

  const removeField = (index: number) => {
    setFields(fields.filter((_: any, i: number) => i !== index))
  }

  const addCustomField = () => {
    if (!newCustom.name.trim()) return
    setCustomFields([...customFields, { ...newCustom }])
    setNewCustom({ name: '', type: 'Texte' })
    setShowCustomForm(false)
  }

  // Excel sheet data
  const currentSheet = parseResult?.excel?.sheets.find((s: any) => s.name === selectedSheet)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-display font-bold text-slate-800 mb-1">Associez les champs</h2>
        <p className="text-sm text-slate-500">Pour chaque zone détectée dans votre document, choisissez la donnée ASSOUNGA correspondante.</p>
      </div>

      {/* Detection summary */}
      <div className="flex gap-3">
        <div className="flex-1 p-3 rounded-lg bg-success-50 border border-success-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-success-600" />
          <span className="text-sm font-medium text-success-800">{detectedCount} champ(s) reconnu(s) automatiquement</span>
        </div>
        {undetectedCount > 0 && (
          <div className="flex-1 p-3 rounded-lg bg-warning-50 border border-warning-200 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning-600" />
            <span className="text-sm font-medium text-warning-800">{undetectedCount} champ(s) à vérifier</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Left: ASSOUNGA fields */}
        <div className="card p-4 lg:col-span-1 max-h-[500px] overflow-y-auto">
          <p className="section-title text-sm mb-3">Données ASSOUNGA</p>
          <p className="text-xs text-slate-400 mb-3">Cliquez sur une donnée puis associez-la à une zone ci-contre</p>
          <div className="space-y-3">
            {FIELD_CATEGORIES.map(cat => {
              const catFields = ALL_VISUAL_FIELDS.filter(f => f.category === cat.key)
              if (catFields.length === 0) return null
              return (
                <div key={cat.key}>
                  <button type="button" onClick={() => setActiveCat(activeCat === cat.key ? '' : cat.key)}
                    className="w-full text-left text-xs font-bold uppercase tracking-wide text-slate-500 py-1 flex items-center gap-1">
                    <ChevronRight className={`w-3 h-3 transition ${activeCat === cat.key ? 'rotate-90' : ''}`} /> {cat.label}
                  </button>
                  {(activeCat === cat.key || !activeCat) && (
                    <div className="flex flex-wrap gap-1 ml-3 mb-2">
                      {catFields.map(f => (
                        <span key={f.key} className="px-2 py-1 rounded text-[10px] font-medium bg-brand-50 text-brand-700 border border-brand-100"
                          title={f.description} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', f.key)}>
                          {f.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Custom fields */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            {showCustomForm ? (
              <div className="space-y-2 p-3 rounded-lg bg-slate-50">
                <input className="input text-sm" placeholder="Nom du champ" value={newCustom.name} onChange={e => setNewCustom({ ...newCustom, name: e.target.value })} />
                <select className="input text-sm" value={newCustom.type} onChange={e => setNewCustom({ ...newCustom, type: e.target.value })}>
                  {['Texte', 'Nombre', 'Date', 'Image', 'Signature', 'Case à cocher', 'Liste'].map(t => <option key={t}>{t}</option>)}
                </select>
                <div className="flex gap-2">
                  <button type="button" onClick={addCustomField} className="btn-primary text-sm flex-1">Ajouter</button>
                  <button type="button" onClick={() => setShowCustomForm(false)} className="btn-ghost text-sm">Annuler</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setShowCustomForm(true)} className="w-full py-2 rounded-lg border border-dashed border-slate-300 text-sm text-slate-500 hover:border-brand-400 hover:text-brand-600 transition">
                + Créer un champ personnalisé
              </button>
            )}
            {customFields.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {customFields.map((cf: any, i: number) => (
                  <span key={i} className="px-2 py-1 rounded text-[10px] font-medium bg-warning-50 text-warning-700 border border-warning-100">{cf.name} ({cf.type})</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Document fields to associate */}
        <div className="card p-4 lg:col-span-2 max-h-[500px] overflow-y-auto">
          <p className="section-title text-sm mb-3">Zones détectées dans votre document</p>

          {currentSheet && (
            <div className="mb-4 p-3 rounded-lg bg-success-50 border border-success-200 text-sm text-success-800">
              <strong>Feuille Excel:</strong> {selectedSheet} · {currentSheet.headers.length} colonnes
            </div>
          )}

          {fields.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <p>Aucune zone détectée. Vous pouvez ajouter des champs manuellement.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {fields.map((f: any, i: number) => (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-lg border ${f.fieldKey ? 'border-success-200 bg-success-50/30' : 'border-warning-200 bg-warning-50/30'}`}>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">{f.label}</p>
                    {f.isColumn && f.column && <span className="text-xs text-slate-400">Colonne {f.column}</span>}
                  </div>
                  {f.fieldKey ? (
                    <div className="flex items-center gap-2">
                      <span className="badge bg-success-100 text-success-700"><Link2 className="w-3 h-3" /> {getFieldLabel(f.fieldKey)}</span>
                      <button type="button" onClick={() => updateField(i, null)} className="p-1 rounded hover:bg-white text-slate-400" title="Dissocier"><Unlink className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <select className="input text-sm max-w-[200px]" value="" onChange={e => updateField(i, e.target.value || null)}>
                      <option value="">— Associer —</option>
                      {ALL_VISUAL_FIELDS.map(vf => <option key={vf.key} value={vf.key}>{vf.label}</option>)}
                    </select>
                  )}
                  <button type="button" onClick={() => removeField(i)} className="p-1 rounded text-slate-300 hover:text-danger-600"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {/* Excel preview */}
          {currentSheet && currentSheet.headers.length > 0 && (
            <div className="mt-4">
              <p className="label">Aperçu du tableau</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border border-slate-200 rounded-lg">
                  <thead className="bg-slate-50">
                    <tr>
                      {currentSheet.headers.map((h: string, i: number) => (
                        <th key={i} className="px-2 py-1.5 text-left font-medium text-slate-600 border-r border-slate-100">{h || '(vide)'}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentSheet.rows.slice(0, 3).map((row: string[], ri: number) => (
                      <tr key={ri} className="border-t border-slate-100">
                        {currentSheet.headers.map((_: string, ci: number) => (
                          <td key={ci} className="px-2 py-1.5 text-slate-500 border-r border-slate-50">{row[ci] || '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// STEP 4 — Preview
// ============================================================
function StepPreview({ students, previewStudent, setPreviewStudent, previewHtml, doPreview, parseResult, fields, school }: any) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-display font-bold text-slate-800 mb-1">Aperçu avec un vrai élève</h2>
        <p className="text-sm text-slate-500">Vérifiez le rendu de votre document avec les données réelles d'un élève.</p>
      </div>

      <div className="flex gap-3 items-end">
        <div className="flex-1">
          <label className="label">Choisir un élève</label>
          <select className="input" value={previewStudent} onChange={e => setPreviewStudent(e.target.value)}>
            <option value="">— Sélectionner un élève —</option>
            {students.map((s: Student) => <option key={s.id} value={s.id}>{s.last_name} {s.first_name} ({s.class_name})</option>)}
          </select>
        </div>
        <button onClick={doPreview} disabled={!previewStudent} className="btn-primary flex items-center gap-2 disabled:opacity-30">
          <Eye className="w-4 h-4" /> Prévisualiser
        </button>
      </div>

      {students.length === 0 && (
        <div className="p-4 rounded-lg bg-warning-50 border border-warning-200 text-sm text-warning-800">
          Aucun élève actif trouvé. Ajoutez d'abord des élèves pour tester l'aperçu.
        </div>
      )}

      {previewHtml && (
        <div className="card p-6">
          <div className="border border-slate-200 rounded-lg p-8 bg-white max-w-[800px] mx-auto overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      )}

      {/* Fields summary */}
      <div className="card p-4">
        <p className="section-title text-sm mb-2">Champs associés ({fields.filter((f: any) => f.fieldKey).length})</p>
        <div className="flex flex-wrap gap-1.5">
          {fields.filter((f: any) => f.fieldKey).map((f: any, i: number) => (
            <span key={i} className="badge bg-brand-50 text-brand-700 text-xs">{f.label} → {getFieldLabel(f.fieldKey)}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// STEP 5 — Summary
// ============================================================
function StepSummary({ info, file, fields, customFields, parseResult, saving, saved, showSetDefault, setShowSetDefault, onSetDefault, onClose }: any) {
  const detectedCount = fields.filter((f: any) => f.fieldKey).length
  const undetectedCount = fields.filter((f: any) => !f.fieldKey).length

  if (saved) {
    return (
      <div className="text-center py-8 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-success-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-success-600" />
        </div>
        <h2 className="text-xl font-display font-bold text-slate-800 mb-2">Modèle enregistré !</h2>
        <p className="text-sm text-slate-500 mb-6">Votre modèle « {info.name} » est prêt à être utilisé.</p>

        {showSetDefault ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-brand-50 border border-brand-200">
              <p className="text-sm font-medium text-brand-800 mb-3">Voulez-vous utiliser ce modèle comme modèle par défaut pour ce type de document ?</p>
              <div className="flex gap-2 justify-center">
                <button onClick={() => onSetDefault(true)} className="btn-primary">Oui, définir par défaut</button>
                <button onClick={() => onSetDefault(false)} className="btn-ghost">Non</button>
              </div>
            </div>
          </div>
        ) : (
          <button onClick={onClose} className="btn-primary">Retour aux modèles</button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-lg font-display font-bold text-slate-800 mb-1">Résumé du modèle</h2>
        <p className="text-sm text-slate-500">Vérifiez les informations avant d'enregistrer.</p>
      </div>

      <div className="space-y-3">
        <SummaryRow label="Nom" value={info.name} />
        <SummaryRow label="Type" value={DOC_TYPES_UI.find(t => t.key === info.doc_type)?.label || info.doc_type} />
        <SummaryRow label="Catégorie" value={DOC_CATEGORIES_UI.find(c => c.key === info.category)?.label || info.category} />
        <SummaryRow label="Format" value={`${info.page_format} ${info.orientation === 'landscape' ? 'Paysage' : 'Portrait'}`} />
        <SummaryRow label="Année scolaire" value={info.academic_year} />
        <SummaryRow label="Génération" value={info.generation_mode === 'single' ? 'Document individuel' : 'Tableau collectif'} />
        {file && <SummaryRow label="Fichier" value={file.name} />}
        <SummaryRow label="Champs associés" value={`${detectedCount} champ(s)`} />
        {undetectedCount > 0 && <SummaryRow label="Champs non associés" value={`${undetectedCount} champ(s)`} />}
        {customFields.length > 0 && <SummaryRow label="Champs personnalisés" value={`${customFields.length} champ(s)`} />}
      </div>

      <div className="p-4 rounded-lg bg-success-50 border border-success-200 flex items-center gap-2">
        <CheckCircle2 className="w-5 h-5 text-success-600" />
        <span className="text-sm font-medium text-success-800">Prêt à être enregistré et utilisé</span>
      </div>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-100">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-800">{value}</span>
    </div>
  )
}

// ============================================================
// SYSTEM TEMPLATES TAB
// ============================================================
function SystemTab({ school, onDone }: { school: School; onDone: () => void }) {
  const { user } = useAuth()
  const [imported, setImported] = useState<Set<string>>(new Set())

  const importTemplate = async (tpl: typeof SYSTEM_TEMPLATES[0]) => {
    await supabase.from('document_templates').insert({
      school_id: school.id, name: tpl.name, doc_type: tpl.doc_type, category: tpl.category,
      description: tpl.description, content: tpl.content, is_active: true, is_default: false,
      version: 1, academic_year: CURRENT_YEAR, source_file_type: 'html',
      created_by: user?.id ?? null, created_by_name: user?.email ?? '—',
    })
    setImported(prev => new Set(prev).add(tpl.name))
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 bg-brand-50/50 border-brand-100 flex items-start gap-3">
        <Shield className="w-5 h-5 text-brand-600 mt-0.5 shrink-0" />
        <p className="text-sm text-slate-600">Ces modèles système sont fournis par ASSOUNGA SCOLAIRE. Importez un modèle pour l'adapter à votre établissement. Vous pourrez ensuite le personnaliser librement.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SYSTEM_TEMPLATES.map(tpl => (
          <div key={tpl.name} className="card p-5">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"><FileCode className="w-5 h-5" /></div>
                <div>
                  <p className="font-display font-semibold text-slate-800 text-sm">{tpl.name}</p>
                  <p className="text-xs text-slate-400">{DOC_CATEGORY_LABELS[tpl.category] ?? tpl.category}</p>
                </div>
              </div>
            </div>
            {tpl.description && <p className="text-xs text-slate-500 mb-3">{tpl.description}</p>}
            <button onClick={() => importTemplate(tpl)} disabled={imported.has(tpl.name)}
              className={`w-full py-2 rounded-lg text-sm font-semibold transition ${imported.has(tpl.name) ? 'bg-success-100 text-success-700' : 'btn-primary'}`}>
              {imported.has(tpl.name) ? <><CheckCircle2 className="w-4 h-4" /> Importé</> : <><Download className="w-4 h-4" /> Importer</>}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// VERSIONS TAB
// ============================================================
function VersionsTab({ school }: { school: School }) {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [versions, setVersions] = useState<DocumentTemplateVersion[]>([])

  const load = async () => {
    const { data } = await supabase.from('document_templates').select('*').eq('school_id', school.id).order('name')
    setTemplates(data as DocumentTemplate[])
  }

  useEffect(() => { load() }, [school.id])

  const loadVersions = async (tplId: string) => {
    setSelected(tplId)
    const { data } = await supabase.from('document_template_versions').select('*').eq('template_id', tplId).order('version_number', { ascending: false })
    setVersions(data as DocumentTemplateVersion[])
  }

  const restore = async (v: DocumentTemplateVersion) => {
    if (!confirm(`Restaurer la version ${v.version_number} ?`)) return
    const tpl = templates.find(t => t.id === selected)
    if (!tpl) return
    await supabase.from('document_templates').update({
      content: v.content, version: tpl.version + 1, updated_at: new Date().toISOString(),
    }).eq('id', tpl.id)
    loadVersions(tpl.id); load()
  }

  return (
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="card p-4 space-y-1 lg:col-span-1">
        <p className="section-title text-sm mb-3 px-2">Modèles</p>
        {templates.map(t => (
          <button key={t.id} onClick={() => loadVersions(t.id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg transition ${selected === t.id ? 'bg-brand-50 border border-brand-200' : 'hover:bg-slate-50'}`}>
            <p className="text-sm font-medium text-slate-700 truncate">{t.name}</p>
            <p className="text-xs text-slate-400">v{t.version} (actuelle)</p>
          </button>
        ))}
        {templates.length === 0 && <p className="text-sm text-slate-400 px-3 py-4">Aucun modèle.</p>}
      </div>

      <div className="card p-5 lg:col-span-2">
        {!selected ? (
          <div className="text-center py-12 text-slate-400"><Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p>Sélectionnez un modèle pour voir ses versions</p></div>
        ) : versions.length === 0 ? (
          <div className="text-center py-12 text-slate-400"><p>Aucune version antérieure. Les versions sont créées à chaque modification.</p></div>
        ) : (
          <div className="space-y-3">
            <h3 className="section-title">Historique des versions</h3>
            {versions.map(v => (
              <div key={v.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-700">Version {v.version_number}</p>
                  <p className="text-xs text-slate-400">Par {v.modified_by_name} · {formatDate(v.created_at)}</p>
                </div>
                <button onClick={() => restore(v)} className="text-sm text-brand-600 font-medium px-2"><RefreshCw className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================
// HISTORY TAB
// ============================================================
function HistoryTab({ school }: { school: School }) {
  const [history, setHistory] = useState<DocumentHistoryEntry[]>([])

  const load = async () => {
    const { data } = await supabase.from('document_history').select('*').eq('school_id', school.id).order('created_at', { ascending: false }).limit(100)
    setHistory(data as DocumentHistoryEntry[])
  }

  useEffect(() => { load() }, [school.id])

  if (history.length === 0) return <div className="card p-10 text-center text-slate-400"><History className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p>Aucun document généré pour le moment.</p></div>

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">N°</th>
              <th className="text-left px-4 py-3 font-semibold">Type</th>
              <th className="text-left px-4 py-3 font-semibold">Élève</th>
              <th className="text-left px-4 py-3 font-semibold hidden sm:table-cell">Modèle</th>
              <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Date</th>
              <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Par</th>
            </tr>
          </thead>
          <tbody>
            {history.map(h => (
              <tr key={h.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                <td className="px-4 py-3 font-mono text-xs text-brand-700">{h.doc_number ?? '—'}</td>
                <td className="px-4 py-3 text-slate-700">{DOC_TYPE_LABELS[h.doc_type] ?? h.doc_type}</td>
                <td className="px-4 py-3 text-slate-700">{h.student_name ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500 hidden sm:table-cell text-xs">{h.template_name} (v{h.template_version})</td>
                <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{formatDate(h.created_at)}</td>
                <td className="px-4 py-3 text-slate-500 hidden lg:table-cell text-xs">{h.generated_by_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ============================================================
// IDENTITY TAB
// ============================================================
function IdentityTab({ school }: { school: School }) {
  const [identity, setIdentity] = useState<SchoolIdentity | null>(null)
  const [form, setForm] = useState({ motto: '', website: '', director_name: '', director_function: 'Directeur', stamp_path: '', director_signature_path: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data } = await supabase.from('school_identity').select('*').eq('school_id', school.id).maybeSingle()
    if (data) {
      setIdentity(data as SchoolIdentity)
      setForm({
        motto: (data as SchoolIdentity).motto ?? '', website: (data as SchoolIdentity).website ?? '',
        director_name: (data as SchoolIdentity).director_name ?? '', director_function: (data as SchoolIdentity).director_function ?? 'Directeur',
        stamp_path: (data as SchoolIdentity).stamp_path ?? '', director_signature_path: (data as SchoolIdentity).director_signature_path ?? '',
      })
    }
  }

  useEffect(() => { load() }, [school.id])

  const save = async () => {
    setSaving(true)
    if (identity) {
      await supabase.from('school_identity').update({
        motto: form.motto, website: form.website, director_name: form.director_name,
        director_function: form.director_function, stamp_path: form.stamp_path,
        director_signature_path: form.director_signature_path, updated_at: new Date().toISOString(),
      }).eq('id', identity.id)
    } else {
      await supabase.from('school_identity').insert({
        school_id: school.id, motto: form.motto, website: form.website,
        director_name: form.director_name, director_function: form.director_function,
        stamp_path: form.stamp_path, director_signature_path: form.director_signature_path,
      })
    }
    setSaving(false); load()
  }

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="card p-5 space-y-4">
        <h3 className="section-title">Identité de l'établissement</h3>
        <div><label className="label">Devise / Slogan</label><input className="input" value={form.motto} onChange={e => setForm({ ...form, motto: e.target.value })} placeholder="Ex. Savoir, Discipline, Réussite" /></div>
        <div><label className="label">Site web</label><input className="input" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="www.ecole.cg" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Nom du directeur</label><input className="input" value={form.director_name} onChange={e => setForm({ ...form, director_name: e.target.value })} placeholder="Jean DUPONT" /></div>
          <div><label className="label">Fonction</label><input className="input" value={form.director_function} onChange={e => setForm({ ...form, director_function: e.target.value })} /></div>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Enregistrer</button>
      </div>

      <div className="card p-5 space-y-4">
        <h3 className="section-title">Signature et cachet</h3>
        <div>
          <label className="label">Chemin signature du directeur</label>
          <input className="input" value={form.director_signature_path} onChange={e => setForm({ ...form, director_signature_path: e.target.value })} placeholder="storage path" />
        </div>
        <div>
          <label className="label">Chemin cachet officiel</label>
          <input className="input" value={form.stamp_path} onChange={e => setForm({ ...form, stamp_path: e.target.value })} placeholder="storage path" />
        </div>
        <div className="p-3 rounded-lg bg-info-50/50 border border-info-100">
          <p className="text-xs text-info-700">Les informations d'identité alimentent automatiquement les champs de vos documents (nom de l'établissement, directeur, cachet, devise, etc.).</p>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// Helpers
// ============================================================
async function logActivity(schoolId: string, templateId: string, templateName: string, action: string, description: string, user: any) {
  await supabase.from('template_activity_log').insert({
    school_id: schoolId, template_id: templateId, template_name: templateName,
    action, description, user_id: user?.id ?? null, user_name: user?.email ?? '—',
  })
}

function buildHtmlFromFields(fields: { label: string; fieldKey: string | null }[], info: any): string {
  const rows = fields.filter(f => f.fieldKey).map(f => `<p><strong>${f.label}:</strong> {{${f.fieldKey}}}</p>`).join('\n')
  return `<div style="text-align:center; margin-bottom:20px;">
<h1>{{nom_ecole}}</h1>
<p>{{adresse_ecole}} · {{telephone_ecole}}</p>
<hr/>
<h2>${info.name}</h2>
<p>${info.academic_year}</p>
</div>
${rows}
<div style="margin-top:40px; text-align:right;">
<p>Le Directeur<br/>{{nom_directeur}}</p>
<p>{{cachet_ecole}}</p>
</div>`
}

function generatePDFFromContent(content: string, school: School, orientation: string) {
  const orientationArg = orientation === 'landscape' ? 'landscape' : 'portrait'
  const eng = new PdfEngine({
    name: school.name, short_name: school.short_name, address: school.address,
    city: school.city, country: school.country, phone: school.phone, email: school.email,
    primary_color: school.primary_color, secondary_color: school.secondary_color, logoDataUrl: null,
  } as SchoolInfo, orientationArg as any)

  const text = content.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, '').trim()
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)

  eng.doc.setFontSize(10)
  eng.doc.setTextColor(40, 45, 55)
  for (const line of lines) {
    eng.checkPage(7)
    if (line.startsWith('|')) {
      const cells = line.split('|').map(c => c.trim()).filter(Boolean)
      if (cells.length > 0 && !line.includes('---')) {
        eng.doc.setFont('helvetica', 'normal')
        eng.doc.setFontSize(8)
        eng.doc.text(cells.join('  ·  '), MARGIN, eng.y + 4)
        eng.y += 6
      }
    } else {
      eng.doc.setFontSize(10)
      eng.doc.text(line.slice(0, 95), MARGIN, eng.y + 4)
      eng.y += 6
    }
  }
  eng.save(`document_${Date.now()}.pdf`)
}
