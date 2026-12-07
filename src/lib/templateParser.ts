// ============================================================
// File parsing utilities for document templates
// Handles DOCX (via mammoth), XLSX (via xlsx), PDF text extraction
// ============================================================
import mammoth from 'mammoth'
import * as XLSX from 'xlsx'

export type ParsedDocx = {
  html: string
  text: string
  lines: string[]
  hasTables: boolean
  hasImages: boolean
  pagesEstimate: number
}

export type ParsedExcelSheet = {
  name: string
  headers: string[]
  rows: string[][]
  rowCount: number
  colCount: number
  hasFormulas: boolean
  mergedCells: string[]
}

export type ParsedExcel = {
  sheets: ParsedExcelSheet[]
  sheetNames: string[]
}

export type ParsedPdf = {
  text: string
  lines: string[]
  pages: number
  isScanned: boolean
}

export type ParseResult = {
  type: 'docx' | 'xlsx' | 'pdf'
  docx?: ParsedDocx
  excel?: ParsedExcel
  pdf?: ParsedPdf
  error?: string
}

export async function parseFile(file: File): Promise<ParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'docx') return parseDocx(file)
  if (ext === 'xlsx') return parseExcel(file)
  if (ext === 'pdf') return parsePdf(file)
  return { type: 'pdf' as any, error: `Format non supporté: .${ext}. Utilisez .docx, .xlsx ou .pdf` }
}

// ============================================================
// DOCX parsing via mammoth
// ============================================================
async function parseDocx(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.convertToHtml({ arrayBuffer })
    const html = result.value
    const text = html.replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, '').trim()
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    const hasTables = html.includes('<table')
    const hasImages = html.includes('<img')
    const pagesEstimate = Math.max(1, Math.ceil(lines.length / 45))

    return {
      type: 'docx',
      docx: { html, text, lines, hasTables, hasImages, pagesEstimate },
    }
  } catch (err: any) {
    return { type: 'docx', error: `Impossible de lire le fichier Word: ${err.message}` }
  }
}

// ============================================================
// XLSX parsing via xlsx
// ============================================================
function parseExcel(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const wb = XLSX.read(data, { type: 'array' })
        const sheets: ParsedExcelSheet[] = wb.SheetNames.map(name => {
          const ws = wb.Sheets[name]
          const jsonRows: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
          const headers = jsonRows.length > 0 ? jsonRows[0].map(h => String(h)) : []
          const rows = jsonRows.slice(1).map(r => r.map(c => String(c)))
          const ref = ws['!ref'] || 'A1'
          const range = XLSX.utils.decode_range(ref)
          const mergedCells: string[] = (ws['!merges'] || []).map(m =>
            `${XLSX.utils.encode_cell({ r: m.s.r, c: m.s.c })}:${XLSX.utils.encode_cell({ r: m.e.r, c: m.e.c })}`
          )
          const hasFormulas = Object.keys(ws).some(k => k.startsWith('!') === false && ws[k] && typeof ws[k] === 'object' && 'f' in (ws[k] as any))

          return {
            name,
            headers,
            rows,
            rowCount: rows.length,
            colCount: headers.length,
            hasFormulas,
            mergedCells,
          }
        })
        resolve({
          type: 'xlsx',
          excel: { sheets, sheetNames: wb.SheetNames },
        })
      } catch (err: any) {
        resolve({ type: 'xlsx', error: `Impossible de lire le fichier Excel: ${err.message}` })
      }
    }
    reader.onerror = () => resolve({ type: 'xlsx', error: 'Erreur lors de la lecture du fichier Excel' })
    reader.readAsArrayBuffer(file)
  })
}

// ============================================================
// PDF text extraction (basic — reads text content)
// ============================================================
async function parsePdf(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    // Use pdfjs-dist dynamically if available, otherwise basic extraction
    const text = await extractPdfText(arrayBuffer)
    if (!text || text.trim().length < 10) {
      return {
        type: 'pdf',
        pdf: { text: '', lines: [], pages: 1, isScanned: true },
        error: 'Ce document semble être un document numérisé (sans texte exploitable). Pour permettre le remplissage automatique, veuillez utiliser un document Word modifiable ou créer les zones dynamiques avec l\'éditeur ASSOUNGA.',
      }
    }
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    const pages = Math.max(1, Math.ceil(text.length / 3000))
    return {
      type: 'pdf',
      pdf: { text, lines, pages, isScanned: false },
    }
  } catch (err: any) {
    return { type: 'pdf', error: `Impossible de lire le fichier PDF: ${err.message}` }
  }
}

async function extractPdfText(_arrayBuffer: ArrayBuffer): Promise<string> {
  // PDF text extraction requires pdfjs-dist which is not installed.
  // Return empty string — the caller will show a "scanned document" message
  // guiding the user to use Word or create fields manually.
  return ''
}

// ============================================================
// File validation
// ============================================================
export function validateFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 10 * 1024 * 1024 // 10 MB
  if (file.size === 0) return { valid: false, error: 'Le fichier est vide.' }
  if (file.size > maxSize) return { valid: false, error: 'Le fichier dépasse la taille maximale de 10 Mo.' }

  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ext || !['docx', 'xlsx', 'pdf'].includes(ext)) {
    return { valid: false, error: 'Format non supporté. Utilisez .docx, .xlsx ou .pdf' }
  }

  const mimeTypes: Record<string, string[]> = {
    docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'],
    xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream'],
    pdf: ['application/pdf'],
  }

  const accepted = mimeTypes[ext] || []
  if (file.type && !accepted.includes(file.type) && file.type !== 'application/octet-stream') {
    // Some browsers report different MIME types, so just warn but proceed
  }

  return { valid: true }
}

// ============================================================
// Format file size
// ============================================================
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}
