// @vitest-environment jsdom
import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { AccessibleImage } from './accessible-image'

let editor: Editor | null = null

function makeEditor(content: string, editable = true) {
  editor = new Editor({ extensions: [StarterKit, AccessibleImage], content, editable })

  return editor
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('AccessibleImage caption', () => {
  it('reads the figcaption of a figure as the caption of its image, not as a paragraph', () => {
    const html = makeEditor('<figure><img src="/a.png" alt="Salle"><figcaption>La salle de réunion</figcaption></figure>').getHTML()
    expect(html).toMatch(/^<figure><img [^>]*alt="Salle"[^>]*><figcaption>La salle de réunion<\/figcaption><\/figure>/)
    expect(html).not.toContain('<p>La salle')
  })

  it('writes a plain img without a caption', () => {
    const html = makeEditor('<img src="/a.png" alt="">').getHTML()
    expect(html).not.toContain('<figure>')
    expect(html).toContain('alt=""')
  })

  it('sets the caption of the selected image, and shows it under the image in the editor', () => {
    const instance = makeEditor('<img src="/a.png" alt="Salle">')
    instance.commands.setNodeSelection(0)
    instance.commands.setImageCaption('  Vue de la salle ')
    expect(instance.getHTML()).toContain('<figcaption>Vue de la salle</figcaption>')
    const shown = instance.view.dom.querySelector<HTMLElement>('.pr-editor-image-caption')
    expect(shown?.textContent).toBe('Vue de la salle')
    expect(shown?.hidden).toBe(false)

    instance.commands.setImageCaption('')
    expect(instance.getHTML()).not.toContain('<figure>')
    expect(instance.view.dom.querySelector<HTMLElement>('.pr-editor-image-caption')?.hidden).toBe(true)
  })

  it('shows the caption of a read-only editor too', () => {
    const instance = makeEditor('<figure><img src="/a.png" alt="Salle"><figcaption>Légende</figcaption></figure>', false)
    expect(instance.view.dom.querySelector('.pr-editor-image-caption')?.textContent).toBe('Légende')
  })
})
