// @vitest-environment jsdom
import { Editor } from '@tiptap/core'
import { TableCell, TableRow } from '@tiptap/extension-table'
import { StarterKit } from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { AccessibleTable } from './accessible-table'
import { ScopedTableHeader } from './scoped-table-header'

const TABLE = '<table><caption>Permanences</caption><tbody><tr><th>Jour</th><th>Bénévole</th></tr><tr><td>Lundi</td><td>Camille MARTIN</td></tr></tbody></table>'

let editor: Editor | null = null

function makeEditor(content: string, resizable = true) {
  editor = new Editor({
    extensions: [StarterKit, AccessibleTable.configure({ resizable }), TableRow, ScopedTableHeader, TableCell],
    content,
  })

  return editor
}

/** Puts the cursor in the cell whose text is `text`. */
function selectCell(instance: Editor, text: string) {
  let found = -1
  instance.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text === text) found = pos
  })
  instance.commands.setTextSelection(found)
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('AccessibleTable', () => {
  it('keeps the caption of a table, without turning its text into a row', () => {
    const html = makeEditor(TABLE).getHTML()
    expect(html).toContain('<caption>Permanences</caption>')
    expect(html.match(/<tr>/g)).toHaveLength(2)
  })

  it('shows the caption in the editor, above the table', () => {
    const instance = makeEditor(TABLE)
    expect(instance.view.dom.querySelector('table > caption')?.textContent).toBe('Permanences')
  })

  it('sets and removes the caption of the table holding the cursor', () => {
    const instance = makeEditor(TABLE.replace('<caption>Permanences</caption>', ''))
    expect(instance.getHTML()).not.toContain('<caption>')

    selectCell(instance, 'Lundi')
    instance.commands.setTableCaption('  Planning des permanences ')
    expect(instance.getHTML()).toContain('<caption>Planning des permanences</caption>')
    expect(instance.view.dom.querySelector('caption')?.hidden).toBe(false)

    instance.commands.setTableCaption('')
    expect(instance.getHTML()).not.toContain('<caption>')
  })

  it('writes the caption without the resizable view too', () => {
    expect(makeEditor(TABLE, false).getHTML()).toContain('<caption>Permanences</caption>')
  })

  it('sets the width of the whole column holding the cursor, and gives it back its automatic width', () => {
    const instance = makeEditor(TABLE)
    selectCell(instance, 'Camille MARTIN')
    expect(instance.commands.setColumnWidth('wide')).toBe(true)

    const widths = () => {
      const result: unknown[] = []
      instance.state.doc.descendants(node => {
        if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') result.push(node.attrs.colwidth)
      })
      return result
    }
    expect(widths()).toEqual([null, [320], null, [320]])

    instance.commands.setColumnWidth(null)
    expect(widths()).toEqual([null, null, null, null])
  })

  it('does nothing outside a table', () => {
    const instance = makeEditor('<p>Texte</p>')
    expect(instance.commands.setTableCaption('Légende')).toBe(false)
    expect(instance.commands.setColumnWidth('narrow')).toBe(false)
  })
})
