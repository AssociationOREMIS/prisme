import type { Node as ProseMirrorNode } from '@tiptap/pm/model'

/** What the editor tells the author to fix in their text (EN 301 549 11.8.4), counted. */
export interface PrContentIssues {
  /** Images with no `alt` attribute at all (older content: the editor never inserts one). */
  imagesMissingAlt: number
  /** Headings more than one level below the previous one (a « Sous-titre » with no « Titre » above). */
  skippedHeadings: number
  /** Tables with no header cell: screen readers cannot name the columns of a cell. */
  tablesWithoutHeaders: number
}

/**
 * Counts the accessibility issues of a document. Headings are checked from level 1, the title of the
 * page around the editor: the text starts at level 2 (« Titre »), level 3 (« Sous-titre ») follows a
 * level 2.
 */
export function contentIssues(doc: ProseMirrorNode, imageType = 'imageResize'): PrContentIssues {
  const issues: PrContentIssues = { imagesMissingAlt: 0, skippedHeadings: 0, tablesWithoutHeaders: 0 }
  let previousLevel = 1

  doc.descendants((node) => {
    if (node.type.name === imageType && typeof node.attrs.alt !== 'string') issues.imagesMissingAlt++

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
