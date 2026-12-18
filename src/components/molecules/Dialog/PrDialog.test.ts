// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrSheet } from '../Sheet'
import { PrDialog } from '.'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** The name a screen reader announces for the open dialog: the text of its aria-labelledby. */
async function dialogName(): Promise<string | undefined> {
  await nextTick()
  const dialog = document.querySelector('[role="dialog"]')
  const labelId = dialog?.getAttribute('aria-labelledby')
  return labelId ? document.getElementById(labelId)?.textContent ?? undefined : undefined
}

describe.each([['PrDialog', PrDialog], ['PrSheet', PrSheet]] as const)('%s accessible name', (name, component) => {
  it('is the visible title', async () => {
    mount(component, { props: { defaultOpen: true, title: 'Modifier le bénévole' }, attachTo: document.body })
    expect(await dialogName()).toBe('Modifier le bénévole')
  })

  it('is ariaLabel without a title, hidden from view', async () => {
    mount(component, { props: { defaultOpen: true, ariaLabel: 'Filtres' }, attachTo: document.body })
    expect(await dialogName()).toBe('Filtres')
    expect(document.querySelector('[role="dialog"] .pr\\:sr-only')?.textContent).toBe('Filtres')
  })

  it('warns when it has neither', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(component, { props: { defaultOpen: true }, attachTo: document.body })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(`${name}: without \`title\``))
  })
})

describe('size', () => {
  it.each([
    ['sm', '24rem'],
    ['md', '34rem'],
    ['lg', '48rem'],
    ['xl', '64rem'],
  ] as const)('PrDialog %s is %s wide, within the screen', async (size, width) => {
    mount(PrDialog, { props: { defaultOpen: true, title: 'Importer une formation', size }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain(`pr:w-[min(${width},calc(100vw-var(--pr-space-6)))]`)
  })

  it('PrDialog stays 34rem wide without a size', async () => {
    mount(PrDialog, { props: { defaultOpen: true, title: 'Modifier' }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain('pr:w-[min(34rem,')
  })

  it('PrDialog full takes the whole screen of a phone and nearly all of a wider one', async () => {
    mount(PrDialog, { props: { defaultOpen: true, title: 'Plan du collège', size: 'full' }, attachTo: document.body })
    await nextTick()
    const className = document.querySelector('[role="dialog"]')?.className ?? ''
    expect(className).toContain('pr:supports-[height:100dvh]:h-[100dvh]')
    expect(className).toContain('pr:rounded-none')
    expect(className).toContain('pr:min-[640px]:w-[calc(100%-2*var(--pr-space-4))]')
    // No max-height of the other sizes: the height is set, and the body scrolls within it.
    expect(className).not.toContain('pr:max-h-[')
    expect(className).toContain('pr:grid-rows-[auto_minmax(0,1fr)]')
  })

  it.each([
    ['sm', '20rem'],
    ['md', '26rem'],
    ['lg', '36rem'],
    ['xl', '48rem'],
  ] as const)('a side PrSheet %s is %s wide', async (size, width) => {
    mount(PrSheet, { props: { defaultOpen: true, title: 'Modifier la leçon', size }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain(`pr:w-[min(${width},100vw)]`)
  })

  it('a bottom PrSheet sets its height instead, 28rem by default', async () => {
    mount(PrSheet, { props: { defaultOpen: true, title: 'Filtres', side: 'bottom' }, attachTo: document.body })
    await nextTick()
    const className = document.querySelector('[role="dialog"]')?.className
    expect(className).toContain('pr:supports-[height:100dvh]:max-h-[min(28rem,100dvh)]')
    expect(className).not.toContain('pr:w-[')
  })
})

describe.each([['PrDialog', PrDialog], ['PrSheet', PrSheet]] as const)('%s rows', (_name, component) => {
  it('gives the body the rest of the height, so a long content scrolls', async () => {
    mount(component, { props: { defaultOpen: true, title: 'Ajouter une convention' }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain('pr:grid-rows-[auto_minmax(0,1fr)]')
  })

  it('keeps a row for the footer', async () => {
    mount(component, { props: { defaultOpen: true, title: 'Ajouter une convention' }, slots: { footer: '<button>Ajouter</button>' }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain('pr:grid-rows-[auto_minmax(0,1fr)_auto]')
  })
})

describe('PrDialog attributes', () => {
  it('go to the dialog itself, listeners included', async () => {
    const onKeydown = vi.fn()
    mount(PrDialog, { props: { defaultOpen: true, title: 'Plan du collège' }, attrs: { class: 'app-dialog', onKeydown }, attachTo: document.body })
    await nextTick()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(dialog.classList).toContain('app-dialog')
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(onKeydown).toHaveBeenCalledOnce()
  })
})
