// @vitest-environment jsdom
import { Editor } from '@tiptap/core'
import { TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { Highlight } from '@tiptap/extension-highlight'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { StarterKit } from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { AccessibleImage } from '../../../tiptap/accessible-image'
import { AccessibleTable } from '../../../tiptap/accessible-table'
import { contentIssues } from './checks'

let editor: Editor | null = null

function issuesOf(content: string) {
  editor = new Editor({ extensions: [StarterKit, AccessibleImage, AccessibleTable, TableRow, TableHeader, TableCell], content })

  return contentIssues(editor.state.doc)
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('contentIssues', () => {
  it('finds nothing in a well-built text', () => {
    expect(issuesOf('<h2>Titre</h2><h3>Sous-titre</h3><h2>Autre titre</h2><img src="/a.png" alt=""><table><tbody><tr><th>Jour</th></tr><tr><td>Lundi</td></tr></tbody></table>'))
      .toEqual({ imagesMissingAlt: 0, skippedHeadings: 0, tablesWithoutHeaders: 0, lowContrastText: 0 })
  })

  it('counts images without alt, skipped heading levels and tables without header cells', () => {
    expect(issuesOf('<h3>Sous-titre sans titre</h3><h2>Titre</h2><h4>Trop bas</h4><img src="/a.png"><img src="/b.png"><table><tbody><tr><td>A</td></tr></tbody></table>'))
      .toEqual({ imagesMissingAlt: 2, skippedHeadings: 2, tablesWithoutHeaders: 1, lowContrastText: 0 })
  })

  it('counts the passages too pale for their background only when asked to', () => {
    editor = new Editor({
      extensions: [StarterKit, Highlight.configure({ multicolor: true }), TextStyleKit],
      content: '<p><span style="color: #fde047">pâle</span> et <span style="color: #b91c1c">lisible</span>, '
        + '<mark data-color="#093272" style="background-color: #093272">sombre</mark>, '
        + '<mark data-color="#093272" style="background-color: #093272"><span style="color: #ffffff">blanc sur marine</span></mark>, '
        + '<mark data-color="#fef9c3" style="background-color: #fef9c3">clair</mark></p>',
    })

    expect(contentIssues(editor.state.doc).lowContrastText).toBe(0)
    expect(contentIssues(editor.state.doc, 'imageResize', { checkContrast: true }).lowContrastText).toBe(2)
  })
})
