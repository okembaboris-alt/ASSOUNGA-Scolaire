import jsPDF from 'jspdf'

export type SchoolInfo = {
  name: string
  short_name: string
  address: string
  city: string
  country: string
  phone: string
  email: string
  primary_color: string
  secondary_color: string
  logoDataUrl: string | null
}

export type StudentInfo = {
  first_name: string
  last_name: string
  registration_number: string
  birth_date: string | null
  class_name: string
  level_name: string
  gender: string
  guardian_name: string
  guardian_phone: string
  photo_url: string | null
  status: string
}

const hexToRgb = (hex: string): [number, number, number] => {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i)
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [14, 44, 88]
}

export const MARGIN = 15
export const PAGE_W = 210
export const PAGE_H = 297
export const CONTENT_W = PAGE_W - MARGIN * 2

export class PdfEngine {
  doc: jsPDF
  y: number
  school: SchoolInfo
  primary: [number, number, number]
  secondary: [number, number, number]
  lightBg: [number, number, number]
  lineColor: [number, number, number]
  page: number = 1

  constructor(school: SchoolInfo, orientation: 'portrait' | 'landscape' = 'portrait') {
    this.doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' })
    this.y = MARGIN
    this.school = school
    this.primary = hexToRgb(school.primary_color || '#1d3263')
    this.secondary = hexToRgb(school.secondary_color || '#e23b3b')
    this.lightBg = [248, 250, 252]
    this.lineColor = [220, 228, 236]
  }

  addLogo(x: number, y: number, w: number, h: number) {
    if (this.school.logoDataUrl) {
      try {
        const fmt = this.school.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG'
        this.doc.addImage(this.school.logoDataUrl, fmt, x, y, w, h, undefined, 'FAST')
      } catch { this.logoPlaceholder(x, y, w, h) }
    } else {
      this.logoPlaceholder(x, y, w, h)
    }
  }

  logoPlaceholder(x: number, y: number, w: number, h: number) {
    this.doc.setDrawColor(...this.lineColor)
    this.doc.setLineWidth(0.3)
    this.doc.roundedRect(x, y, w, h, 2, 2)
    this.doc.setFontSize(7)
    this.doc.setTextColor(160, 170, 180)
    this.doc.setFont('helvetica', 'bold')
    this.doc.text((this.school.short_name || this.school.name)[0] || 'A', x + w / 2, y + h / 2 + 3, { align: 'center' })
  }

  header(title: string, subtitle?: string) {
    const topBar = this.primary
    this.doc.setFillColor(...topBar)
    this.doc.rect(0, 0, PAGE_W, 4, 'F')
    this.doc.setFillColor(...this.secondary)
    this.doc.rect(0, 4, PAGE_W, 1.5, 'F')

    this.y = 12
    const logoSize = 18
    this.addLogo(MARGIN, this.y, logoSize, logoSize)

    this.doc.setTextColor(...this.primary)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(13)
    this.doc.text(this.school.name.toUpperCase(), MARGIN + logoSize + 4, this.y + 5)

    this.doc.setFont('helvetica', 'normal')
    this.doc.setFontSize(7)
    this.doc.setTextColor(90, 100, 110)
    const addr = [this.school.address, this.school.city, this.school.country].filter(Boolean).join(', ')
    this.doc.text(addr, MARGIN + logoSize + 4, this.y + 10)
    const contact = [this.school.phone ? `Tél: ${this.school.phone}` : '', this.school.email || ''].filter(Boolean).join(' · ')
    if (contact) this.doc.text(contact, MARGIN + logoSize + 4, this.y + 14)

    this.doc.setDrawColor(...this.lineColor)
    this.doc.setLineWidth(0.3)
    this.doc.line(MARGIN, this.y + logoSize + 2, PAGE_W - MARGIN, this.y + logoSize + 2)

    this.y += logoSize + 8
    this.doc.setTextColor(...this.secondary)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(14)
    this.doc.text(title, PAGE_W / 2, this.y, { align: 'center' })
    if (subtitle) {
      this.y += 6
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(9)
      this.doc.setTextColor(80, 90, 100)
      this.doc.text(subtitle, PAGE_W / 2, this.y, { align: 'center' })
    }
    this.y += 8
  }

