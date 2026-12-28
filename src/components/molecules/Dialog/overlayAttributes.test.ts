// @vitest-environment jsdom
// Classes and listeners given to PrSheet and PrAlertDialog reach the panel, as on PrDialog.
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrAlertDialog } from '../AlertDialog'
import { PrSheet } from '../Sheet'

const wait = () => new Promise(resolve => setTimeout(resolve, 5))

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe.each([['PrSheet', PrSheet, 'dialog'], ['PrAlertDialog', PrAlertDialog, 'alertdialog']] as const)('%s attributes', (_name, component, role) => {
  it('go to the panel itself, listeners included', async () => {
    const onEscapeKeyDown = vi.fn((event: Event) => event.preventDefault())
    const wrapper = mount(component, {
      props: { defaultOpen: true, title: 'Modifier la leçon' },
      attrs: { class: 'app-panel', onEscapeKeyDown },
      attachTo: document.body,
    })
    await wait()
    const panel = document.querySelector<HTMLElement>(`[role="${role}"]`)!
    expect(panel.classList).toContain('app-panel')

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await wait()
    expect(onEscapeKeyDown).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    wrapper.unmount()
  })

  it('has no aria-describedby pointing to nothing without a description', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(component, { props: { defaultOpen: true, title: 'Filtres' }, attachTo: document.body })
    await wait()
    expect(document.querySelector(`[role="${role}"]`)!.hasAttribute('aria-describedby')).toBe(false)
    expect(warn).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('PrSheet', () => {
  it('stays open on a click beside it when the app prevents it', async () => {
    const wrapper = mount(PrSheet, {
      props: { defaultOpen: true, title: 'Modifier la leçon' },
      attrs: { onInteractOutside: (event: Event) => event.preventDefault() },
      attachTo: document.body,
    })
    await wait()
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
    await wait()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    wrapper.unmount()
  })
})
