import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { contrastRatio, PR_MIN_TEXT_CONTRAST } from '../../../utils/color'

/** What the editor tells the author to fix in their text (EN 301 549 11.8.4), counted. */
export interface PrContentIssues {
  /** Images with no `alt` attribute at all (older content: the editor never inserts one). */
  imagesMissingAlt: number
  /** Headings more than one level below the previous one (a « Sous-titre » with no « Titre » above). */
  skippedHeadings: number
  /** Tables with no header cell: screen readers cannot name the columns of a cell. */
  tablesWithoutHeaders: number
  /**
   * Passages whose color reads below 4.5:1 on their highlight, or on white without one (WCAG 1.4.3).
   * Counted only when `contentIssues` is asked to (`checkContrast`): the closed palette is readable.
   */
  lowContrastText: number
}

export interface PrContentIssuesOptions {
  /** Counts `lowContrastText` (the editor does with `colors="extended"`). */
  checkContrast?: boolean
  /** The page under the text: white, as in an e-mail. */
  background?: string
}

/**
 * Counts the accessibility issues of a document. Headings are checked from level 1, the title of the
 * page around the editor: the text starts at level 2 (« Titre »), level 3 (« Sous-titre ») follows a
 * level 2.
 */
export function contentIssues(doc: ProseMirrorNode, imageType = 'imageResize', options: PrContentIssuesOptions = {}): PrContentIssues {
  const issues: PrContentIssues = { imagesMissingAlt: 0, skippedHeadings: 0, tablesWithoutHeaders: 0, lowContrastText: 0 }
  const background = options.background ?? '#ffffff'
  let previousLevel = 1

  doc.descendants((node) => {
    if (node.type.name === imageType && typeof node.attrs.alt !== 'string') issues.imagesMissingAlt++

    if (options.checkContrast && node.isText && node.text?.trim() && lowContrast(node, background)) issues.lowContrastText++

    if (node.type.name === 'heading') {
      const level = Number(node.attrs.level)
      if (level > previousLevel + 1) issues.skippedHeadings++
      previousLevel = level
    }

    if (node.type.name === 'table') {
      let hasHeader = false
      node.descendants((cell) => {
        if (cell.type.name === 'tableHeader') hasHeader = true

        return !hasHeader
      })
      if (!hasHeader) issues.tablesWithoutHeaders++
    }

    return true
  })

  return issues
}

/**
 * A text with a color of its own, or a highlight of its own, too close to the other: its color on its
 * highlight, its color on the page, or the page's usual dark text on its highlight. Text without
 * either keeps the theme's colors, readable.
 */
function lowContrast(node: ProseMirrorNode, background: string): boolean {
  const color = node.marks.find(mark => mark.type.name === 'textStyle')?.attrs.color as string | undefined
  const highlight = node.marks.find(mark => mark.type.name === 'highlight')?.attrs.color as string | undefined
  if (!color && !highlight) return false

  const ratio = contrastRatio(color ?? DEFAULT_TEXT, highlight ?? background)

  return ratio !== null && ratio < PR_MIN_TEXT_CONTRAST
}

/** The dark text of the light theme (`--pr-color-text`), the one under an uncolored highlight. */
const DEFAULT_TEXT = '#0f172a'
