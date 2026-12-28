// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrCheckbox } from '../../atoms/Checkbox'
import { PrNumberInput } from '../../atoms/NumberInput'
import { PrTextarea } from '../../atoms/Textarea'
import { PrColorPicker } from '../ColorPicker'
import { PrPopover } from '../Popover'
import { PrSelect } from '../Select'
import { PrSheet } from '../Sheet'
import { PrDialog } from '.'

// jsdom has none; reka-ui's popper needs one.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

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
    // Wide and high enough: a phone held sideways is wider than 640 px, and has no height to give to a margin.
    expect(className).toContain('pr:[@media(min-width:640px)_and_(min-height:501px)]:w-[calc(100%-2*var(--pr-space-4))]')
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

// The other sizes of PrDialog are laid out without rows: see the stories PhoneSideways and LargeTextOnPhone.
describe.each([['PrDialog full', PrDialog, { size: 'full' }], ['PrSheet', PrSheet, {}]] as const)('%s rows', (_name, component, props) => {
  it('gives the body the rest of the height, so a long content scrolls', async () => {
    mount(component, { props: { defaultOpen: true, title: 'Ajouter une convention', ...props }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.className).toContain('pr:grid-rows-[auto_minmax(0,1fr)]')
  })

  it('keeps a row for the footer', async () => {
    mount(component, { props: { defaultOpen: true, title: 'Ajouter une convention', ...props }, slots: { footer: '<button>Ajouter</button>' }, attachTo: document.body })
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

describe('a click outside', () => {
  const wait = () => new Promise(resolve => setTimeout(resolve, 5))
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')

  async function clickOutside() {
    // reka-ui listens to the document one task after the opening.
    await wait()
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
    await wait()
  }

  function type(value: string) {
    const field = dialog()!.querySelector('textarea')!
    field.value = value
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const textarea = () => h(PrTextarea, { label: 'Motif' })

  async function mountDialog(content: () => unknown, attrs: Record<string, unknown> = {}) {
    const wrapper = mount(PrDialog, { props: { defaultOpen: true, title: 'Rejeter le reçu' }, attrs, slots: { default: content, trigger: () => h('button', { id: 'open' }, 'Ouvrir') }, attachTo: document.body })
    await wait()
    return wrapper
  }

  it('closes an untouched dialog, even after a click in its field', async () => {
    const wrapper = await mountDialog(() => [textarea(), h(PrCheckbox, { label: 'Prévenir' })])
    dialog()!.querySelector('textarea')!.click()
    await clickOutside()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })

  it('keeps a dialog with a typed text open; Escape and the cross still close it', async () => {
    for (const close of [
      () => dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
      () => dialog()!.querySelector<HTMLElement>('.pr-dialog__close')!.click(),
    ]) {
      const wrapper = await mountDialog(textarea)
      type('Il manque la date')
      await clickOutside()
      expect(wrapper.emitted('update:open')).toBeUndefined()
      expect(dialog()!.querySelector('textarea')!.value).toBe('Il manque la date')
      close()
      await wait()
      expect(dialog()).toBeNull()
      wrapper.unmount()
    }
  })

  it.each([
    ['a ticked PrCheckbox', () => h(PrCheckbox, { label: 'Prévenir' }), () => dialog()!.querySelector<HTMLElement>('[role="checkbox"]')!.click()],
    ['a PrCheckbox ticked by its label', () => h(PrCheckbox, { label: 'Prévenir' }), () => dialog()!.querySelector<HTMLElement>('label')!.click()],
    ['a PrNumberInput button', () => h(PrNumberInput, { label: 'Places', modelValue: undefined }), () => {
      const button = dialog()!.querySelectorAll<HTMLElement>('.pr-number-input button')[1]
      // As a real click does: the field, which has the focus since the opening, loses it.
      button.focus()
      button.click()
    }],
  ])('keeps it open after %s, outside a <form>', async (_name, content, change) => {
    const wrapper = await mountDialog(content)
    change()
    await clickOutside()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    wrapper.unmount()
  })

  it('does not take a value set by the app for a change of the person, in a <form> or not', async () => {
    const checked = ref(false)
    const wrapper = await mountDialog(() => h('form', [
      h(PrCheckbox, { name: 'notify', label: 'Prévenir', modelValue: checked.value }),
      h(PrSelect, { name: 'role', label: 'Rôle', modelValue: checked.value ? 'b' : 'a', options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] }),
    ]))
    checked.value = true
    await wait()
    expect(dialog()!.querySelector('[role="checkbox"]')!.getAttribute('aria-checked')).toBe('true')
    await clickOutside()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })

  it('starts again at each opening', async () => {
    const wrapper = await mountDialog(textarea)
    type('Il manque la date')
    dialog()!.querySelector<HTMLElement>('.pr-dialog__close')!.click()
    await wait()
    document.querySelector<HTMLElement>('#open')!.click()
    await wait()
    expect(dialog()).not.toBeNull()
    await clickOutside()
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })

  it('starts again at each opening with v-model:open', async () => {
    const open = ref(true)
    const wrapper = mount(defineComponent({
      setup: () => () => h(PrDialog, { open: open.value, 'onUpdate:open': (value: boolean) => { open.value = value }, title: 'Rejeter' }, { default: textarea }),
    }), { attachTo: document.body })
    await wait()
    type('Il manque la date')
    await clickOutside()
    expect(open.value).toBe(true)
    open.value = false
    await wait()
    open.value = true
    await wait()
    await clickOutside()
    expect(open.value).toBe(false)
    wrapper.unmount()
  })

  it('stays protected when the app refuses a close by Escape', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(PrDialog, { props: { open: true, title: 'Rejeter', 'onUpdate:open': onUpdate }, slots: { default: textarea }, attachTo: document.body })
    await wait()
    type('Il manque la date')
    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wait()
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(false)
    await clickOutside()
    expect(onUpdate).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  const popover = () => document.querySelector<HTMLElement>('.pr-popover')

  it('keeps it open after a color picked in a PrPopover that closes on the choice', async () => {
    const color = ref('#ffffff')
    const open = ref(true)
    const wrapper = await mountDialog(() => h(PrPopover, { open: open.value, title: 'Couleur' }, {
      trigger: () => h('button', color.value),
      default: () => h(PrColorPicker, { label: 'Couleur', modelValue: color.value, onPick: (value: string | null) => {
        color.value = value!
        open.value = false
      } }),
    }))
    popover()!.querySelector<HTMLElement>('.pr-color-picker__swatch[aria-pressed="false"]')!.click()
    await wait()
    expect(popover()).toBeNull()
    expect(color.value).not.toBe('#ffffff')
    await clickOutside()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    wrapper.unmount()
  })

  it.each([
    ['a text typed', () => {
      const field = popover()!.querySelector('textarea')!
      field.value = 'Un texte'
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }],
    ['a box ticked', () => popover()!.querySelector<HTMLElement>('[role="checkbox"]')!.click()],
    // Its values go to the dialog, which has not sent them.
    ['a form sent', () => {
      popover()!.querySelector<HTMLElement>('[role="checkbox"]')!.click()
      popover()!.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true }))
    }],
  ])('keeps it open after %s in a PrPopover, closed since', async (_name, change) => {
    const open = ref(true)
    const wrapper = await mountDialog(() => h(PrPopover, { open: open.value, title: 'Détails' }, {
      trigger: () => h('button', 'Détails'),
      default: () => h('form', [textarea(), h(PrCheckbox, { label: 'Prévenir' })]),
    }))
    change()
    await wait()
    open.value = false
    await wait()
    expect(popover()).toBeNull()
    await clickOutside()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    wrapper.unmount()
  })

  it('still closes after a click in a PrPopover that changed nothing', async () => {
    const wrapper = await mountDialog(() => h(PrPopover, { defaultOpen: true, title: 'Détails' }, {
      trigger: () => h('button', 'Détails'),
      default: textarea,
    }))
    popover()!.querySelector('textarea')!.click()
    await clickOutside()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })

  describe('once its form is sent', () => {
    const submit = () => dialog()!.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    async function send(after: () => unknown, viaSubmit = true) {
      const sent = ref(false)
      const wrapper = await mountDialog(() => sent.value ? after() : h('form', [textarea()]))
      type('Il manque la date')
      if (viaSubmit) submit()
      sent.value = true
      await wait()
      await clickOutside()
      const closed = wrapper.emitted('update:open') !== undefined
      wrapper.unmount()
      return closed
    }

    it('closes when a message replaced the form', async () => {
      expect(await send(() => h('p', 'Copie envoyée'))).toBe(true)
    })

    it('stays open on the next step, which has fields', async () => {
      expect(await send(() => h('form', [textarea()]))).toBe(false)
    })

    it('stays open when the fields went without a submit', async () => {
      expect(await send(() => h('p', 'Relisez avant d\'envoyer'), false)).toBe(false)
    })

    it('stays open while the form is there, as after a refusal', async () => {
      const wrapper = await mountDialog(() => h('form', [textarea()]))
      type('Il manque la date')
      submit()
      await clickOutside()
      expect(wrapper.emitted('update:open')).toBeUndefined()
      wrapper.unmount()
    })

    it('closes after several steps, the first one left without a submit', async () => {
      const step = ref(1)
      const wrapper = await mountDialog(() => step.value === 3 ? h('p', 'Envoyé') : h('form', { key: step.value }, [textarea()]))
      type('Première étape')
      step.value = 2
      await wait()
      type('Seconde étape')
      submit()
      step.value = 3
      await wait()
      await clickOutside()
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      wrapper.unmount()
    })
  })

  it('is left to an app that listens to @interact-outside', async () => {
    const onInteractOutside = vi.fn()
    const wrapper = await mountDialog(textarea, { onInteractOutside })
    type('Il manque la date')
    await clickOutside()
    expect(onInteractOutside).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })

  it('still closes a PrSheet, whose app may ask for a confirmation', async () => {
    const wrapper = mount(PrSheet, { props: { defaultOpen: true, title: 'Modifier la leçon' }, slots: { default: textarea }, attachTo: document.body })
    await wait()
    type('Un texte')
    await clickOutside()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })
})

it('has a 44 px close target on a touch screen, the button drawn as before', async () => {
  const wrapper = mount(PrDialog, { props: { defaultOpen: true, title: 'Modifier' }, attachTo: document.body })
  await new Promise(resolve => setTimeout(resolve))
  const close = document.querySelector('.pr-dialog__close')!
  expect(close.classList).toContain('pr:size-8')
  expect(close.classList).toContain('pr:pointer-coarse:after:-inset-1.5')
  wrapper.unmount()
})
