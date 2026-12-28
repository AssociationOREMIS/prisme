// @vitest-environment jsdom
//
// jsdom has no layout and a partial Selection: these tests drive the selection through the
// editor's commands and key events sent to ProseMirror's element. The real mouse and keyboard
// selection is covered by the browser tests of the stories (`Interaction`, `BySentence`).
import type { VueWrapper } from '@vue/test-utils'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PrAnnotation } from '../../../tiptap/annotations'
import PrAnnotatedText from './PrAnnotatedText.vue'

enableAutoUnmount(afterEach)

// The tooltips of the icon buttons are positioned by Floating UI, which watches their size.
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const content = '<p>Je me sens seul. Personne ne me parle.</p><p>Hier, on m’a poussé dans l’escalier.</p>'
const tags = [
  { value: 'fact', label: 'Fait' },
  { value: 'feeling', label: 'Ressenti' },
  { value: 'alert', label: 'Signal d’alerte', color: 'red' as const },
]

type Wrapper = VueWrapper<InstanceType<typeof PrAnnotatedText>>

async function setup(props: Record<string, unknown> = {}): Promise<Wrapper> {
  const wrapper = mount(PrAnnotatedText, { props: { content, tags, ...props }, attachTo: document.body }) as Wrapper
  await vi.waitFor(() => {
    if (!wrapper.vm.editor) throw new Error('editor not ready')
  })
  await flushPromises()
  return wrapper
}

/** Selects a passage of the text, by its characters, the way a mouse or Shift + arrows would. */
async function select(wrapper: Wrapper, passage: string) {
  const editor = wrapper.vm.editor!
  const text = wrapper.vm.text as unknown as string
  const start = text.indexOf(passage)
  let from = -1
  let to = -1
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText) return true
    const nodeText = node.text ?? ''
    const local = nodeText.indexOf(passage)
    if (local !== -1 && from === -1) {
      from = pos + local
      to = from + passage.length
    }
    return false
  })
  expect(start).toBeGreaterThanOrEqual(0)
  editor.commands.setTextSelection({ from, to })
  await flushPromises()
}

function key(wrapper: Wrapper, keyName: string, options: KeyboardEventInit = {}) {
  wrapper.vm.editor!.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true, ...options }))
}

const saved: PrAnnotation[] = [
  { id: 'a1', from: 17, to: 37, quote: { exact: 'Personne ne me parle', prefix: 'seul. ', suffix: '.' }, tag: 'feeling', comment: 'Isolement' },
  { id: 'a2', quote: { exact: 'poussé dans l’escalier' }, tag: 'alert' },
]

