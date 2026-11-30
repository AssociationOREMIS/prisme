/** Names of the common file types, as people know them (the extension), rather than their MIME type. */
const typeNames: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/gif': 'GIF',
  'image/svg+xml': 'SVG',
  'image/avif': 'AVIF',
  'image/heic': 'HEIC',
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
  'application/vnd.oasis.opendocument.text': 'ODT',
  'application/vnd.oasis.opendocument.spreadsheet': 'ODS',
  'application/vnd.oasis.opendocument.presentation': 'ODP',
  'application/zip': 'ZIP',
  'application/json': 'JSON',
  'text/plain': 'TXT',
  'text/csv': 'CSV',
  'audio/mpeg': 'MP3',
  'video/mp4': 'MP4',
}

/** The same type under its other extensions, written once (".jpg" and ".jpeg" are both JPG). */
const extensionNames: Record<string, string> = {
  jpeg: 'JPG',
  jpg: 'JPG',
  webp: 'WebP',
  tif: 'TIFF',
}

/**
 * The `accept` of a file field written for people: "JPG, PNG" rather than "image/jpeg,image/png".
 * A wildcard (`image/*`) takes its word from `wildcards` (« Images »); an unknown type keeps its
 * last part in capitals. Each name once, in the order given.
 */
export function acceptLabel(accept: string, wildcards: Record<string, string>): string {
  const names = accept.split(',').map(type => type.trim().toLowerCase()).filter(Boolean).map((type) => {
    if (type.startsWith('.')) {
      const extension = type.slice(1)
      return extensionNames[extension] ?? extension.toUpperCase()
    }
    if (type.endsWith('/*')) {
      return wildcards[type.slice(0, -2)] ?? type
    }
    return typeNames[type] ?? (type.split(/[/.+-]/).pop() ?? type).toUpperCase()
  })

  return [...new Set(names)].join(', ')
}
