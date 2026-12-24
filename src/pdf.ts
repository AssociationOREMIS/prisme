import type { App, Plugin } from 'vue'
import { PrPdfFieldEditor } from './components/molecules/PdfFieldEditor'
import { PrPdfFieldFiller } from './components/molecules/PdfFieldFiller'
import { configurePrPdf, PrPdfViewer, type PrPdfConfig } from './components/molecules/PdfViewer'

/**
 * `@oremis/prisme/pdf`: everything that depends on PDF.js (`pdfjs-dist`, an optional peerDependency),
 * kept out of the main entry for the same reason as `@oremis/prisme/editor`: a bundler resolves every
 * import, even a dynamic one, so an app that shows no PDF would have to install it.
 *
 * Its styles already ship in `@oremis/prisme/styles.css`.
 */
export { PrPdfViewer, configurePrPdf }
export type { PrPdfConfig, PrPdfPageInfo, PrPdfSource, PrPdfViewerProps } from './components/molecules/PdfViewer'

export { PrPdfFieldEditor }
export {
  normalizePdfFields,
  PR_PDF_AUTOMATIC_TYPES,
  PR_PDF_FIELD_TYPES,
  recipientsWithoutSignature,
  sortPdfFields,
} from './components/molecules/PdfFieldEditor'
export type { PrPdfField, PrPdfFieldEditorProps, PrPdfFieldType, PrPdfRecipient } from './components/molecules/PdfFieldEditor'

export { PrPdfFieldFiller }
export type { PrPdfFieldFillerProps, PrPdfFieldValues } from './components/molecules/PdfFieldFiller'

/**
 * Registers the PDF components globally and says where PDF.js finds its files:
 * `app.use(Prisme).use(PrismePdf, { workerSrc })`.
 */
export const PrismePdf: Plugin<[PrPdfConfig?]> = {
  install(app: App, config?: PrPdfConfig) {
    if (config) configurePrPdf(config)
    app.component('PrPdfViewer', PrPdfViewer)
    app.component('PrPdfFieldEditor', PrPdfFieldEditor)
    app.component('PrPdfFieldFiller', PrPdfFieldFiller)
  },
}
