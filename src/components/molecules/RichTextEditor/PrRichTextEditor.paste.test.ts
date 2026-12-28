// @vitest-environment jsdom
//
// Pasted images, and the addresses typed for a link or a video. The paste goes through ProseMirror's
// own `paste` listener, with a stand-in for the clipboard (jsdom has none).
import type { Editor } from '@tiptap/core'
import type { VueWrapper } from '@vue/test-utils'
import type { EditorView } from '@tiptap/pm/view'
import { Slice } from '@tiptap/pm/model'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PrRichTextEditor from './PrRichTextEditor.vue'

type EditorWrapper = VueWrapper<InstanceType<typeof PrRichTextEditor>>

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
})

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const screenshot = () => new File(['x'], 'image.png', { type: 'image/png' })

async function mountEditor(props: Record<string, unknown> = {}) {
  const wrapper = mount(PrRichTextEditor, { props: { modelValue: '<p></p>', ...props }, attachTo: document.body }) as EditorWrapper
  const editor = await vi.waitFor(() => {
    if (!wrapper.vm.editor) throw new Error('editor not ready')

    return wrapper.vm.editor
  })

  return { wrapper, editor }
}

async function paste(wrapper: EditorWrapper, { html = '', text = '', files = [] as File[] }) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { files, getData: (type: string) => ({ 'text/html': html, 'text/plain': text })[type] ?? '' },
  })
  wrapper.get('.tiptap').element.dispatchEvent(event)
  await flushPromises()

  return event
}

/** Calls the editor's own drop handler: jsdom has no layout to find the place of a real drop. */
async function drop(editor: { view: EditorView }, files: File[]) {
  const event = Object.assign(new Event('drop', { cancelable: true }), { dataTransfer: { files } }) as unknown as DragEvent
  editor.view.props.handleDrop?.call(editor.view.props as never, editor.view, event, Slice.empty, false)
  await flushPromises()
}

const alertText = (wrapper: EditorWrapper) => wrapper.find('[role="alert"]').exists() ? wrapper.get('[role="alert"]').text() : ''

