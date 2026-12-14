import type { DOMOutputSpec, Node as ProseMirrorNode } from '@tiptap/pm/model'
import { findTable, TableMap } from '@tiptap/pm/tables'
import { Table, TableView } from '@tiptap/extension-table'

/** Widths offered by `setColumnWidth`, the keyboard alternative to dragging a column border. */
export const PR_COLUMN_WIDTHS = { narrow: 100, medium: 200, wide: 320 } as const

export type PrColumnWidth = keyof typeof PR_COLUMN_WIDTHS

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    accessibleTable: {
      /** Sets the caption of the table holding the selection (empty: no caption). */
      setTableCaption: (caption: string) => ReturnType
      /**
       * Sets the width of the column holding the selection, on every cell of that column (the keyboard
       * alternative to dragging its border); `null` gives it back its automatic width.
       */
      setColumnWidth: (width: PrColumnWidth | number | null) => ReturnType
    }
  }
}

function captionOf(node: ProseMirrorNode): string {
  return typeof node.attrs.caption === 'string' ? node.attrs.caption : ''
}

/** The editor's table view, with the caption above the table, as the browser shows it on the page. */
class CaptionedTableView extends TableView {
  caption: HTMLTableCaptionElement

  constructor(node: ProseMirrorNode, cellMinWidth: number, view?: unknown, HTMLAttributes?: Record<string, unknown>) {
    super(node, cellMinWidth, view as never, HTMLAttributes)
    this.caption = document.createElement('caption')
    this.caption.contentEditable = 'false'
    this.table.insertBefore(this.caption, this.table.firstChild)
    this.renderCaption(node)
  }

  update(node: ProseMirrorNode): boolean {
    if (!super.update(node)) return false
    this.renderCaption(node)

    return true
  }

  private renderCaption(node: ProseMirrorNode) {
    this.caption.textContent = captionOf(node)
    this.caption.hidden = !captionOf(node)
  }
}

/**
 * tiptap's table with a caption (`<caption>`, RGAA 5.4): the title of the table, which screen readers
 * announce before its content. It is a plain-text attribute, not an editable node, so the table
 * commands (rows, columns, merged cells) keep working on a table made only of rows; the editor sets
 * it from its table panel (`setTableCaption`). The panel also sets a column's width from the
 * keyboard (`setColumnWidth`), where tiptap only offers to drag the column border.
 */
export const AccessibleTable = Table.extend({
  addOptions() {
    return { ...this.parent!(), View: CaptionedTableView }
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      caption: {
        default: '',
        parseHTML: (element: HTMLElement) => element.querySelector(':scope > caption')?.textContent?.trim() ?? '',
        // Written as a child element by `renderHTML`, not as an attribute.
        renderHTML: () => ({}),
      },
    }
  },

  parseHTML() {
    // The caption's text is read by the `caption` attribute: without `ignore`, it became a row.
    return [{ tag: 'table' }, { tag: 'caption', ignore: true }]
  },

  renderHTML(props) {
    const spec = this.parent!(props) as unknown as unknown[]
    const caption = captionOf(props.node)
    if (!caption) return spec as unknown as DOMOutputSpec

    const insert = (table: unknown[]) => [table[0], table[1], ['caption', {}, caption], ...table.slice(2)]
    // With `renderWrapper`, the table is the third item of the wrapper `div`.
    const wrapped = spec[0] === 'div'

    return (wrapped ? [spec[0], spec[1], insert(spec[2] as unknown[])] : insert(spec)) as unknown as DOMOutputSpec
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setTableCaption: (caption: string) => ({ state, tr, dispatch }) => {
        const table = findTable(state.selection.$from)
        if (!table) return false
        dispatch?.(tr.setNodeMarkup(table.pos, undefined, { ...table.node.attrs, caption: caption.trim() }))

        return true
      },
      setColumnWidth: (width: PrColumnWidth | number | null) => ({ state, tr, dispatch }) => {
        const table = findTable(state.selection.$from)
        if (!table) return false

        const map = TableMap.get(table.node)
        const cellPos = state.selection.$from.before(table.depth + 2) - table.start
        const column = map.colCount(cellPos)
        const pixels = width === null ? null : typeof width === 'number' ? width : PR_COLUMN_WIDTHS[width]
        const done = new Set<number>()

        for (let row = 0; row < map.height; row++) {
          const pos = map.map[row * map.width + column]
          if (done.has(pos)) continue
          done.add(pos)
          const cell = table.node.nodeAt(pos)
          if (!cell) continue
          const colspan = Number(cell.attrs.colspan) || 1
          const colwidth = Array.isArray(cell.attrs.colwidth) ? [...cell.attrs.colwidth] : new Array(colspan).fill(0)
          colwidth[column - map.colCount(pos)] = pixels ?? 0
          tr.setNodeMarkup(table.start + pos, undefined, { ...cell.attrs, colwidth: colwidth.some(Boolean) ? colwidth : null })
        }
        dispatch?.(tr)

        return true
      },
    }
  },
})