  footer() {
    const fy = PAGE_H - 12
    this.doc.setDrawColor(...this.lineColor)
    this.doc.setLineWidth(0.2)
    this.doc.line(MARGIN, fy, PAGE_W - MARGIN, fy)
    this.doc.setFontSize(6.5)
    this.doc.setTextColor(150, 155, 165)
    this.doc.setFont('helvetica', 'normal')
    this.doc.text(`${this.school.name} — ASSOUNGA SCOLAIRE`, MARGIN, fy + 4)
    this.doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`, PAGE_W / 2, fy + 4, { align: 'center' })
    this.doc.text(`Page ${this.page}`, PAGE_W - MARGIN, fy + 4, { align: 'right' })
  }

  newPage() {
    this.doc.addPage()
    this.page++
    this.y = MARGIN
  }

  checkPage(needed: number) {
    if (this.y + needed > PAGE_H - 18) { this.newPage() }
  }

  infoBlock(rows: [string, string][]) {
    const rowH = 6.5
    const blockH = rowH * Math.ceil(rows.length / 2)
    this.checkPage(blockH + 4)
    this.doc.setFillColor(...this.lightBg)
    this.doc.roundedRect(MARGIN, this.y, CONTENT_W, blockH, 2, 2, 'F')
    this.doc.setDrawColor(...this.lineColor)
    this.doc.setLineWidth(0.2)
    rows.forEach(([label, value], i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x = MARGIN + 4 + col * (CONTENT_W / 2)
      const yy = this.y + 5 + row * rowH
      this.doc.setFont('helvetica', 'bold')
      this.doc.setFontSize(7.5)
      this.doc.setTextColor(110, 120, 130)
      this.doc.text(label, x, yy)
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(8.5)
      this.doc.setTextColor(30, 35, 45)
      this.doc.text(value || '—', x + 38, yy)
      if (row < Math.ceil(rows.length / 2) - 1 && col === 0) {
        this.doc.line(x + CONTENT_W / 2 - 4, yy - 2, x + CONTENT_W / 2 - 4, yy + rowH - 2)
      }
    })
    this.y += blockH + 6
  }

  signatures(labels: string[], withStamp: boolean = false) {
    this.checkPage(30)
    this.y += 10
    const cellW = CONTENT_W / labels.length
    labels.forEach((label, i) => {
      const cx = MARGIN + cellW * i + cellW / 2
      this.doc.setDrawColor(...this.lineColor)
      this.doc.setLineWidth(0.3)
      this.doc.line(cx - 28, this.y + 12, cx + 28, this.y + 12)
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(7)
      this.doc.setTextColor(110, 120, 130)
      this.doc.text(label, cx, this.y + 16, { align: 'center' })
    })
    if (withStamp) {
      const sx = PAGE_W - MARGIN - 25
      this.doc.setDrawColor(...this.secondary)
      this.doc.setLineWidth(0.4)
      this.doc.roundedRect(sx, this.y + 2, 22, 22, 3, 3)
      this.doc.setFontSize(5)
      this.doc.setTextColor(...this.secondary)
      this.doc.setFont('helvetica', 'bold')
      this.doc.text('CACHET', sx + 11, this.y + 13, { align: 'center' })
    }
    this.y += 22
  }

  sectionTitle(title: string) {
    this.checkPage(10)
    this.doc.setFillColor(...this.primary)
    this.doc.rect(MARGIN, this.y, 3, 5, 'F')
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(9)
    this.doc.setTextColor(...this.primary)
    this.doc.text(title, MARGIN + 5, this.y + 4)
    this.y += 8
  }

  table(headers: string[], rows: (string | number)[][], colWidths?: number[]) {
    const cw = colWidths || headers.map(() => CONTENT_W / headers.length)
    const rowH = 7
    this.checkPage(rowH * (rows.length + 2) + 4)

    this.doc.setFillColor(...this.primary)
    this.doc.rect(MARGIN, this.y, CONTENT_W, rowH, 'F')
    this.doc.setTextColor(255, 255, 255)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(7.5)
    let x = MARGIN
    headers.forEach((h, i) => {
      this.doc.text(h, x + 2, this.y + 4.5)
      x += cw[i]
    })
    this.y += rowH

    this.doc.setFont('helvetica', 'normal')
    this.doc.setTextColor(35, 40, 50)
    rows.forEach((row, ri) => {
      this.checkPage(rowH + 2)
      if (ri % 2 === 0) {
        this.doc.setFillColor(...this.lightBg)
        this.doc.rect(MARGIN, this.y, CONTENT_W, rowH, 'F')
      }
      x = MARGIN
      row.forEach((cell, i) => {
        const txt = String(cell ?? '')
        const align = i > 0 && typeof cell === 'number' ? 'right' : 'left'
        if (align === 'right') {
          this.doc.text(txt, x + cw[i] - 2, this.y + 4.5, { align: 'right' })
        } else {
          this.doc.text(txt.slice(0, Math.floor(cw[i] / 2.2)), x + 2, this.y + 4.5)
        }
        x += cw[i]
      })
      this.doc.setDrawColor(...this.lineColor)
      this.doc.setLineWidth(0.15)
      this.doc.line(MARGIN, this.y + rowH, MARGIN + CONTENT_W, this.y + rowH)
      this.y += rowH
    })
    this.y += 4
  }

  save(filename: string) {
    this.footer()
    this.doc.save(filename)
  }
}

export { exportToExcel } from './exports'