describe('prRichTextEditor pasted images', () => {
  it('uploads a pasted screenshot and asks for its alternative text', async () => {
    const uploadImage = vi.fn(async () => 'https://cdn.example.com/capture.png')
    const { wrapper, editor } = await mountEditor({ uploadImage })
    const file = screenshot()

    const event = await paste(wrapper, { files: [file] })

    expect(event.defaultPrevented).toBe(true)
    expect(uploadImage).toHaveBeenCalledWith(file, expect.any(Function))
    await wrapper.get('.pr-rich-text-editor__image-panel input[type="text"]').setValue('Le planning')
    await wrapper.findAll('button').find(button => button.text() === 'Insérer l\'image')!.trigger('click')
    expect(editor.getHTML()).toMatch(/src="https:\/\/cdn\.example\.com\/capture\.png"[^>]* alt="Le planning"/)
    expect(editor.getHTML()).not.toContain('data:')
  })

  it('refuses a pasted screenshot with a message when the editor has no uploadImage', async () => {
    const { wrapper, editor } = await mountEditor()

    const event = await paste(wrapper, { files: [screenshot()] })

    expect(event.defaultPrevented).toBe(true)
    expect(editor.getHTML()).not.toContain('<img')
    expect(alertText(wrapper)).toBe('Vous ne pouvez pas ajouter d\'image dans ce texte.')
  })

  it.each([
    ['HTML text', { html: '<p>Texte de Word</p>', text: 'Texte de Word' }, 'Texte de Word'],
    ['a table', { html: '<table><tr><td></td></tr></table>', text: '\t' }, '<table'],
    ['plain text', { text: 'Texte seul' }, 'Texte seul'],
    ['a website\'s image', { html: '<img src="https://example.org/a.png" alt="Logo">' }, 'https://example.org/a.png'],
  ])('keeps %s rather than the picture the clipboard also holds', async (_name, clipboard, expected) => {
    const uploadImage = vi.fn(async () => 'https://cdn.example.com/capture.png')
    const { wrapper, editor } = await mountEditor({ uploadImage })

    await paste(wrapper, { ...clipboard, files: [screenshot()] })

    expect(uploadImage).not.toHaveBeenCalled()
    expect(editor.getHTML()).toContain(expected)
  })

  it.each([
    'file:///C:/Temp/image001.png',
    'blob:https://web.example.org/abc-1',
    'webkit-fake-url://abc-1/image.png',
  ])('uploads the picture when the HTML next to it holds only an image nobody else could open (%s)', async (src) => {
    const uploadImage = vi.fn(async () => 'https://cdn.example.com/capture.png')
    const { wrapper, editor } = await mountEditor({ uploadImage })

    await paste(wrapper, { html: `<p><img src="${src}"></p>`, files: [screenshot()] })

    expect(uploadImage).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.pr-rich-text-editor__image-panel').exists()).toBe(true)
    expect(editor.getHTML()).not.toContain('<img')
    expect(alertText(wrapper)).toBe('')
  })

  it.each(['blob:https://web.example.org/abc-1', 'cid:image001.png@01DB'])('leaves %s out of a pasted text, and says so', async (src) => {
    const { wrapper, editor } = await mountEditor()

    await paste(wrapper, { html: `<p>Avant <img src="${src}"> après</p>`, text: 'Avant après' })

    expect(editor.getText()).toContain('Avant')
    expect(editor.getHTML()).not.toContain('<img')
    expect(alertText(wrapper)).toContain('n\'ont pas toutes été gardées')
  })

  it.each(['/storage/a.png', '//cdn.example.org/a.png', 'http://example.org/a.png'])('keeps the pasted image %s', async (src) => {
    const { wrapper, editor } = await mountEditor()

    await paste(wrapper, { html: `<p>Avant</p><img src="${src}" alt="Logo">`, text: 'Avant' })

    expect(editor.getHTML()).toContain(`src="${src}"`)
    expect(alertText(wrapper)).toBe('')
  })

  it.each(['paste', 'drop'])('uploads the first of several images (%s), and says the others were left out', async (type) => {
    const uploadImage = vi.fn(async () => 'https://cdn.example.com/capture.png')
    const { wrapper, editor } = await mountEditor({ uploadImage })
    const files = [screenshot(), screenshot(), screenshot()]

    if (type === 'paste') await paste(wrapper, { files })
    else await drop(editor, files)

    expect(uploadImage).toHaveBeenCalledTimes(1)
    expect(uploadImage).toHaveBeenCalledWith(files[0], expect.any(Function))
    expect(wrapper.find('.pr-rich-text-editor__image-panel').exists()).toBe(true)
    expect(alertText(wrapper)).toContain('n\'ont pas toutes été gardées')
  })

  it.each(['paste', 'drop'])('says that an image is left out while another one uploads (%s)', async (type) => {
    let finish: (url: string) => void = () => {}
    const uploadImage = vi.fn(() => new Promise<string>((resolve) => {
      finish = resolve
    }))
    const { wrapper, editor } = await mountEditor({ uploadImage })
    await paste(wrapper, { files: [screenshot()] })
    expect(alertText(wrapper)).toBe('')

    if (type === 'paste') await paste(wrapper, { files: [screenshot()] })
    else await drop(editor, [screenshot()])
    finish('https://cdn.example.com/capture.png')
    await flushPromises()

    expect(uploadImage).toHaveBeenCalledTimes(1)
    expect(alertText(wrapper)).toContain('n\'ont pas toutes été gardées')
  })

  it('refuses several images without uploadImage with the message of a single one', async () => {
    const { wrapper } = await mountEditor()

    await paste(wrapper, { files: [screenshot(), screenshot()] })

    expect(alertText(wrapper)).toBe('Vous ne pouvez pas ajouter d\'image dans ce texte.')
  })

  it('leaves out the data: images of a pasted text, says so, and clears the message at the next paste', async () => {
    const { wrapper, editor } = await mountEditor()

    await paste(wrapper, { html: `<p>Avant <img src="${PNG}"> après</p>`, text: 'Avant après' })
    expect(editor.getText()).toContain('Avant')
    expect(editor.getHTML()).not.toContain('data:')
    expect(alertText(wrapper)).toContain('n\'ont pas toutes été gardées')

    await paste(wrapper, { text: 'Suite' })
    expect(alertText(wrapper)).toBe('')
  })

  it('still opens the data: images already saved, and keeps them when cut and pasted within the text', async () => {
    const { wrapper, editor } = await mountEditor({ modelValue: `<p>Texte</p><img src="${PNG}" alt="Ancienne">` })
    expect(editor.getHTML()).toContain(PNG)

    editor.commands.clearContent()
    await paste(wrapper, { html: `<img src="${PNG}" alt="Ancienne" data-pm-slice="0 0 []">` })
    expect(editor.getHTML()).toContain(PNG)
    expect(alertText(wrapper)).toBe('')
  })
})

