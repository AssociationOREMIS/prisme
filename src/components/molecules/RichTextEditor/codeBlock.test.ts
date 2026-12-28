// @vitest-environment jsdom
//
// A file of its own: the languages are loaded once per page, and this test needs the first editor of one.
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PrRichTextEditor from './PrRichTextEditor.vue'

enableAutoUnmount(afterEach)

describe('code block', () => {
  it('colors the code of a saved text once the languages are loaded, without a change to the text', async () => {
    const source = '<pre><code class="language-php">$name = \'Camille\';</code></pre>'
    const wrapper = mount(PrRichTextEditor, { props: { modelValue: source } })
    const editor = await vi.waitFor(() => wrapper.vm.editor ?? Promise.reject(new Error('editor not ready')))
    expect(editor.view.dom.querySelector('code')?.textContent).toBe('$name = \'Camille\';')
    expect(editor.view.dom.querySelector('code .hljs-string')).toBeNull()

    await vi.waitFor(() => expect(editor.view.dom.querySelector('code .hljs-string')?.textContent).toBe('\'Camille\''), 10_000)
    expect(editor.getHTML().replace(/<p><\/p>$/, '')).toBe(source)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(editor.can().undo()).toBe(false)

    // The colors stay when the text around the code changes.
    editor.commands.insertContentAt(editor.state.doc.content.size, '<p>Fin</p>')
    expect(editor.view.dom.querySelector('code .hljs-string')?.textContent).toBe('\'Camille\'')

    // And what is written afterwards.
    editor.commands.setContent('<p>Texte</p>')
    editor.chain().insertContentAt(0, { type: 'codeBlock', attrs: { language: 'php' }, content: [{ type: 'text', text: 'return 12;' }] }).run()
    expect(editor.view.dom.querySelector('code .hljs-keyword')?.textContent).toBe('return')
  })
})
