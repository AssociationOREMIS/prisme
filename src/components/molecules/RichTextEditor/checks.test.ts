// @vitest-environment jsdom
import { Editor } from '@tiptap/core'
import { TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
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
      .toEqual({ imagesMissingAlt: 0, skippedHeadings: 0, tablesWithoutHeaders: 0 })
  })

  it('counts images without alt, skipped heading levels and tables without header cells', () => {
    expect(issuesOf('<h3>Sous-titre sans titre</h3><h2>Titre</h2><h4>Trop bas</h4><img src="/a.png"><img src="/b.png"><table><tbody><tr><td>A</td></tr></tbody></table>'))
      .toEqual({ imagesMissingAlt: 2, skippedHeadings: 2, tablesWithoutHeaders: 1 })
  })
})
