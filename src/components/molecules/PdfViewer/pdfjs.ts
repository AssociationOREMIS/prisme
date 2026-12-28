import type { DocumentInitParameters, PDFDocumentLoadingTask } from 'pdfjs-dist/types/src/display/api'

export interface PrPdfConfig {
  /**
   * Address of PDF.js's worker, required once per app. With Vite:
   * `import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`.
   */
  workerSrc?: string
  /** Folder of `pdfjs-dist/wasm/` (final slash included): some scans (JBIG2, JPEG 2000) are blank without it. */
  wasmUrl?: string
  /** Folder of `pdfjs-dist/standard_fonts/`: PDFs that do not embed Helvetica, Times... */
  standardFontDataUrl?: string
  /** Folder of `pdfjs-dist/cmaps/`: PDFs in some non Latin scripts. */
  cMapUrl?: string
}

/** A PDF: its address, a file picked by the user, or its bytes. */
export type PrPdfSource = string | Blob | ArrayBuffer | Uint8Array

let config: PrPdfConfig = {}

/** Where PDF.js finds its files. The bundler of the app serves them, so the app says where. */
export function configurePrPdf(options: PrPdfConfig): void {
  config = { ...config, ...options }
}

let reachedWorker = ''

/**
 * PDF.js remembers a worker that did not arrive until the page is reloaded: trying again would always
 * fail. It is only given one that did, which it then takes from the browser's cache.
 */
async function reachWorker(address: string): Promise<void> {
  if (!address || address === reachedWorker) return
  const response = await fetch(address)
  if (!response.ok) throw new Error(`PDF.js's worker could not be fetched (${response.status}): ${address}`)
  await response.blob()
  reachedWorker = address
}

/** Opens a PDF. PDF.js is loaded the first time one is needed; the scripts of a PDF are never run. */
export async function openPdf(source: PrPdfSource): Promise<{ pdfjs: typeof import('pdfjs-dist'), task: PDFDocumentLoadingTask }> {
  const pdfjs = await import('pdfjs-dist')
  if (config.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = config.workerSrc
  else if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    console.warn('[prisme] PrPdfViewer: PDF.js needs its worker, call configurePrPdf({ workerSrc }) once (see the README).')
  }

  await reachWorker(pdfjs.GlobalWorkerOptions.workerSrc)

  const parameters: DocumentInitParameters = { enableXfa: false }
  if (config.wasmUrl) parameters.wasmUrl = config.wasmUrl
  if (config.standardFontDataUrl) parameters.standardFontDataUrl = config.standardFontDataUrl
  if (config.cMapUrl) parameters.cMapUrl = config.cMapUrl

  if (typeof source === 'string') parameters.url = source
  // PDF.js hands the bytes over to its worker, which empties the caller's buffer: it gets a copy.
  else if (source instanceof Blob) parameters.data = new Uint8Array(await source.arrayBuffer())
  else parameters.data = new Uint8Array(source instanceof Uint8Array ? source : new Uint8Array(source)).slice()

  return { pdfjs, task: pdfjs.getDocument(parameters) }
}