describe('prAnnotatedText', () => {
  it('shows the text as a read-only text field, keyboard on a phone kept closed', async () => {
    const wrapper = await setup({ label: 'Message de Lina' })
    const text = wrapper.vm.editor!.view.dom

    expect(text.getAttribute('role')).toBe('textbox')
    expect(text.getAttribute('aria-readonly')).toBe('true')
    expect(text.getAttribute('inputmode')).toBe('none')
    expect(text.getAttribute('aria-labelledby')).toBe(wrapper.find('p').attributes('id'))
    expect(text.getAttribute('aria-describedby')).toBe(wrapper.find('.pr-annotated-text__hint').attributes('id'))
    expect(wrapper.text()).toContain('Personne ne me parle.')
  })

  it('never changes the document, whatever command runs', async () => {
    const wrapper = await setup()
    const editor = wrapper.vm.editor!
    const before = editor.getHTML()

    editor.commands.insertContentAt(1, 'X')
    editor.commands.toggleBold()
    editor.chain().selectAll().deleteSelection().run()

    expect(editor.getHTML()).toBe(before)
  })

  it('draws the annotations as marks, with their tag and comment for screen readers, and a key of the tags', async () => {
    const wrapper = await setup({ modelValue: saved })
    const marks = wrapper.findAll('mark.pr-annotation[data-annotation-id]')

    expect(marks.map(mark => mark.text())).toEqual(['Personne ne me parle', 'poussé dans l’escalier'])
    expect(marks[0].attributes('aria-description')).toBe('Ressenti. Commentaire : Isolement')
    expect(marks[0].attributes('data-color')).toBe('green')
    expect(marks[0].attributes('data-underline')).toBe('dashed')
    expect(marks[1].attributes('data-color')).toBe('red')
    expect(marks[1].attributes('aria-description')).toBe('Signal d’alerte')
    expect(wrapper.find('.pr-annotated-text__legend').text()).toContain('Signal d’alerte')
  })

  it('reports the annotations whose passage is gone, and keeps drawing the others', async () => {
    const lost: PrAnnotation = { id: 'lost', quote: { exact: 'un passage supprimé' }, comment: 'À revoir' }
    const wrapper = await setup({ modelValue: [...saved, lost], list: true })

    expect(wrapper.emitted('orphans')?.at(-1)).toEqual([[lost]])
    expect(wrapper.findAll('mark[data-annotation-id]')).toHaveLength(2)
    expect(wrapper.find('.pr-annotated-text__orphan').text()).toContain('« un passage supprimé »')
    expect(wrapper.text()).toContain('Passages introuvables')
  })

  it('creates an annotation from a selection and a tag, anchored by its quote', async () => {
    const wrapper = await setup({ createId: () => 'new-1' })
    await select(wrapper, 'Personne ne me parle')

    const panel = wrapper.find('.pr-annotated-text__panel')
    expect(panel.attributes('data-kind')).toBe('create')
    expect(panel.text()).toContain('« Personne ne me parle »')

    await wrapper.find('[data-tag="fact"]').trigger('click')

    const created = {
      id: 'new-1',
      from: 17,
      to: 37,
      quote: { exact: 'Personne ne me parle', prefix: 'Je me sens seul. ', suffix: '.\nHier, on m’a poussé dans l’esc' },
      tag: 'fact',
    }
    expect(wrapper.emitted('create')).toEqual([[created]])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[created]])
    await flushPromises()
    expect(wrapper.find('mark[data-annotation-id="new-1"]').text()).toBe('Personne ne me parle')
    expect(wrapper.find('.pr-annotated-text__panel').attributes('data-kind')).toBe('view')
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })

  it('creates an annotation with a comment only', async () => {
    const wrapper = await setup({ createId: () => 'new-2' })
    await select(wrapper, 'Hier')

    await wrapper.find('[data-action="start-comment"]').trigger('click')
    await wrapper.find('textarea').setValue('Quand exactement ?')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('create')?.[0][0]).toMatchObject({ id: 'new-2', comment: 'Quand exactement ?', quote: { exact: 'Hier' } })
    expect(wrapper.emitted('create')?.[0][0]).not.toHaveProperty('tag')
  })

  it('opens a highlight with Enter, then changes its tag and comment', async () => {
    const wrapper = await setup({ modelValue: saved })
    const editor = wrapper.vm.editor!
    const mark = editor.view.dom.querySelector('mark[data-annotation-id="a1"]')!
    editor.commands.setTextSelection(editor.view.posAtDOM(mark.firstChild!, 3))
    await flushPromises()

    key(wrapper, 'Enter')
    await flushPromises()

    expect(wrapper.emitted('select')?.at(-1)).toEqual([saved[0]])
    const panel = wrapper.find('.pr-annotated-text__panel')
    expect(panel.text()).toContain('Passage 1, Ressenti')
    expect(panel.text()).toContain('Isolement')
    expect(editor.view.dom.querySelector('mark[data-annotation-id="a1"]')?.getAttribute('data-active')).toBe('true')

    await wrapper.find('[data-action="tag"]').trigger('click')
    // The sample « Aa » before the tag's name is hidden from screen readers.
    await wrapper.findAll('[data-tag-choice]').find(button => button.text().endsWith('Fait'))!.trigger('click')
    expect(wrapper.emitted('update')?.at(-1)).toEqual([{ ...saved[0], tag: 'fact' }, saved[0]])

    await wrapper.find('[data-action="comment"]').trigger('click')
    await wrapper.find('textarea').setValue('')
    await wrapper.find('form').trigger('submit')
    const [updated] = wrapper.emitted('update')!.at(-1)! as unknown as [PrAnnotation]
    expect(updated).not.toHaveProperty('comment')
  })

  it('deletes a highlight from its menu, reached from the list', async () => {
    const wrapper = await setup({ modelValue: saved, list: true })

    const items = wrapper.findAll('.pr-annotated-text__list-item')
    expect(items.map(item => item.text())).toEqual([
      expect.stringContaining('Passage 1, Ressenti'),
      expect.stringContaining('Passage 2, Signal d’alerte'),
    ])
    await items[1].trigger('click')
    expect(wrapper.emitted('select')?.at(-1)).toEqual([saved[1]])

    await wrapper.find('[data-action="remove"]').trigger('click')

    expect(wrapper.emitted('remove')).toEqual([[saved[1]]])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[saved[0]]])
    expect(wrapper.find('.pr-annotated-text__panel').exists()).toBe(false)
    await flushPromises()
    expect(wrapper.findAll('mark[data-annotation-id]')).toHaveLength(1)
  })

  it('by sentence: the arrows select whole sentences, Enter opens the menu on it', async () => {
    const wrapper = await setup({ selectBy: 'sentence', createId: () => 's1' })
    const editor = wrapper.vm.editor!
    editor.commands.setTextSelection(1)

    key(wrapper, 'ArrowDown')
    await flushPromises()
    const { from, to } = editor.state.selection
    expect(editor.state.doc.textBetween(from, to)).toBe('Je me sens seul.')

    key(wrapper, 'ArrowDown')
    key(wrapper, 'ArrowDown', { shiftKey: true })
    await flushPromises()
    const selection = editor.state.selection
    expect(editor.state.doc.textBetween(selection.from, selection.to, '\n')).toBe('Personne ne me parle.\nHier, on m’a poussé dans l’escalier.')

    key(wrapper, 'Enter')
    await flushPromises()
    await wrapper.find('[data-tag="alert"]').trigger('click')
    expect(wrapper.emitted('create')?.[0][0]).toMatchObject({ quote: { exact: 'Personne ne me parle.\nHier, on m’a poussé dans l’escalier.' }, tag: 'alert' })
  })

  it('readonly: no menu on a selection, a highlight shows its comment without actions', async () => {
    const wrapper = await setup({ modelValue: saved, readonly: true, list: true })
    await select(wrapper, 'Je me sens')
    expect(wrapper.find('.pr-annotated-text__panel').exists()).toBe(false)

    await wrapper.findAll('.pr-annotated-text__list-item')[0].trigger('click')
    const panel = wrapper.find('.pr-annotated-text__panel')
    expect(panel.text()).toContain('Isolement')
    expect(panel.find('[data-action="remove"]').exists()).toBe(false)
    expect(panel.find('[data-action="comment"]').exists()).toBe(false)
  })

  it('closes the menu with Escape, back in the text', async () => {
    const wrapper = await setup()
    await select(wrapper, 'Hier')
    expect(wrapper.find('.pr-annotated-text__panel').exists()).toBe(true)

    await wrapper.find('.pr-annotated-text__panel').trigger('keydown', { key: 'Escape' })

    expect(wrapper.find('.pr-annotated-text__panel').exists()).toBe(false)
  })

  it('anchors the annotations again in a new text', async () => {
    const wrapper = await setup({ modelValue: saved })
    await wrapper.setProps({ content: '<p>Un autre texte. Personne ne me parle.</p>' })
    await flushPromises()

    expect(wrapper.findAll('mark[data-annotation-id]').map(mark => mark.attributes('data-annotation-id'))).toEqual(['a1'])
    expect(wrapper.emitted('orphans')?.at(-1)).toEqual([[saved[1]]])
  })

  describe('comment being written', () => {
    // Heard by listeners: test-utils forgets the events of a component once it is unmounted.
    function heard() {
      const updates: PrAnnotation[][] = []
      const drafts: (PrAnnotation[] | null)[] = []
      const listeners = { 'onUpdate:modelValue': (value: PrAnnotation[]) => updates.push(value), 'onDraft': (value: PrAnnotation[] | null) => drafts.push(value) }
      return { updates, drafts, listeners }
    }
    async function comment(wrapper: Wrapper, text: string) {
      await select(wrapper, 'Hier')
      await wrapper.find('[data-action="start-comment"]').trigger('click')
      await wrapper.find('textarea').setValue(text)
    }

    it('is told as it is typed with the id it is saved under, then `null`', async () => {
      const { drafts, listeners } = heard()
      const wrapper = await setup({ modelValue: saved, ...listeners })
      await comment(wrapper, 'Quand ?')
      const pending = drafts.at(-1)!
      expect(pending).toHaveLength(3)
      expect(pending[2]).toMatchObject({ comment: 'Quand ?', quote: { exact: 'Hier' } })

      await wrapper.find('form').trigger('submit')
      expect(wrapper.emitted('update:modelValue')).toEqual([[pending]])
      expect(drafts.at(-1)).toBeNull()
    })

    it('is not doubled when the app already put it in the v-model', async () => {
      const { drafts, listeners } = heard()
      const wrapper = await setup({ modelValue: [], ...listeners })
      await comment(wrapper, 'Quand ?')
      await wrapper.setProps({ modelValue: drafts.at(-1)! })
      await wrapper.find('form').trigger('submit')
      expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toHaveLength(1)
    })

    it('is discarded with « Annuler », and an unchanged one says nothing', async () => {
      const { updates, drafts, listeners } = heard()
      const wrapper = await setup({ modelValue: saved, list: true, keepDraft: true, ...listeners })
      await comment(wrapper, 'Quand ?')
      await wrapper.findAll('button').find(item => item.text() === 'Annuler')!.trigger('click')
      expect(drafts).toHaveLength(2)
      expect(drafts[1]).toBeNull()

      await wrapper.findAll('.pr-annotated-text__list-item')[0].trigger('click')
      await wrapper.find('[data-action="comment"]').trigger('click')
      await wrapper.find('textarea').setValue('Isolement ')
      wrapper.unmount()
      expect(drafts).toHaveLength(2)
      expect(updates).toEqual([])
    })

    it('goes away with the component, unless `keepDraft`', async () => {
      const dropped = heard()
      const first = await setup(dropped.listeners)
      await comment(first, 'Perdu')
      first.unmount()
      expect(dropped.updates).toEqual([])
      expect(dropped.drafts.at(-1)).toBeNull()

      const kept = heard()
      const onCreate = vi.fn()
      const second = await setup({ keepDraft: true, onCreate, ...kept.listeners })
      await comment(second, 'Gardé')
      second.unmount()
      expect(kept.updates).toEqual([[expect.objectContaining({ comment: 'Gardé' })]])
      expect(onCreate).toHaveBeenCalledOnce()
      expect(kept.drafts.at(-1)).toBeNull()
    })

    it('is saved when another highlight is opened', async () => {
      const wrapper = await setup({ modelValue: saved, list: true })
      await wrapper.findAll('.pr-annotated-text__list-item')[0].trigger('click')
      await wrapper.find('[data-action="comment"]').trigger('click')
      await wrapper.find('textarea').setValue('Isolement, à relier au groupe')
      await wrapper.findAll('.pr-annotated-text__list-item')[1].trigger('click')

      expect(wrapper.emitted('update')).toEqual([[{ ...saved[0], comment: 'Isolement, à relier au groupe' }, saved[0]]])
      expect(wrapper.find('.pr-annotated-text__panel').text()).toContain('Passage 2')
    })
  })
})
