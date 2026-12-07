import jsPDF from 'jspdf'
import * as XLSX from 'xlsx'

type Row = Record<string, string | number | null | undefined>

export function exportToExcel(filename: string, sheetName: string, rows: Row[]) {
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31))
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

export function exportToPDF(filename: string, title: string, headers: string[], rows: (string | number)[][]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  let y = 20

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, y)
  y += 8

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`ASSOUNGA SCOLAIRE - ${new Date().toLocaleDateString('fr-FR')}`, 14, y)
  y += 10

  const colWidth = (pageWidth - 28) / headers.length
  doc.setFillColor(14, 44, 88)
  doc.rect(14, y - 4, pageWidth - 28, 7, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  headers.forEach((h, i) => {
    doc.text(h, 14 + i * colWidth + 1, y)
  })
  y += 5

  doc.setTextColor(40, 40, 40)
  doc.setFont('helvetica', 'normal')
  rows.forEach((row, ri) => {
    if (y > 190) { doc.addPage(); y = 20 }
    if (ri % 2 === 0) { doc.setFillColor(245, 248, 252); doc.rect(14, y - 4, pageWidth - 28, 6, 'F') }
    row.forEach((cell, i) => {
      doc.text(String(cell ?? ''), 14 + i * colWidth + 1, y)
    })
    y += 6
  })

  doc.save(`${filename}.pdf`)
}
