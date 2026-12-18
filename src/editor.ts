import type { App, Plugin } from 'vue'
import { PrAnnotatedText } from './components/molecules/AnnotatedText'
import { PrRichTextEditor } from './components/molecules/RichTextEditor'

/**
 * `@oremis/prisme/editor`: everything that depends on tiptap/lowlight.
 *
 * Kept out of the main `@oremis/prisme` entry (and out of `app.use(Prisme)`)
 * so that apps which never render a rich text editor don't have to install
 * the ~20 optional tiptap peerDependencies just to import `PrButton`. Bundlers
 * resolve every static AND dynamic `import()` at build time, so a separate
 * entry point is the only way to make those packages truly optional.
 *
 * Its styles are NOT imported here: they already ship in
 * `@oremis/prisme/styles.css` (see `src/styles/prisme.css`).
 */
export { PrRichTextEditor }
export type { PrRichTextEditorProps, PrRichTextEditorSlashItem } from './components/molecules/RichTextEditor'
export type { PrRichTextEditorBlock } from './i18n/messages'

// A text to read, highlight and comment (a case study's document, an examiner's notes on a copy).
export { PrAnnotatedText }
export type { PrAnnotatedTextListItem, PrAnnotatedTextProps, PrAnnotationTag } from './components/molecules/AnnotatedText'
export {
  anchorAnnotation,
  anchorQuote,
  annotationTextIndex,
  describeTextRange,
  PR_ANNOTATION_COLORS,
  PR_ANNOTATION_UNDERLINES,
  PrAnnotations,
  PrReadingGuard,
  resolveAnnotations,
  sentenceRanges,
} from './tiptap/annotations'
export type {
  PrAnnotation,
  PrAnnotationColor,
  PrAnnotationDecoration,
  PrAnnotationQuote,
  PrAnnotationUnderline,
  PrResolvedAnnotation,
  PrTextIndex,
  PrTextRange,
} from './tiptap/annotations'

// The helpers of the blocks variant (`variant="blocks"`), for an app's own slash items and blocks.
export {
  BlockKeys,
  deleteBlock,
  duplicateBlock,
  filterSlashItems,
  htmlToSource,
  keepSlashMenuOpen,
  moveBlock,
  SlashCommand,
  topBlockPos,
} from './components/molecules/RichTextEditor/blocks'
export type { PrBlockMoveResult, PrSlashCommandOptions, PrSlashMenuRenderer } from './components/molecules/RichTextEditor/blocks'

export { Callout } from './tiptap/callout'
export type { PrCalloutAttributes, PrCalloutOptions, PrCalloutVariant } from './tiptap/callout'

// The accessible variants of tiptap nodes the editor uses, for an app mounting its own tiptap editor.
export { AccessibleImage, imageWidthAttributes, PR_IMAGE_WIDTHS } from './tiptap/accessible-image'
export type { PrImageWidth } from './tiptap/accessible-image'
export { AccessibleTaskItem } from './tiptap/accessible-task-item'
export { AccessibleYoutube } from './tiptap/accessible-youtube'
export type { PrYoutubeOptions } from './tiptap/accessible-youtube'
export { contentIssues } from './components/molecules/RichTextEditor/checks'
export type { PrContentIssues, PrContentIssuesOptions } from './components/molecules/RichTextEditor/checks'
export { AccessibleTable, PR_COLUMN_WIDTHS } from './tiptap/accessible-table'
export type { PrColumnWidth } from './tiptap/accessible-table'
export { ScopedTableHeader } from './tiptap/scoped-table-header'
export { PR_TEXT_COLORS, textColorNamed } from './tiptap/text-colors'
export type { PrTextColorName } from './tiptap/text-colors'

/**
 * Registers `PrRichTextEditor` and `PrAnnotatedText` globally, the editor counterpart of
 * `app.use(Prisme)`: `app.use(Prisme).use(PrismeEditor)` makes
 * `<pr-rich-text-editor>` usable in plain HTML/Blade.
 */
export const PrismeEditor: Plugin = {
  install(app: App) {
    app.component('PrRichTextEditor', PrRichTextEditor)
    app.component('PrAnnotatedText', PrAnnotatedText)
  },
}
