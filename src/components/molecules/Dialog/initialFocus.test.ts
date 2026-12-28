// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { defineAsyncComponent, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrButton } from '../../atoms/Button'
import { PrTextarea } from '../../atoms/Textarea'
import { PrFileUpload } from '../FileUpload'
import { PrRadioGroup } from '../RadioGroup'
import { PrToggleGroup } from '../ToggleGroup'
import { PrDialog } from '.'

const wait = () => new Promise(resolve => setTimeout(resolve, 5))
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

async function open(content: () => unknown, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(PrDialog, { props: { defaultOpen: true, title: 'Refuser la demande' }, attrs, slots: { default: content }, attachTo: document.body })
  await wait()
  return wrapper
}

const touchScreen = () => vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }))

describe('PrDialog initial focus', () => {
  it('goes to the first field, not to the cross', async () => {
    const wrapper = await open(() => [h('input', { type: 'hidden' }), h('input', { disabled: true }), h(PrTextarea, { label: 'Motif' }), h('input', { id: 'after' })])
    expect(document.activeElement).toBe(dialog().querySelector('textarea'))
    wrapper.unmount()
  })

  it('goes to the field marked autofocus', async () => {
    const wrapper = await open(() => [h('input'), h(PrTextarea, { label: 'Motif', autofocus: true })])
    expect(document.activeElement).toBe(dialog().querySelector('textarea'))
    wrapper.unmount()
  })

  it('never goes to a destructive button, even marked autofocus', async () => {
    for (const props of [{ variant: 'danger' }, { variant: 'ghost', tone: 'danger' }] as const) {
      const wrapper = await open(() => h(PrButton, { ...props, autofocus: true }, () => 'Supprimer'))
      expect(document.activeElement).toBe(dialog().querySelector('.pr-dialog__close'))
      wrapper.unmount()
    }
  })

  it('never goes to an input that is a button', async () => {
    for (const type of ['submit', 'button', 'reset', 'image']) {
      const wrapper = await open(() => h('input', { type, value: 'Supprimer', alt: 'Supprimer', autofocus: true }))
      expect(document.activeElement).toBe(dialog().querySelector('.pr-dialog__close'))
      wrapper.unmount()
    }
  })

  const items = [{ label: 'Accepter', value: 'yes' }, { label: 'Refuser', value: 'no' }]
  const focusedText = () => (document.activeElement?.closest('label') ?? document.activeElement)?.textContent?.trim()

  it('goes to a group of radios or toggles that comes first: its checked item, or else the first', async () => {
    for (const [modelValue, expected] of [[undefined, 'Accepter'], ['no', 'Refuser']]) {
      for (const group of [() => h(PrRadioGroup, { label: 'Decision', options: items, modelValue }), () => h(PrToggleGroup, { label: 'Decision', items, modelValue })]) {
        const wrapper = await open(() => [group(), h('input')])
        expect(focusedText()).toBe(expected)
        wrapper.unmount()
      }
    }
  })

  it('goes to a group marked autofocus, and skips a disabled one', async () => {
    let wrapper = await open(() => [h('input'), h(PrRadioGroup, { label: 'Decision', options: items, autofocus: true })])
    expect(focusedText()).toBe('Accepter')
    wrapper.unmount()

    wrapper = await open(() => [h(PrRadioGroup, { label: 'Decision', options: items, disabled: true }), h('input', { id: 'after' })])
    expect(document.activeElement?.id).toBe('after')
    wrapper.unmount()
  })

  it('goes to a file area that comes first, unless it is disabled', async () => {
    let wrapper = await open(() => [h(PrFileUpload, { label: 'Justificatif' }), h('input', { id: 'after' })])
    expect(document.activeElement).toBe(dialog().querySelector('.pr-file-upload__dropzone'))
    wrapper.unmount()

    wrapper = await open(() => [h(PrFileUpload, { label: 'Justificatif', disabled: true }), h('input', { id: 'after' })])
    expect(document.activeElement?.id).toBe('after')
    wrapper.unmount()
  })

  it('goes to the dialog itself on a touch screen: the keyboard does not cover the text', async () => {
    touchScreen()
    const wrapper = await open(() => h(PrTextarea, { label: 'Motif', autofocus: true }))
    expect(document.activeElement).toBe(dialog())
    wrapper.unmount()
  })

  // Opened again by the server after a refusal.
  it('goes to the first field in error, unless another one is marked autofocus', async () => {
    let wrapper = await open(() => [h('input'), h(PrTextarea, { label: 'Motif', error: 'Saisissez un motif.' }), h('input', { 'aria-invalid': 'true' })])
    expect(document.activeElement).toBe(dialog().querySelector('textarea'))
    wrapper.unmount()

    wrapper = await open(() => [h('input'), h(PrRadioGroup, { label: 'Decision', options: items, error: 'Choisissez.' })])
    expect(focusedText()).toBe('Accepter')
    wrapper.unmount()

    wrapper = await open(() => [h(PrTextarea, { label: 'Motif', error: 'Saisissez un motif.' }), h('input', { id: 'chosen', autofocus: true })])
    expect(document.activeElement?.id).toBe('chosen')
    wrapper.unmount()
  })

  it('shows the field in error on a touch screen, without opening the keyboard', async () => {
    touchScreen()
    const shown: Element[] = []
    // jsdom has no layout. The dialog is 600 px tall.
    let top = 700
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.matches('[role="dialog"], .pr-dialog__body')) return new DOMRect(0, 0, 300, 600)
      if (this.matches('.pr-textarea__message')) return new DOMRect(0, top + 100, 300, 20)

      return new DOMRect(0, top, 300, 100)
    })
    Element.prototype.scrollIntoView = function () { shown.push(this) }
    try {
      // Below the screen, then its message only, then all of it on the screen: nothing to scroll.
      for (const [position, isScrolled] of [[700, true], [490, true], [400, false]] as const) {
        top = position
        shown.length = 0
        const wrapper = await open(() => [h('input'), h(PrTextarea, { label: 'Motif', error: 'Saisissez un motif.' })])
        expect(document.activeElement).toBe(dialog())
        expect(shown).toEqual(isScrolled ? [dialog().querySelector('textarea')] : [])
        wrapper.unmount()
      }
    }
    finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView
      vi.restoreAllMocks()
    }
  })

  // registerPrisme loads the components on demand: at the first opening, the fields come after the dialog.
  const late = (component: object, delay: number) => defineAsyncComponent(() => new Promise<never>(resolve => setTimeout(() => resolve(component as never), delay)))

  it('follows fields loaded just after the opening', async () => {
    const [First, Second] = [late(PrTextarea, 60), late(PrTextarea, 30)]
    const wrapper = await open(() => [h(First, { label: 'Motif' }), h(Second, { label: 'Suite' })])
    expect(document.activeElement).toBe(dialog().querySelector('.pr-dialog__close'))
    await vi.waitFor(() => expect(dialog().querySelectorAll('textarea')).toHaveLength(2))
    await wait()
    expect(document.activeElement).toBe(dialog().querySelector('textarea'))
    wrapper.unmount()
  })

  it('leaves the focus where it is once the person has done something', async () => {
    const Late = late(PrTextarea, 30)
    const wrapper = await open(() => [h(Late, { label: 'Motif' }), h('input', { id: 'typing' })])
    expect(document.activeElement?.id).toBe('typing')
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
    await vi.waitFor(() => expect(dialog().querySelector('textarea')).toBeTruthy())
    await wait()
    expect(document.activeElement?.id).toBe('typing')
    wrapper.unmount()
  })

  it('is left to an app that listens to @open-auto-focus', async () => {
    const wrapper = await open(() => [h('input'), h('button', { id: 'app' })], {
      onOpenAutoFocus: (event: Event) => {
        event.preventDefault()
        document.querySelector<HTMLElement>('#app')!.focus()
      },
    })
    expect(document.activeElement?.id).toBe('app')
    wrapper.unmount()
  })
})
