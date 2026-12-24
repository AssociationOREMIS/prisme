import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { configurePrPdf } from '../../../components/molecules/PdfViewer'

configurePrPdf({ workerSrc })

interface SamplePage { width: number, height: number, rotate?: number, lines: string[] }

/** A small PDF written by hand: the stories load nothing from outside. ASCII only, in Helvetica. */
export function makePdf(pages: SamplePage[]): Uint8Array {
  const objects: string[] = []
  const kids = pages.map((_, index) => `${4 + index * 2} 0 R`).join(' ')
  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`)
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  pages.forEach((page, index) => {
    const text = page.lines.map((line, row) => `BT /F1 ${row === 0 ? 20 : 11} Tf 60 ${page.height - 80 - row * 26} Td (${line.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n')
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Rotate ${page.rotate ?? 0} /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`)
    objects.push(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`)
  })
  let body = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = body.length
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const start = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`
  return new TextEncoder().encode(body)
}

const A4 = { width: 595, height: 842 }

/** A fictitious agreement: two A4 pages, a landscape one, and one the PDF asks to turn. */
export const agreement = makePdf([
  { ...A4, lines: ['Convention de partenariat', 'Entre OREMIS et le college Jean-Exemple.', 'Article 1. Les interventions ont lieu dans les classes.', 'Article 2. Chaque date est fixee avec l\'equipe du college.'] },
  { ...A4, lines: ['Signatures', 'Fait en deux exemplaires.', 'Pour OREMIS :', 'Pour le college :'] },
  { width: 842, height: 595, lines: ['Annexe 1, calendrier', 'Page au format paysage.'] },
  { ...A4, rotate: 90, lines: ['Annexe 2, plan', 'Page que le PDF demande de tourner.'] },
])
/** The same without a word: what a scan looks like. */
export const blankScan = makePdf([{ ...A4, lines: [] }])
