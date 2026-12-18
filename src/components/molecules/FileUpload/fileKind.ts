import { FileArchive, FileIcon, FileImage, FileMusic, FileSpreadsheet, FileText, FileVideoCamera } from '@lucide/vue'
import type { Component } from 'vue'

const spreadsheet = /\.(xlsx?|ods|csv)$/i
const archive = /\.(zip|rar|7z|tar|gz)$/i
const text = /\.(pdf|docx?|odt|rtf|txt|md|pptx?|odp)$/i

/** The icon standing for a file that has no thumbnail, from its MIME type, then its extension. */
export function fileKindIcon(file: File): Component {
  const type = file.type.toLowerCase()
  if (type.startsWith('image/')) return FileImage
  if (type.startsWith('video/')) return FileVideoCamera
  if (type.startsWith('audio/')) return FileMusic
  if (type.includes('spreadsheet') || type.includes('excel') || type === 'text/csv' || spreadsheet.test(file.name)) return FileSpreadsheet
  if (type.includes('zip') || type.includes('compressed') || archive.test(file.name)) return FileArchive
  if (type === 'application/pdf' || type.startsWith('text/') || type.includes('document') || type.includes('presentation') || type.includes('msword') || text.test(file.name)) return FileText
  return FileIcon
}

/** An image the browser may show as a thumbnail (a HEIC it cannot read falls back to the icon). */
export function isPreviewable(file: File): boolean {
  return file.type.toLowerCase().startsWith('image/')
}