describe('prRichTextEditor typed addresses', () => {
  const clickLink = (wrapper: EditorWrapper) => wrapper.get('button[aria-label="Lien"]').trigger('click')

  it.each([
    ['www.oremis.fr', 'https://www.oremis.fr'],
    ['camille@oremis.fr', 'mailto:camille@oremis.fr'],
    ['/association', '/association'],
  ])('links the selected text to %s as %s', async (typed, href) => {
    vi.spyOn(window, 'prompt').mockReturnValue(typed)
    const { wrapper, editor } = await mountEditor({ modelValue: '<p>notre site</p>' })
    editor.commands.selectAll()

    await clickLink(wrapper)

    expect(editor.getHTML()).toBe(`<p><a href="${href}">notre site</a></p>`)
  })

  it('writes the address as the link\'s text without a selection, and what follows is not linked', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('www.oremis.fr')
    const { wrapper, editor } = await mountEditor({ modelValue: '<p>Voir </p>' })
    editor.commands.insertContentAt(1, 'Voir ')

    await clickLink(wrapper)
    editor.view.dispatch(editor.state.tr.insertText(' ici'))

    expect(editor.getHTML()).toContain('<a href="https://www.oremis.fr">www.oremis.fr</a> ici')
  })

  it('changes the whole link holding the cursor, without adding text', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('oremis.fr')
    const { wrapper, editor } = await mountEditor({ modelValue: '<p><a href="/ancien">notre site</a></p>' })
    editor.commands.setTextSelection(4)

    await clickLink(wrapper)

    expect(editor.getHTML()).toBe('<p><a href="https://oremis.fr">notre site</a></p>')
  })

  it('says when an address is refused, and changes nothing', async () => {
    const prompt = vi.spyOn(window, 'prompt').mockReturnValue('javascript:alert(1)')
    const { wrapper, editor } = await mountEditor({ modelValue: '<p>notre site</p>' })

    await clickLink(wrapper)
    expect(editor.getHTML()).toBe('<p>notre site</p>')
    expect(alertText(wrapper)).toContain('Le lien n\'a pas pu être ajouté')

    prompt.mockReturnValue('/page')
    await clickLink(wrapper)
    expect(alertText(wrapper)).toBe('')
  })

  it('drops the message of a refused address once the text is edited', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('javascript:alert(1)')
    const { wrapper, editor } = await mountEditor({ modelValue: '<p>notre site</p>' })
    await clickLink(wrapper)

    editor.commands.setTextSelection(1)
    await flushPromises()
    expect(alertText(wrapper)).toContain('Le lien n\'a pas pu être ajouté')

    editor.commands.insertContent('Voici ')
    await flushPromises()
    expect(alertText(wrapper)).toBe('')
  })

  it.each([
    ['inline code', '<p><code>npm run dev</code></p>', (editor: Editor) => editor.commands.setTextSelection(4)],
    ['an image', '<img src="/a.png" alt="Logo"><p>Texte</p>', (editor: Editor) => editor.commands.setNodeSelection(0)],
  ])('says that %s cannot carry a link, without asking for an address or blaming it', async (_name, modelValue, select) => {
    const prompt = vi.spyOn(window, 'prompt').mockReturnValue('https://oremis.fr')
    const { wrapper, editor } = await mountEditor({ modelValue })
    select(editor)

    await clickLink(wrapper)
    expect(prompt).not.toHaveBeenCalled()
    expect(alertText(wrapper)).toContain('Vous ne pouvez pas mettre de lien à cet endroit')

    editor.commands.setContent('<p>notre site</p>')
    editor.commands.selectAll()
    await clickLink(wrapper)
    expect(editor.getHTML()).toBe('<p><a href="https://oremis.fr">notre site</a></p>')
    expect(alertText(wrapper)).toBe('')
  })

  it('refuses a video of another site before asking for its title', async () => {
    const prompt = vi.spyOn(window, 'prompt').mockReturnValue('https://vimeo.com/76979871')
    const { wrapper, editor } = await mountEditor()

    await wrapper.get('button[aria-label="Intégrer une vidéo YouTube"]').trigger('click')

    expect(prompt).toHaveBeenCalledTimes(1)
    expect(editor.getHTML()).not.toContain('<iframe')
    expect(alertText(wrapper)).toContain('n\'est pas celle d\'une vidéo YouTube')
  })
})
